const express = require('express');
const {
  getCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { categoryValidator } = require('../validators/categoryValidators');

const router = express.Router();

router.use(protect);

router.get('/', authorizeRoles('ADMIN', 'STAFF'), getCategories);
router.get('/:id', authorizeRoles('ADMIN', 'STAFF'), getCategoryById);

router.post('/', authorizeRoles('ADMIN'), categoryValidator, handleValidationErrors, createCategory);
router.put('/:id', authorizeRoles('ADMIN'), categoryValidator, handleValidationErrors, updateCategory);
router.delete('/:id', authorizeRoles('ADMIN'), deleteCategory);

module.exports = router;
