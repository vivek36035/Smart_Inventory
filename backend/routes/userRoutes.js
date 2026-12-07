const express = require('express');
const {
  createStaff,
  getStaffList,
  getStaffById,
  updateStaff,
  toggleStaffStatus,
  resetStaffPassword,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const {
  createStaffValidator,
  updateStaffValidator,
  resetStaffPasswordValidator,
} = require('../validators/authValidators');

const router = express.Router();

// All /api/users routes require authenticated ADMIN
router.use(protect, authorizeRoles('ADMIN'));

router.get('/', getStaffList);
router.get('/:id', getStaffById);
router.post('/', createStaffValidator, handleValidationErrors, createStaff);
router.put('/:id', updateStaffValidator, handleValidationErrors, updateStaff);
router.patch('/:id/status', toggleStaffStatus);
router.put(
  '/:id/reset-password',
  resetStaffPasswordValidator,
  handleValidationErrors,
  resetStaffPassword
);

module.exports = router;
