const Sale = require('../models/Sale');
const Product = require('../models/Product');
const User = require('../models/User');
const StockTransaction = require('../models/StockTransaction');
const { runWithOptionalTransaction } = require('../utils/transactionHelper');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Loads the shop owner's business configuration (name, address, phone, taxPercentage)
 * for invoice headers and backend tax calculations.
 */
const getShopOwnerConfig = async (currentUser) => {
  let adminUser = null;
  if (currentUser.role === 'ADMIN') {
    adminUser = currentUser;
  } else if (currentUser.createdBy) {
    adminUser = await User.findById(currentUser.createdBy).select(
      'businessName businessAddress businessPhone taxPercentage'
    );
  }
  if (!adminUser) {
    adminUser = await User.findOne({ role: 'ADMIN' })
      .sort({ createdAt: 1 })
      .select('businessName businessAddress businessPhone taxPercentage');
  }

  return {
    businessName: adminUser?.businessName || 'Smart Retail Store',
    businessAddress: adminUser?.businessAddress || '',
    businessPhone: adminUser?.businessPhone || '',
    taxPercentage: Number(adminUser?.taxPercentage || 0),
  };
};

/**
 * Generates a unique human-readable invoice number (e.g. INV-20261207-4821).
 */
const generateUniqueInvoiceNumber = async () => {
  const now = new Date();
  const datePart = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;

  for (let attempt = 0; attempt < 10; attempt += 1) {
    const randomPart = Math.floor(1000 + Math.random() * 9000);
    const candidate = `INV-${datePart}-${randomPart}`;
    const exists = await Sale.exists({ invoiceNumber: candidate });
    if (!exists) return candidate;
  }

  return `INV-${datePart}-${Date.now().toString().slice(-6)}`;
};

/**
 * Removes sensitive purchaseCostAtSale field when returning sales to STAFF.
 */
const sanitizeSaleForRole = (saleDoc, role) => {
  const obj = saleDoc.toObject ? saleDoc.toObject() : { ...saleDoc };
  if (role !== 'ADMIN' && Array.isArray(obj.items)) {
    obj.items = obj.items.map(({ purchaseCostAtSale, ...rest }) => rest);
  }
  return obj;
};

/**
 * @desc    Get shop billing configuration (tax rate, shop header, Cash-Only mode)
 * @route   GET /api/sales/config
 * @access  Private (ADMIN, STAFF)
 */
