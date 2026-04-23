import AppError from '../utils/appError.js';

const passwordRegex =
  /^(?=.*[A-Z])(?=.*\d)(?=.*[ !"#$%&'()*+,\-./:;<=>?@[\\\]^_`{|}~]).{8,}$/;

export const validateRegistration = (req, res, next) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return next(new AppError('Name, email, and password are required', 400));
  }

  if (!passwordRegex.test(password)) {
    return next(
      new AppError(
        'Password must be at least 8 characters and include uppercase, number, and special character',
        400
      )
    );
  }

  return next();
};

export const validateLogin = (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Email and password are required', 400));
  }

  return next();
};

export const validateChangePassword = (req, res, next) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    return next(
      new AppError('Current password and new password are required', 400)
    );
  }

  if (!passwordRegex.test(newPassword)) {
    return next(
      new AppError(
        'New password must be at least 8 characters and include uppercase, number, and special character',
        400
      )
    );
  }

  return next();
};
