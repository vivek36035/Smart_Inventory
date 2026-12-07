const express = require('express');
const {
  getInventoryOverview,
  getStockTransactions,
  adjustInventory,
} = require('../controllers/inventoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { adjustInventoryValidator } = require('../validators/inventoryValidators');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('ADMIN', 'STAFF'), getInventoryOverview);
router.get('/transactions', authorizeRoles('ADMIN'), getStockTransactions);
router.post(
  '/adjust',
  authorizeRoles('ADMIN'),
  adjustInventoryValidator,
  handleValidationErrors,
  adjustInventory
);

module.exports = router;
