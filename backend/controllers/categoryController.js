const Category = require('../models/Category');
const Product = require('../models/Product');

/**
 * @desc    Get all categories with product counts
 * @route   GET /api/categories
 * @access  Private (ADMIN, STAFF)
 */
const getCategories = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = {};

    if (search.trim()) {
      filter.name = { $regex: search.trim(), $options: 'i' };
    }

    const categories = await Category.find(filter).sort({ name: 1 }).lean();

    // Count products per category in one aggregation query
    const counts = await Product.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      productCount: countMap.get(String(cat._id)) || 0,
    }));

    res.status(200).json({
      success: true,
      count: enriched.length,
      categories: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single category and its category-wise products
 * @route   GET /api/categories/:id
 * @access  Private (ADMIN, STAFF)
 */
const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      return next(new Error('Category not found.'));
    }

    const productSelect =
      req.user.role === 'ADMIN' ? '' : '-purchasePrice';

    const products = await Product.find({ category: category._id })
      .select(productSelect)
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      category,
      products,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new category
 * @route   POST /api/categories
 * @access  Private (ADMIN only)
 */
const createCategory = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    // Case-insensitive duplicate check
    const existing = await Category.findOne({
      name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
    });

    if (existing) {
      res.status(400);
      return next(new Error(`Category "${name.trim()}" already exists.`));
    }

    const category = await Category.create({
      name: name.trim(),
      description: description || '',
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      category: { ...category.toObject(), productCount: 0 },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update a category
 * @route   PUT /api/categories/:id
 * @access  Private (ADMIN only)
 */
const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      return next(new Error('Category not found.'));
    }

    const { name, description, isActive } = req.body;

    if (name !== undefined) {
      const duplicate = await Category.findOne({
        _id: { $ne: category._id },
        name: { $regex: `^${name.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      });
      if (duplicate) {
        res.status(400);
        return next(new Error(`Another category named "${name.trim()}" already exists.`));
      }
      category.name = name.trim();
    }

    if (description !== undefined) category.description = description;
    if (isActive !== undefined) category.isActive = isActive;

    const updated = await category.save();
    const productCount = await Product.countDocuments({ category: updated._id });

    res.status(200).json({
      success: true,
      message: 'Category updated successfully',
      category: { ...updated.toObject(), productCount },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Safely delete a category (blocked if products still reference it)
 * @route   DELETE /api/categories/:id
 * @access  Private (ADMIN only)
 */
const deleteCategory = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) {
      res.status(404);
      return next(new Error('Category not found.'));
    }

    const linkedProductsCount = await Product.countDocuments({ category: category._id });
    if (linkedProductsCount > 0) {
      res.status(400);
      return next(
        new Error(
          `Cannot delete "${category.name}" because ${linkedProductsCount} product(s) use this category. Reassign or remove those products first.`
        )
      );
    }

    await category.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Category deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
