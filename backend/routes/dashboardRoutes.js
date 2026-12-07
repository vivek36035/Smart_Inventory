const express = require('express');
const { getAdminDashboard, getStaffDashboard } = require('../controllers/dashboardController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect);

router.get('/admin', authorizeRoles('ADMIN'), getAdminDashboard);
router.get('/staff', authorizeRoles('ADMIN', 'STAFF'), getStaffDashboard);

module.exports = router;
