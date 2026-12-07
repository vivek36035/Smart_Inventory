const Purchase = require('../models/Purchase');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const { runWithOptionalTransaction } = require('../utils/transactionHelper');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get paginated purchases with search, supplier filter, date range & summary
 * @route   GET /api/purchases
 * @access  Private (ADMIN only)
 */
const getPurchases = async (req, res, next) => {
  try {
    const {
      search = '',
      supplier = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (search.trim()) {
      filter.purchaseInvoiceNumber = {
        $regex: escapeRegex(search.trim()),
        $options: 'i',
      };
    }

    if (supplier) {
      filter.supplier = supplier;
    }

    if (startDate || endDate) {
      filter.purchaseDate = {};
      if (startDate) filter.purchaseDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.purchaseDate.$lte = end;
      }
    }

    const [purchases, total, summaryAgg] = await Promise.all([
      Purchase.find(filter)
        .populate('supplier', 'supplierName companyName phone')
        .populate('createdBy', 'fullName')
        .sort({ purchaseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Purchase.countDocuments(filter),
      Purchase.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalSpend: { $sum: '$totalAmount' },
            totalPurchases: { $sum: 1 },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { totalSpend: 0, totalPurchases: 0 };

    res.status(200).json({
      success: true,
      purchases,
      summary: {
        totalSpend: round2(summary.totalSpend),
        totalPurchases: summary.totalPurchases,
      },
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum) || 1,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single purchase record details
 * @route   GET /api/purchases/:id
 * @access  Private (ADMIN only)
 */
const getPurchaseById = async (req, res, next) => {
  try {
    const purchase = await Purchase.findById(req.params.id)
      .populate('supplier', 'supplierName companyName phone email address')
      .populate('createdBy', 'fullName email');

    if (!purchase) {
      res.status(404);
      return next(new Error('Purchase record not found.'));
    }

    res.status(200).json({
      success: true,
      purchase,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Record a new purchase from supplier & automatically increase product stock
 * @route   POST /api/purchases
 * @access  Private (ADMIN only)
 */
const createPurchase = async (req, res, next) => {
  try {
    const {
      supplier,
      purchaseInvoiceNumber,
      items,
      additionalCharges = 0,
      purchaseDate,
      notes = '',
      idempotencyKey,
    } = req.body;

    const normalizedInvoice = purchaseInvoiceNumber.trim().toUpperCase();

    // 1. Prevent duplicate purchase submissions (idempotency check)
    if (idempotencyKey) {
      const existingByKey = await Purchase.findOne({ idempotencyKey });
      if (existingByKey) {
        res.status(409);
        return next(
          new Error('Duplicate purchase request detected. Stock was not updated again.')
        );
      }
    }

    // 2. Prevent duplicate invoice numbers
    const existingInvoice = await Purchase.findOne({
      purchaseInvoiceNumber: normalizedInvoice,
    });
    if (existingInvoice) {
      res.status(400);
      return next(
        new Error(`Purchase invoice "${normalizedInvoice}" has already been recorded.`)
      );
    }

    // 3. Verify supplier exists
    const supplierDoc = await Supplier.findById(supplier);
    if (!supplierDoc) {
      res.status(404);
      return next(new Error('Selected supplier not found.'));
    }

    // 4. Reject duplicate product lines inside the same purchase request
    const productIds = items.map((i) => String(i.product));
    if (new Set(productIds).size !== productIds.length) {
      res.status(400);
      return next(
        new Error('Each product can appear only once per purchase. Combine quantities on one row.')
      );
    }

    // 5. Execute Purchase + Stock Increase + StockTransaction atomically
    const createdPurchase = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const preparedItems = [];
      let subtotal = 0;

      for (const line of items) {
        const productQuery = Product.findById(line.product);
        if (session) productQuery.session(session);
        const product = await productQuery;

        if (!product) {
          const err = new Error(`Product not found (ID: ${line.product}).`);
          err.statusCode = 404;
          throw err;
        }

        const quantity = Number(line.quantity);
        const purchasePrice = round2(line.purchasePrice);
        const lineTotal = round2(quantity * purchasePrice);
        subtotal = round2(subtotal + lineTotal);

        preparedItems.push({
          product: product._id,
          productName: product.name,
          sku: product.sku,
          quantity,
          purchasePrice,
          total: lineTotal,
          previousStock: product.stock,
        });
      }

      const charges = round2(additionalCharges);
      const totalAmount = round2(subtotal + charges);

      const purchasePayload = {
        purchaseInvoiceNumber: normalizedInvoice,
        supplier: supplierDoc._id,
        items: preparedItems.map(({ previousStock, ...rest }) => rest),
        subtotal,
        additionalCharges: charges,
        totalAmount,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        notes,
        createdBy: req.user._id,
      };
      if (idempotencyKey) {
        purchasePayload.idempotencyKey = idempotencyKey;
      }

      const [purchaseDoc] = await Purchase.create([purchasePayload], opts);

      // Increase stock and log immutable StockTransaction for every purchased item
      for (const item of preparedItems) {
        const updatedProduct = await Product.findByIdAndUpdate(
          item.product,
          {
            $inc: { stock: item.quantity },
            $set: { purchasePrice: item.purchasePrice },
          },
          { new: true, ...opts }
        );

        await StockTransaction.create(
          [
            {
              product: item.product,
              transactionType: 'PURCHASE',
              quantityChanged: item.quantity,
              previousStock: item.previousStock,
              newStock: updatedProduct.stock,
              referenceId: purchaseDoc._id,
              referenceModel: 'Purchase',
              note: `Purchase Invoice ${normalizedInvoice} from ${supplierDoc.supplierName}`,
              user: req.user._id,
              date: purchaseDoc.purchaseDate,
            },
          ],
          opts
        );
      }

      return purchaseDoc;
    });

    const populated = await Purchase.findById(createdPurchase._id)
      .populate('supplier', 'supplierName companyName phone')
      .populate('createdBy', 'fullName');

    res.status(201).json({
      success: true,
      message: 'Purchase recorded and inventory stock updated successfully',
      purchase: populated,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  getPurchases,
  getPurchaseById,
  createPurchase,
};
