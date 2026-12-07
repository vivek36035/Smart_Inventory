const express = require('express');
const {
  getExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const { expenseValidator } = require('../validators/expenseValidators');

const router = express.Router();

// Expense management is strictly Admin-only
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getExpenses);
router.get('/:id', getExpenseById);
router.post('/', expenseValidator, handleValidationErrors, createExpense);
router.put('/:id', expenseValidator, handleValidationErrors, updateExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
