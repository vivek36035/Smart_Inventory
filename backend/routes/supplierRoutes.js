const express = require('express');
const {
  getSuppliers,
  getSupplierById,
  createSupplier,
  updateSupplier,
  deleteSupplier,
} = require('../controllers/supplierController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { supplierValidator } = require('../validators/supplierValidators');

const router = express.Router();

// Supplier management is strictly Admin-only
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getSuppliers);
router.get('/:id', getSupplierById);
router.post('/', supplierValidator, handleValidationErrors, createSupplier);
router.put('/:id', supplierValidator, handleValidationErrors, updateSupplier);
router.delete('/:id', deleteSupplier);

module.exports = router;
