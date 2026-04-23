import AppError from '../utils/appError.js';
import { roleHierarchy, rolePermissions } from '../utils/permissions.js';

export const requirePermission = (permission) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Unauthorized', 401));
  }

  const permissions = rolePermissions[req.user.role] || [];
  if (!permissions.includes(permission)) {
    return next(new AppError('Forbidden: missing permission', 403));
  }

  return next();
};

export const requireMinimumRole = (minimumRole) => (req, res, next) => {
  if (!req.user) {
    return next(new AppError('Unauthorized', 401));
  }

  const currentLevel = roleHierarchy[req.user.role] || 0;
  const minimumLevel = roleHierarchy[minimumRole] || 0;

  if (currentLevel < minimumLevel) {
    return next(new AppError('Forbidden: insufficient role level', 403));
  }

  return next();
};
