const User = require('../models/User');
const generateToken = require('../utils/generateToken');

/**
 * Formats user document for safe API responses (excludes password).
 */
const formatUserResponse = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  mobileNumber: user.mobileNumber,
  role: user.role,
  isActive: user.isActive,
  businessName: user.businessName,
  businessAddress: user.businessAddress,
  businessPhone: user.businessPhone,
  taxPercentage: user.taxPercentage,
  createdAt: user.createdAt,
});

/**
 * @desc    Check whether the single store Admin account has already been registered
 * @route   GET /api/auth/setup-status
 * @access  Public
 */
const getAuthSetupStatus = async (req, res, next) => {
  try {
    const adminExists = await User.exists({ role: 'ADMIN' });
    res.status(200).json({
      success: true,
      adminExists: Boolean(adminExists),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Register the single Store Admin (Shop Owner) account
 * @route   POST /api/auth/register-admin
 * @access  Public (only allowed when no Admin exists yet)
 */
const registerAdmin = async (req, res, next) => {
  try {
    const adminExists = await User.exists({ role: 'ADMIN' });
    if (adminExists) {
      res.status(403);
      return next(
        new Error('Store Admin is already registered. Public Admin registration is disabled.')
      );
    }

    const { fullName, email, mobileNumber, password, businessName, businessAddress, businessPhone } =
      req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      res.status(400);
      return next(new Error('An account with this email already exists.'));
    }

    // Force role to ADMIN regardless of request payload
    const adminUser = await User.create({
      fullName,
      email,
      mobileNumber: mobileNumber || '',
      password,
      role: 'ADMIN',
      isActive: true,
      businessName: businessName || 'Smart Retail Store',
      businessAddress: businessAddress || '',
      businessPhone: businessPhone || mobileNumber || '',
    });

    const token = generateToken(adminUser);

    res.status(201).json({
      success: true,
      message: 'Admin account registered successfully',
      token,
      user: formatUserResponse(adminUser),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Login for Admin or Staff using email & password
 * @route   POST /api/auth/login
 * @access  Public
 */
const loginUser = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+password');
    if (!user) {
      res.status(401);
      return next(new Error('Invalid email or password.'));
    }

    const isMatch = await user.matchPassword(password);
    if (!isMatch) {
      res.status(401);
      return next(new Error('Invalid email or password.'));
    }

    if (!user.isActive) {
      res.status(403);
      return next(new Error('Your account is deactivated. Please contact the Admin.'));
    }

    const token = generateToken(user);

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.fullName}`,
      token,
      user: formatUserResponse(user),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get currently logged-in user's profile
 * @route   GET /api/auth/me
 * @access  Private (ADMIN, STAFF)
 */
const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: formatUserResponse(req.user),
  });
};

/**
 * @desc    Update own profile (and business settings if ADMIN)
 * @route   PUT /api/auth/profile
 * @access  Private (ADMIN, STAFF)
 */
const updateProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const { fullName, mobileNumber, businessName, businessAddress, businessPhone, taxPercentage } =
      req.body;

    if (fullName !== undefined) user.fullName = fullName;
    if (mobileNumber !== undefined) user.mobileNumber = mobileNumber;

    // Only Admin can modify shop/business settings
    if (user.role === 'ADMIN') {
      if (businessName !== undefined) user.businessName = businessName;
      if (businessAddress !== undefined) user.businessAddress = businessAddress;
      if (businessPhone !== undefined) user.businessPhone = businessPhone;
      if (taxPercentage !== undefined) user.taxPercentage = Number(taxPercentage);
    }

    const updatedUser = await user.save();

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      user: formatUserResponse(updatedUser),
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Change logged-in user's password
 * @route   PUT /api/auth/change-password
 * @access  Private (ADMIN, STAFF)
 */
const changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;

    const user = await User.findById(req.user._id).select('+password');
    if (!user) {
      res.status(404);
      return next(new Error('User not found.'));
    }

    const isMatch = await user.matchPassword(currentPassword);
    if (!isMatch) {
      res.status(400);
      return next(new Error('Current password is incorrect.'));
    }

    user.password = newPassword;
    await user.save();

    res.status(200).json({
      success: true,
      message: 'Password updated successfully',
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Logout endpoint (client discards JWT)
 * @route   POST /api/auth/logout
 * @access  Private
 */
const logoutUser = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
};

module.exports = {
  getAuthSetupStatus,
  registerAdmin,
  loginUser,
  getMe,
  updateProfile,
  changePassword,
  logoutUser,
};