const getBillingConfig = async (req, res, next) => {
  try {
    const shopConfig = await getShopOwnerConfig(req.user);
    res.status(200).json({
      success: true,
      config: {
        ...shopConfig,
        paymentMethod: 'CASH',
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new Cash-Only POS Sale, calculate all totals on backend, & deduct stock
 * @route   POST /api/sales
 * @access  Private (ADMIN, STAFF)
 */
const createSale = async (req, res, next) => {
  try {
    const {
      items,
      discount = 0,
      customerName = '',
      customerPhone = '',
      idempotencyKey,
    } = req.body;

    // 1. Prevent duplicate sale submission
    if (idempotencyKey) {
      const existing = await Sale.findOne({ idempotencyKey });
      if (existing) {
        res.status(409);
        return next(new Error('Duplicate sale submission prevented. Stock was not deducted again.'));
      }
    }

    // Merge duplicate product rows if sent so stock verification checks total quantity
    const mergedMap = new Map();
    for (const line of items) {
      const key = String(line.product);
      const qty = Number(line.quantity);
      mergedMap.set(key, (mergedMap.get(key) || 0) + qty);
    }

    const shopConfig = await getShopOwnerConfig(req.user);
    const invoiceNumber = await generateUniqueInvoiceNumber();

    const createdSale = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const preparedItems = [];
      let subtotal = 0;

      for (const [productId, quantity] of mergedMap.entries()) {
        const productQuery = Product.findById(productId);
        if (session) productQuery.session(session);
        const product = await productQuery;

        if (!product || !product.isActive) {
          const err = new Error('One of the selected products is unavailable.');
          err.statusCode = 404;
          throw err;
        }

        if (product.stock < quantity) {
          const err = new Error(
            `Insufficient stock for "${product.name}". Available: ${product.stock} ${product.unit}, requested: ${quantity}.`
          );
          err.statusCode = 400;
          throw err;
        }

        // Atomic conditional stock deduction prevents negative stock under concurrency
        const updatedProduct = await Product.findOneAndUpdate(
          { _id: product._id, stock: { $gte: quantity } },
          { $inc: { stock: -quantity } },
          { new: true, ...opts }
        );

        if (!updatedProduct) {
          const err = new Error(
            `Insufficient stock for "${product.name}" due to concurrent billing.`
          );
          err.statusCode = 400;
          throw err;
        }

        // Backend validates price and snapshots historical purchase cost for profit accuracy
        const sellingPrice = round2(product.sellingPrice);
        const purchaseCostAtSale = round2(product.purchasePrice);
        const lineTotal = round2(sellingPrice * quantity);
        subtotal = round2(subtotal + lineTotal);

        preparedItems.push({
          product: product._id,
          productName: product.name,
          sku: product.sku,
          unit: product.unit,
          quantity,
          sellingPrice,
          purchaseCostAtSale,
          lineTotal,
          previousStock: product.stock,
          newStock: updatedProduct.stock,
        });
      }

      const discountAmount = round2(discount);
      if (discountAmount > subtotal) {
        const err = new Error(
          `Discount (₹${discountAmount.toFixed(2)}) cannot exceed subtotal (₹${subtotal.toFixed(2)}).`
        );
        err.statusCode = 400;
        throw err;
      }

      const taxableAmount = round2(subtotal - discountAmount);
      const taxRate = shopConfig.taxPercentage > 0 ? round2(shopConfig.taxPercentage) : 0;
      const taxAmount = taxRate > 0 ? round2((taxableAmount * taxRate) / 100) : 0;
      const finalAmount = round2(taxableAmount + taxAmount);

      const salePayload = {
        invoiceNumber,
        items: preparedItems.map(({ previousStock, newStock, ...rest }) => rest),
        subtotal,
        discount: discountAmount,
        taxRate,
        taxAmount,
        finalAmount,
        paymentMethod: 'CASH', // Strictly Cash-Only
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        staff: req.user._id,
        staffName: req.user.fullName,
        status: 'COMPLETED',
        saleDate: new Date(),
      };

      if (idempotencyKey) {
        salePayload.idempotencyKey = idempotencyKey;
      }

      const [saleDoc] = await Sale.create([salePayload], opts);

      // Record SALE stock transaction for every deducted item
      for (const item of preparedItems) {
        await StockTransaction.create(
          [
            {
              product: item.product,
              transactionType: 'SALE',
              quantityChanged: -item.quantity,
              previousStock: item.previousStock,
              newStock: item.newStock,
              referenceId: saleDoc._id,
              referenceModel: 'Sale',
              note: `POS Cash Sale ${invoiceNumber}`,
              user: req.user._id,
              date: saleDoc.saleDate,
            },
          ],
          opts
        );
      }

      return saleDoc;
    });

    res.status(201).json({
      success: true,
      message: `Bill ${createdSale.invoiceNumber} saved successfully (Payment: CASH)`,
      sale: sanitizeSaleForRole(createdSale, req.user.role),
      shopInfo: shopConfig,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

/**
 * @desc    Get sales history (Admin sees all; Staff sees only their own sales)
 * @route   GET /api/sales
 * @access  Private (ADMIN, STAFF)
 */
const getSales = async (req, res, next) => {
  try {
    const {
      search = '',
      status = '',
      staffId = '',
      startDate = '',
      endDate = '',
      page = 1,
      limit = 10,
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    // Staff can only view their own sales history
    if (req.user.role === 'STAFF') {
      filter.staff = req.user._id;
    } else if (staffId) {
      filter.staff = staffId;
    }

    if (status && ['COMPLETED', 'CANCELLED'].includes(status)) {
      filter.status = status;
    }

    if (search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { invoiceNumber: { $regex: safe, $options: 'i' } },
        { customerName: { $regex: safe, $options: 'i' } },
        { customerPhone: { $regex: safe, $options: 'i' } },
      ];
    }

    if (startDate || endDate) {
      filter.saleDate = {};
      if (startDate) filter.saleDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.saleDate.$lte = end;
      }
    }

    const completedMatch = { ...filter, status: 'COMPLETED' };

    const [sales, total, summaryAgg] = await Promise.all([
      Sale.find(filter)
        .sort({ saleDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Sale.countDocuments(filter),
      Sale.aggregate([
        { $match: completedMatch },
        {
          $group: {
            _id: null,
            completedCount: { $sum: 1 },
            totalRevenue: { $sum: '$finalAmount' },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || { completedCount: 0, totalRevenue: 0 };

    res.status(200).json({
      success: true,
      sales: sales.map((s) => sanitizeSaleForRole(s, req.user.role)),
      summary: {
        completedCount: summary.completedCount,
        totalRevenue: round2(summary.totalRevenue),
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
 * @desc    Get single sale & shop info for invoice viewing/printing
 * @route   GET /api/sales/:id
 * @access  Private (ADMIN, STAFF - Staff only own sales)
 */
const getSaleById = async (req, res, next) => {
  try {
    const sale = await Sale.findById(req.params.id);
    if (!sale) {
      res.status(404);
      return next(new Error('Sale invoice not found.'));
    }

    if (req.user.role === 'STAFF' && String(sale.staff) !== String(req.user._id)) {
      res.status(403);
      return next(new Error('Access denied. You can only view your own sales invoices.'));
    }

    const shopInfo = await getShopOwnerConfig(req.user);

    res.status(200).json({
      success: true,
      sale: sanitizeSaleForRole(sale, req.user.role),
      shopInfo,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Controlled sale cancellation (restores product stock and logs SALE_CANCELLATION)
 * @route   POST /api/sales/:id/cancel
 * @access  Private (ADMIN only)
 */
const cancelSale = async (req, res, next) => {
  try {
    const { reason = '' } = req.body;

    const cancelledSale = await runWithOptionalTransaction(async (session) => {
      const opts = session ? { session } : {};
      const saleQuery = Sale.findById(req.params.id);
      if (session) saleQuery.session(session);
      const sale = await saleQuery;

      if (!sale) {
        const err = new Error('Sale invoice not found.');
        err.statusCode = 404;
        throw err;
      }

      if (sale.status === 'CANCELLED') {
        const err = new Error('This sale invoice has already been cancelled.');
        err.statusCode = 400;
        throw err;
      }

      sale.status = 'CANCELLED';
      sale.cancelledBy = req.user._id;
      sale.cancelledAt = new Date();
      sale.cancellationReason = reason.trim() || 'Cancelled by Admin';
      await sale.save(opts);

      // Restore stock for each item and write audit trail
      for (const item of sale.items) {
        const prodQuery = Product.findById(item.product);
        if (session) prodQuery.session(session);
        const product = await prodQuery;
        if (!product) continue;

        const previousStock = product.stock;
        const updatedProduct = await Product.findByIdAndUpdate(
          product._id,
          { $inc: { stock: item.quantity } },
          { new: true, ...opts }
        );

        await StockTransaction.create(
          [
            {
              product: product._id,
              transactionType: 'SALE_CANCELLATION',
              quantityChanged: item.quantity,
              previousStock,
              newStock: updatedProduct.stock,
              referenceId: sale._id,
              referenceModel: 'Sale',
              note: `Cancelled Invoice ${sale.invoiceNumber}: ${sale.cancellationReason}`,
              user: req.user._id,
            },
          ],
          opts
        );
      }

      return sale;
    });

    res.status(200).json({
      success: true,
      message: `Invoice ${cancelledSale.invoiceNumber} cancelled and stock restored.`,
      sale: cancelledSale,
    });
  } catch (error) {
    if (error.statusCode) {
      res.status(error.statusCode);
    }
    next(error);
  }
};

module.exports = {
  getBillingConfig,
  createSale,
  getSales,
  getSaleById,
  cancelSale,
};
