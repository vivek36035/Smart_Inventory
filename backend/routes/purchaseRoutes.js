const express = require('express');
const {
  getPurchases,
  getPurchaseById,
  createPurchase,
} = require('../controllers/purchaseController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { createPurchaseValidator } = require('../validators/purchaseValidators');

const router = express.Router();

// Purchase management is strictly Admin-only
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getPurchases);
router.get('/:id', getPurchaseById);
router.post('/', createPurchaseValidator, handleValidationErrors, createPurchase);

module.exports = router;
