const User = require('../models/User');
const Sale = require('../models/Sale');

const round2 = (num) => Math.round((Number(num) + Number.EPSILON) * 100) / 100;

/**
 * @desc    Create a new Staff account (Admin-only)
 * @route   POST /api/users
 * @access  Private (ADMIN only)
 */
const createStaff = async (req, res, next) => {
  try {
    const { fullName, email, mobileNumber, password } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400);
      return next(new Error('A user with this email already exists.'));
    }

    // Force role to STAFF; only Admin can create Staff accounts
    const staff = await User.create({
      fullName,
      email,
      mobileNumber,
      password,
      role: 'STAFF',
      isActive: true,
      createdBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: 'Staff account created successfully',
      staff: {
        _id: staff._id,
        fullName: staff.fullName,
        email: staff.email,
        mobileNumber: staff.mobileNumber,
        role: staff.role,
        isActive: staff.isActive,
        createdAt: staff.createdAt,
        billsCount: 0,
        totalSalesAmount: 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all Staff accounts with sales stats
 * @route   GET /api/users
 * @access  Private (ADMIN only)
 */
const getStaffList = async (req, res, next) => {
  try {
    const [staffMembers, salesAgg] = await Promise.all([
      User.find({ role: 'STAFF' }).select('-password').sort({ createdAt: -1 }).lean(),
      Sale.aggregate([
        { $match: { status: 'COMPLETED' } },
        {
          $group: {
            _id: '$staff',
            billsCount: { $sum: 1 },
            totalSalesAmount: { $sum: '$finalAmount' },
          },
        },
      ]),
    ]);

    const statsMap = new Map(salesAgg.map((s) => [String(s._id), s]));

    const enriched = staffMembers.map((member) => {
      const st = statsMap.get(String(member._id));
      return {
        ...member,
        billsCount: st?.billsCount || 0,
        totalSalesAmount: round2(st?.totalSalesAmount || 0),
      };
    });

    res.status(200).json({
      success: true,
      count: enriched.length,
      staff: enriched,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single Staff profile + recent sales history
 * @route   GET /api/users/:id
 * @access  Private (ADMIN only)
 */
const getStaffById = async (req, res, next) => {
  try {
    const staff = await User.findOne({ _id: req.params.id, role: 'STAFF' }).select('-password');
    if (!staff) {
      res.status(404);
      return next(new Error('Staff account not found.'));
    }

    const [recentSales, statsAgg] = await Promise.all([
      Sale.find({ staff: staff._id })
        .select('invoiceNumber saleDate finalAmount status customerName')
        .sort({ saleDate: -1 })
        .limit(10),
      Sale.aggregate([
        { $match: { staff: staff._id, status: 'COMPLETED' } },
        {
          $group: {
            _id: null,
            billsCount: { $sum: 1 },
            totalSalesAmount: { $sum: '$finalAmount' },
          },
        },
      ]),
    ]);

    const stats = statsAgg[0] || { billsCount: 0, totalSalesAmount: 0 };

    res.status(200).json({
      success: true,
      staff: {
        ...staff.toObject(),
        billsCount: stats.billsCount,
        totalSalesAmount: round2(stats.totalSalesAmount),
      },
      recentSales,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update Staff account details (cannot escalate role to ADMIN)
 * @route   PUT /api/users/:id
 * @access  Private (ADMIN only)
 */
const updateStaff = async (req, res, next) => {
  try {
    const staff = await User.findOne({ _id: req.params.id, role: 'STAFF' });
    if (!staff) {
      res.status(404);
      return next(new Error('Staff account not found.'));
    }

    const { fullName, email, mobileNumber, isActive } = req.body;

    if (email !== undefined && email !== staff.email) {
      const duplicate = await User.findOne({ _id: { $ne: staff._id }, email });
      if (duplicate) {
        res.status(400);
        return next(new Error('Another account with this email already exists.'));
      }
      staff.email = email;
    }

    if (fullName !== undefined) staff.fullName = fullName.trim();
    if (mobileNumber !== undefined) staff.mobileNumber = mobileNumber.trim();
    if (isActive !== undefined) staff.isActive = Boolean(isActive);

    const updated = await staff.save();

    res.status(200).json({
      success: true,
      message: 'Staff account updated successfully',
      staff: {
        _id: updated._id,
        fullName: updated.fullName,
        email: updated.email,
        mobileNumber: updated.mobileNumber,
        role: updated.role,
        isActive: updated.isActive,
        createdAt: updated.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Activate or Deactivate a Staff account
 * @route   PATCH /api/users/:id/status
 * @access  Private (ADMIN only)
 */
const toggleStaffStatus = async (req, res, next) => {
  try {
    const staff = await User.findOne({ _id: req.params.id, role: 'STAFF' });
    if (!staff) {
      res.status(404);
      return next(new Error('Staff account not found.'));
    }

    const nextStatus =
      typeof req.body.isActive === 'boolean' ? req.body.isActive : !staff.isActive;
    staff.isActive = nextStatus;
    const updated = await staff.save();

    res.status(200).json({
      success: true,
      message: `Staff account ${updated.isActive ? 'activated' : 'deactivated'} successfully`,
      staff: {
        _id: updated._id,
        fullName: updated.fullName,
        email: updated.email,
        mobileNumber: updated.mobileNumber,
        role: updated.role,
        isActive: updated.isActive,
        createdAt: updated.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reset a Staff member's password (Admin-only)
 * @route   PUT /api/users/:id/reset-password
 * @access  Private (ADMIN only)
 */
const resetStaffPassword = async (req, res, next) => {
  try {
    const staff = await User.findOne({ _id: req.params.id, role: 'STAFF' }).select('+password');
    if (!staff) {
      res.status(404);
      return next(new Error('Staff account not found.'));
    }

    staff.password = req.body.newPassword;
    await staff.save();

    res.status(200).json({
      success: true,
      message: `Password reset successfully for ${staff.fullName}`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createStaff,
  getStaffList,
  getStaffById,
  updateStaff,
  toggleStaffStatus,
  resetStaffPassword,
};
