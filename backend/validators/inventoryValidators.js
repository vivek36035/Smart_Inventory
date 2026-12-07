const { body } = require('express-validator');

const adjustInventoryValidator = [
  body('productId').isMongoId().withMessage('Valid productId is required'),
  body('adjustmentType')
    .isIn(['ADD', 'SUBTRACT', 'SET'])
    .withMessage('Adjustment type must be ADD, SUBTRACT, or SET'),
  body('quantity')
    .isFloat({ min: 0 })
    .withMessage('Quantity must be 0 or greater'),
  body('note')
    .optional({ checkFalsy: true })
    .trim()
    .isLength({ max: 250 })
    .withMessage('Note cannot exceed 250 characters'),
];

module.exports = { adjustInventoryValidator };
