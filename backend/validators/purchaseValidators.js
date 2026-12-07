const { body } = require('express-validator');

const createPurchaseValidator = [
  body('supplier')
    .notEmpty()
    .withMessage('Supplier is required')
    .isMongoId()
    .withMessage('Invalid supplier ID'),
  body('purchaseInvoiceNumber')
    .trim()
    .notEmpty()
    .withMessage('Purchase invoice number is required')
    .isLength({ max: 60 })
    .withMessage('Purchase invoice number cannot exceed 60 characters'),
  body('items')
    .isArray({ min: 1 })
    .withMessage('At least one product item is required for a purchase'),
  body('items.*.product')
    .isMongoId()
    .withMessage('Each purchase item must reference a valid product'),
  body('items.*.quantity')
    .isInt({ min: 1 })
    .withMessage('Purchase quantity must be at least 1'),
  body('items.*.purchasePrice')
    .isFloat({ min: 0 })
    .withMessage('Purchase price must be 0 or greater'),
  body('additionalCharges')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Additional charges cannot be negative'),
  body('purchaseDate')
    .optional()
    .isISO8601()
    .withMessage('Purchase date must be a valid date'),
  body('notes')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Notes cannot exceed 500 characters'),
];

module.exports = { createPurchaseValidator };
