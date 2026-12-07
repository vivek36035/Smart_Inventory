const express = require('express');
const { getReportsOverview } = require('../controllers/reportController');
const { protect } = require('../middleware/authMiddleware');
const { authorizeRoles } = require('../middleware/roleMiddleware');

const router = express.Router();

// Business Reports & Analytics are strictly Admin-only
router.use(protect, authorizeRoles('ADMIN'));

router.get('/overview', getReportsOverview);

module.exports = router;
