const express = require('express');
const {
  getBillingConfig,
  createSale,
  getSales,
  getSaleById,
  cancelSale,
} = require('../controllers/saleController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { createSaleValidator, cancelSaleValidator } = require('../validators/saleValidators');

const router = express.Router();

router.use(protect);

router.get('/config', authorizeRoles('ADMIN', 'STAFF'), getBillingConfig);
router.get('/', authorizeRoles('ADMIN', 'STAFF'), getSales);
router.get('/:id', authorizeRoles('ADMIN', 'STAFF'), getSaleById);
router.post('/', authorizeRoles('ADMIN', 'STAFF'), createSaleValidator, handleValidationErrors, createSale);

// Controlled cancellation is Admin-only (never silently delete completed sales)
router.post(
  '/:id/cancel',
  authorizeRoles('ADMIN'),
  cancelSaleValidator,
  handleValidationErrors,
  cancelSale
);

module.exports = router;
