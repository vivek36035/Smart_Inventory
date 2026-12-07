const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get inventory overview, stock status alerts, and summary counts
 * @route   GET /api/inventory
 * @access  Private (ADMIN, STAFF)
 */
const getInventoryOverview = async (req, res, next) => {
  try {
    const { search = '', category = '', status = 'all' } = req.query;

    const filter = { isActive: true };

    if (search.trim()) {
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { name: { $regex: safe, $options: 'i' } },
        { sku: { $regex: safe, $options: 'i' } },
      ];
    }

    if (category) {
      filter.category = category;
    }

    if (status === 'out') {
      filter.stock = 0;
    } else if (status === 'low') {
      filter.$expr = {
        $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }],
      };
    } else if (status === 'healthy') {
      filter.$expr = { $gt: ['$stock', '$minStockLevel'] };
    }

    const selectFields = req.user.role === 'ADMIN' ? '' : '-purchasePrice';

    const [items, summaryAgg] = await Promise.all([
      Product.find(filter)
        .select(selectFields)
        .populate('category', 'name')
        .sort({ stock: 1, name: 1 }),
      Product.aggregate([
        { $match: { isActive: true } },
        {
          $group: {
            _id: null,
            totalProducts: { $sum: 1 },
            totalStockUnits: { $sum: '$stock' },
            outOfStockCount: {
              $sum: { $cond: [{ $eq: ['$stock', 0] }, 1, 0] },
            },
            lowStockCount: {
              $sum: {
                $cond: [
                  { $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }] },
                  1,
                  0,
                ],
              },
            },
          },
        },
      ]),
    ]);

    const summary = summaryAgg[0] || {
      totalProducts: 0,
      totalStockUnits: 0,
      outOfStockCount: 0,
      lowStockCount: 0,
    };

    res.status(200).json({
      success: true,
      summary,
      items,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get stock movement transaction history
 * @route   GET /api/inventory/transactions
 * @access  Private (ADMIN only)
 */
const getStockTransactions = async (req, res, next) => {
  try {
    const { productId = '', type = '', page = 1, limit = 20 } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 20));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};
    if (productId) filter.product = productId;
    if (type) filter.transactionType = type;

    const [transactions, total] = await Promise.all([
      StockTransaction.find(filter)
        .populate('product', 'name sku unit')
        .populate('user', 'fullName role')
        .sort({ date: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      StockTransaction.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      transactions,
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
 * @desc    Manual stock adjustment (prevents negative stock and logs StockTransaction)
 * @route   POST /api/inventory/adjust
 * @access  Private (ADMIN only)
 */
const adjustInventory = async (req, res, next) => {
  try {
    const { productId, adjustmentType, quantity, note } = req.body;
    const qty = Number(quantity);

    if ((adjustmentType === 'ADD' || adjustmentType === 'SUBTRACT') && qty <= 0) {
      res.status(400);
      return next(new Error('Quantity must be greater than 0 for ADD or SUBTRACT adjustments.'));
    }

    const product = await Product.findById(productId);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    const previousStock = product.stock;
    let newStock = previousStock;

    if (adjustmentType === 'ADD') {
      newStock = previousStock + qty;
    } else if (adjustmentType === 'SUBTRACT') {
      if (previousStock < qty) {
        res.status(400);
        return next(
          new Error(`Insufficient stock. Available: ${previousStock}, requested deduction: ${qty}.`)
        );
      }
      newStock = previousStock - qty;
    } else if (adjustmentType === 'SET') {
      newStock = qty;
    }

    if (newStock < 0) {
      res.status(400);
      return next(new Error('Stock cannot become negative.'));
    }

    // Atomic conditional update when subtracting to prevent race conditions
    const query =
      adjustmentType === 'SUBTRACT'
        ? { _id: product._id, stock: { $gte: qty } }
        : { _id: product._id };

    const updatedProduct = await Product.findOneAndUpdate(
      query,
      { $set: { stock: newStock } },
      { new: true }
    ).populate('category', 'name');

    if (!updatedProduct) {
      res.status(400);
      return next(new Error('Stock changed concurrently; insufficient stock for adjustment.'));
    }

    const transaction = await StockTransaction.create({
      product: updatedProduct._id,
      transactionType: 'ADJUSTMENT',
      quantityChanged: newStock - previousStock,
      previousStock,
      newStock,
      referenceModel: 'Manual',
      note: note || `Manual ${adjustmentType} adjustment`,
      user: req.user._id,
    });

    res.status(200).json({
      success: true,
      message: 'Stock adjusted successfully',
      product: updatedProduct,
      transaction,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getInventoryOverview,
  getStockTransactions,
  adjustInventory,
};
