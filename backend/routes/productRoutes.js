const express = require('express');
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { createProductValidator, updateProductValidator } = require('../validators/productValidators');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('ADMIN', 'STAFF'), getProducts);
router.get('/:id', authorizeRoles('ADMIN', 'STAFF'), getProductById);

router.post('/', authorizeRoles('ADMIN'), createProductValidator, handleValidationErrors, createProduct);
router.put('/:id', authorizeRoles('ADMIN'), updateProductValidator, handleValidationErrors, updateProduct);
router.delete('/:id', authorizeRoles('ADMIN'), deleteProduct);

module.exports = router;
