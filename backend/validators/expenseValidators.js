const { body } = require('express-validator');

const EXPENSE_CATEGORIES = [
  'Shop Rent',
  'Electricity Bill',
  'Transport',
  'Maintenance',
  'Supplies',
  'Utilities',
  'Salaries',
  'Other',
];

const expenseValidator = [
  body('title')
    .trim()
    .notEmpty()
    .withMessage('Expense title is required')
    .isLength({ max: 120 })
    .withMessage('Expense title cannot exceed 120 characters'),
  body('category')
    .notEmpty()
    .withMessage('Expense category is required')
    .isIn(EXPENSE_CATEGORIES)
    .withMessage(`Category must be one of: ${EXPENSE_CATEGORIES.join(', ')}`),
  body('amount')
    .notEmpty()
    .withMessage('Expense amount is required')
    .isFloat({ min: 0.01 })
    .withMessage('Expense amount must be greater than 0'),
  body('expenseDate')
    .optional()
    .isISO8601()
    .withMessage('Expense date must be a valid date'),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 400 })
    .withMessage('Description cannot exceed 400 characters'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 300 })
    .withMessage('Notes cannot exceed 300 characters'),
];

module.exports = { EXPENSE_CATEGORIES, expenseValidator };
