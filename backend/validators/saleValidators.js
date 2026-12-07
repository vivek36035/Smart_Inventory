const { body } = require('express-validator');

const createSaleValidator = [
  body('items')
    .isArray({ min: 1 })
    .withMessage('Billing cart must contain at least one product'),
  body('items.*.product')
    .isMongoId()
    .withMessage('Each cart item must reference a valid product'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Product quantity must be at least 1'),
  body('discount')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Discount cannot be negative'),
  body('paymentMethod')
    .optional()
    .equals('CASH')
    .withMessage('Only CASH payment is supported'),
  body('customerName')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 100 })
    .withMessage('Customer name cannot exceed 100 characters'),
  body('customerPhone')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 20 })
    .withMessage('Customer phone cannot exceed 20 characters'),
];

const cancelSaleValidator = [
  body('reason')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 250 })
    .withMessage('Cancellation reason cannot exceed 250 characters'),
];

module.exports = {
  createSaleValidator,
  cancelSaleValidator,
};
