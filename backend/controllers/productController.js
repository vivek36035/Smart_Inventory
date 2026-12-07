const Product = require('../models/Product');
const Category = require('../models/Category');
const Purchase = require('../models/Purchase');
const Sale = require('../models/Sale');
const StockTransaction = require('../models/StockTransaction');

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get paginated products with search, category filter, and stock status filter
 * @route   GET /api/products
 * @access  Private (ADMIN, STAFF)
 */
const getProducts = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
      stockStatus = 'all',
      page = 1,
      limit = 10,
      includeInactive = 'false',
    } = req.query;

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 10));
    const skip = (pageNum - 1) * limitNum;

    const filter = {};

    if (req.user.role !== 'ADMIN' || includeInactive !== 'true') {
      filter.isActive = true;
    }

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

    if (stockStatus === 'out') {
      filter.stock = 0;
    } else if (stockStatus === 'low') {
      filter.$expr = {
        $and: [{ $gt: ['$stock', 0] }, { $lte: ['$stock', '$minStockLevel'] }],
      };
    } else if (stockStatus === 'in') {
      filter.stock = { $gt: 0 };
    }

    const selectFields = req.user.role === 'ADMIN' ? '' : '-purchasePrice';

    const [products, total] = await Promise.all([
      Product.find(filter)
        .select(selectFields)
        .populate('category', 'name')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Product.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      products,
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
 * @desc    Get single product details (+ recent stock movements for Admin)
 * @route   GET /api/products/:id
 * @access  Private (ADMIN, STAFF)
 */
const getProductById = async (req, res, next) => {
  try {
    const selectFields = req.user.role === 'ADMIN' ? '' : '-purchasePrice';

    const product = await Product.findById(req.params.id)
      .select(selectFields)
      .populate('category', 'name description');

    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    let recentTransactions = [];
    if (req.user.role === 'ADMIN') {
      recentTransactions = await StockTransaction.find({ product: product._id })
        .populate('user', 'fullName role')
        .sort({ date: -1 })
        .limit(10);
    }

    res.status(200).json({
      success: true,
      product,
      recentTransactions,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new product with unique SKU validation
 * @route   POST /api/products
 * @access  Private (ADMIN only)
 */
const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      sku,
      category,
      description,
      purchasePrice,
      sellingPrice,
      stock = 0,
      minStockLevel = 5,
      unit = 'piece',
      imageUrl = '',
    } = req.body;

    const normalizedSku = sku ? sku.trim().toUpperCase() : '';

    if (normalizedSku) {
      const existingSku = await Product.findOne({ sku: normalizedSku });
      if (existingSku) {
        res.status(400);
        return next(new Error(`SKU "${normalizedSku}" is already in use by another product.`));
      }
    }

    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      res.status(400);
      return next(new Error('Selected category does not exist.'));
    }

    const initialStock = Number(stock) || 0;

    const product = await Product.create({
      name: name.trim(),
      sku: normalizedSku,
      category,
      description: description || '',
      purchasePrice: Number(purchasePrice),
      sellingPrice: Number(sellingPrice),
      stock: initialStock,
      minStockLevel: Number(minStockLevel) || 0,
      unit,
      imageUrl: imageUrl || '',
      createdBy: req.user._id,
    });

    if (initialStock > 0) {
      await StockTransaction.create({
        product: product._id,
        transactionType: 'ADJUSTMENT',
        quantityChanged: initialStock,
        previousStock: 0,
        newStock: initialStock,
        referenceModel: 'Manual',
        note: 'Opening stock added on product creation',
        user: req.user._id,
      });
    }

    const populated = await product.populate('category', 'name');

    res.status(201).json({
      success: true,
      message: 'Product created successfully',
      product: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update product details (logs StockTransaction if stock value changed)
 * @route   PUT /api/products/:id
 * @access  Private (ADMIN only)
 */
const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    const {
      name,
      sku,
      category,
      description,
      purchasePrice,
      sellingPrice,
      stock,
      minStockLevel,
      unit,
      imageUrl,
      isActive,
    } = req.body;

    if (sku !== undefined) {
      const normalizedSku = sku ? sku.trim().toUpperCase() : '';
      if (normalizedSku) {
        const duplicateSku = await Product.findOne({
          _id: { $ne: product._id },
          sku: normalizedSku,
        });
        if (duplicateSku) {
          res.status(400);
          return next(new Error(`SKU "${normalizedSku}" is already used by another product.`));
        }
      }
      product.sku = normalizedSku;
    }

    if (category !== undefined) {
      const categoryDoc = await Category.findById(category);
      if (!categoryDoc) {
        res.status(400);
        return next(new Error('Selected category does not exist.'));
      }
      product.category = category;
    }

    if (name !== undefined) product.name = name.trim();
    if (description !== undefined) product.description = description;
    if (purchasePrice !== undefined) product.purchasePrice = Number(purchasePrice);
    if (sellingPrice !== undefined) product.sellingPrice = Number(sellingPrice);
    if (minStockLevel !== undefined) product.minStockLevel = Number(minStockLevel);
    if (unit !== undefined) product.unit = unit;
    if (imageUrl !== undefined) product.imageUrl = imageUrl;
    if (isActive !== undefined) product.isActive = isActive;

    const previousStock = product.stock;
    let stockChanged = false;
    if (stock !== undefined && Number(stock) !== previousStock) {
      const nextStock = Number(stock);
      if (nextStock < 0) {
        res.status(400);
        return next(new Error('Stock cannot be negative.'));
      }
      product.stock = nextStock;
      stockChanged = true;
    }

    const updated = await product.save();

    if (stockChanged) {
      await StockTransaction.create({
        product: updated._id,
        transactionType: 'ADJUSTMENT',
        quantityChanged: updated.stock - previousStock,
        previousStock,
        newStock: updated.stock,
        referenceModel: 'Manual',
        note: 'Stock updated from product editor',
        user: req.user._id,
      });
    }

    const populated = await updated.populate('category', 'name');

    res.status(200).json({
      success: true,
      message: 'Product updated successfully',
      product: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a product safely (blocks hard delete if referenced in sales/purchases)
 * @route   DELETE /api/products/:id
 * @access  Private (ADMIN only)
 */
const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      res.status(404);
      return next(new Error('Product not found.'));
    }

    const [hasSales, hasPurchases] = await Promise.all([
      Sale.exists({ 'items.product': product._id }),
      Purchase.exists({ 'items.product': product._id }),
    ]);

    if (hasSales || hasPurchases) {
      res.status(400);
      return next(
        new Error(
          'Cannot delete this product because it is linked to historical sales or purchases. You can deactivate it instead.'
        )
      );
    }

    await StockTransaction.deleteMany({ product: product._id });
    await product.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Product deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
