const express = require('express');
const {
  getAuthSetupStatus,
  registerAdmin,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  logoutUser,
} = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { handleValidationErrors } = require('../middleware/validateMiddleware');
const {
  registerAdminValidator,
  loginValidator,
  updateProfileValidator,
  changePasswordValidator,
} = require('../validators/authValidators');

const router = express.Router();

// Public routes (Setup check + first-time Admin registration + Admin/Staff login)
router.get('/setup-status', getAuthSetupStatus);
router.post('/register-admin', registerAdminValidator, handleValidationErrors, registerAdmin);
router.post('/login', loginValidator, handleValidationErrors, loginUser);

// Protected routes (authenticated Admin or Staff)
router.get('/me', protect, getMe);
router.put('/profile', protect, updateProfileValidator, handleValidationErrors, updateProfile);
router.put(
  '/change-password',
  protect,
  changePasswordValidator,
  handleValidationErrors,
  changePassword
);
router.post('/logout', protect, logoutUser);

module.exports = router;
