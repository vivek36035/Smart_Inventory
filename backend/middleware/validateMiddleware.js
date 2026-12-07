const { validationResult } = require('express-validator');

/**
 * Reusable express-validator error formatter.
 * Returns 400 Bad Request with the first/all validation error messages.
 */
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      success: false,
      message: errors.array()[0].msg,
      errors: errors.array().map((err) => ({
        field: err.path,
        message: err.msg,
      })),
    });
  }
  next();
};

module.exports = { handleValidationErrors };
