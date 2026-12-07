const { body } = require('express-validator');

const ALLOWED_UNITS = [
  'piece',
  'kg',
  'gram',
  'litre',
  'ml',
  'packet',
  'box',
  'dozen',
  'bottle',
  'other',
];

const createProductValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Product name is required')
    .isLength({ max: 150 })
    .withMessage('Product name cannot exceed 150 characters'),
  body('sku')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 50 })
    .withMessage('SKU cannot exceed 50 characters'),
  body('category')
    .notEmpty()
    .withMessage('Category is required')
    .isMongoId()
    .withMessage('Please select a valid category'),
  body('purchasePrice')
    .notEmpty()
    .withMessage('Purchase price is required')
    .isFloat({ min: 0 })
    .withMessage('Purchase price must be 0 or greater'),
  body('sellingPrice')
    .notEmpty()
    .withMessage('Selling price is required')
    .isFloat({ min: 0 })
    .withMessage('Selling price must be 0 or greater'),
  body('stock')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Available stock cannot be negative'),
  body('minStockLevel')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum stock level cannot be negative'),
  body('unit')
    .notEmpty()
    .withMessage('Unit is required')
    .isIn(ALLOWED_UNITS)
    .withMessage(`Unit must be one of: ${ALLOWED_UNITS.join(', ')}`),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL()
    .withMessage('Image URL must be a valid URL'),
];

const updateProductValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Product name cannot be empty')
    .isLength({ max: 150 })
    .withMessage('Product name cannot exceed 150 characters'),
  body('sku')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('SKU cannot be empty')
    .isLength({ max: 50 })
    .withMessage('SKU cannot exceed 50 characters'),
  body('category').optional().isMongoId().withMessage('Please select a valid category'),
  body('purchasePrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Purchase price must be 0 or greater'),
  body('sellingPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Selling price must be 0 or greater'),
  body('stock').optional().isFloat({ min: 0 }).withMessage('Available stock cannot be negative'),
  body('minStockLevel')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('Minimum stock level cannot be negative'),
  body('unit')
    .optional()
    .isIn(ALLOWED_UNITS)
    .withMessage(`Unit must be one of: ${ALLOWED_UNITS.join(', ')}`),
  body('description')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 500 })
    .withMessage('Description cannot exceed 500 characters'),
  body('imageUrl')
    .optional({ checkFalsy: true })
    .trim()
    .isURL()
    .withMessage('Image URL must be a valid URL'),
  body('isActive').optional().isBoolean().withMessage('isActive must be a boolean'),
];

module.exports = {
  ALLOWED_UNITS,
  createProductValidator,
  updateProductValidator,
};
