/**
 * Role-Based Authorization Middleware
 * Restricts route access to specified user roles (e.g., 'ADMIN', 'STAFF').
 */
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      res.status(401);
      return next(new Error('Not authorized. Authentication required.'));
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403);
      return next(
        new Error(`Access denied. Role '${req.user.role}' is not permitted to perform this action.`)
      );
    }

    next();
  };
};

module.exports = { authorizeRoles };
