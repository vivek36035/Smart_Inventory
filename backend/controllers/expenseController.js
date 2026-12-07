const Expense = require('../models/Expense');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * @desc    Get paginated expenses with filters & category-wise summary
 * @route   GET /api/expenses
 * @access  Private (ADMIN only)
 */
const getExpenses = async (req, res, next) => {
  try {
    const {
      search = '',
      category = '',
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
      const safe = escapeRegex(search.trim());
      filter.$or = [
        { title: { $regex: safe, $options: 'i' } },
        { description: { $regex: safe, $options: 'i' } },
      ];
    }

    if (category) {
      filter.category = category;
    }

    if (startDate || endDate) {
      filter.expenseDate = {};
      if (startDate) filter.expenseDate.$gte = new Date(startDate);
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        filter.expenseDate.$lte = end;
      }
    }

    const [expenses, total, summaryAgg, categoryAgg] = await Promise.all([
      Expense.find(filter)
        .populate('createdBy', 'fullName')
        .sort({ expenseDate: -1, createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Expense.countDocuments(filter),
      Expense.aggregate([
        { $match: filter },
        {
          $group: {
            _id: null,
            totalAmount: { $sum: '$amount' },
            expenseCount: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: filter },
        {
          $group: {
            _id: '$category',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
        { $sort: { totalAmount: -1 } },
      ]),
    ]);

    const summary = summaryAgg[0] || { totalAmount: 0, expenseCount: 0 };

    res.status(200).json({
      success: true,
      expenses,
      summary: {
        totalAmount: round2(summary.totalAmount),
        expenseCount: summary.expenseCount,
      },
      categoryBreakdown: categoryAgg.map((c) => ({
        category: c._id,
        totalAmount: round2(c.totalAmount),
        count: c.count,
      })),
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
 * @desc    Get single expense
 * @route   GET /api/expenses/:id
 * @access  Private (ADMIN only)
 */
const getExpenseById = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id).populate('createdBy', 'fullName');
    if (!expense) {
      res.status(404);
      return next(new Error('Expense record not found.'));
    }
    res.status(200).json({ success: true, expense });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new expense
 * @route   POST /api/expenses
 * @access  Private (ADMIN only)
 */
const createExpense = async (req, res, next) => {
  try {
    const { title, category, amount, description = '', expenseDate, notes = '' } = req.body;

    const expense = await Expense.create({
      title: title.trim(),
      category,
      amount: round2(amount),
      description,
      expenseDate: expenseDate ? new Date(expenseDate) : new Date(),
      notes,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Expense recorded successfully',
      expense,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update an expense
 * @route   PUT /api/expenses/:id
 * @access  Private (ADMIN only)
 */
const updateExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      res.status(404);
      return next(new Error('Expense record not found.'));
    }

    const { title, category, amount, description, expenseDate, notes } = req.body;

    if (title !== undefined) expense.title = title.trim();
    if (category !== undefined) expense.category = category;
    if (amount !== undefined) expense.amount = round2(amount);
    if (description !== undefined) expense.description = description;
    if (expenseDate !== undefined) expense.expenseDate = new Date(expenseDate);
    if (notes !== undefined) expense.notes = notes;

    const updated = await expense.save();

    res.status(200).json({
      success: true,
      message: 'Expense updated successfully',
      expense: updated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete an expense safely
 * @route   DELETE /api/expenses/:id
 * @access  Private (ADMIN only)
 */
const deleteExpense = async (req, res, next) => {
  try {
    const expense = await Expense.findById(req.params.id);
    if (!expense) {
      res.status(404);
      return next(new Error('Expense record not found.'));
    }

    await expense.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Expense deleted successfully',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
};
