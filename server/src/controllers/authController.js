const { promisify } = require('util');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const User = require('../models/userModel');
const { AppError } = require('../utils/AppError');
const catchAsync = require('../utils/catchAsync');
const config = require('../config/config');
const authMiddleware = require('../middlewares/authMiddleware');

const signToken = (id, expiresIn, secret) => {
  return jwt.sign({ id }, secret, {
    expiresIn: expiresIn
  });
};

exports.login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return next(new AppError('Please provide email and password!', 400));
  }

  const user = await User.findOne({ email }).select('+password');

  if (!user || !(await user.correctPassword(password, user.password))) {
    return next(new AppError('Incorrect email or password', 401));
  }

  const accessToken = signToken(user._id, config.jwtExpiresIn, config.jwtSecret);
  const refreshToken = signToken(user._id, config.jwtRefreshExpiresIn, config.jwtRefreshSecret);

  user.refreshToken = refreshToken;
  await user.save({ validateBeforeSave: false });

  res.cookie(config.jwtCookieName, refreshToken, {
    expires: new Date(
      Date.now() + 7 * 24 * 60 * 60 * 1000 // 7 days
    ),
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production'
  });

  user.password = undefined;

  res.status(200).json({
    status: 'success',
    token: accessToken,
    data: {
      user
    }
  });
});

exports.refreshToken = catchAsync(async (req, res, next) => {
  const token = req.cookies[config.jwtCookieName];

  if (!token) {
    return next(new AppError('You are not logged in! Please log in to get access.', 401));
  }

  let decoded;
  try {
    decoded = await promisify(jwt.verify)(token, config.jwtRefreshSecret);
  } catch (err) {
    return next(new AppError('Invalid refresh token. Please log in again.', 401));
  }

  const currentUser = await User.findById(decoded.id);
  if (!currentUser || currentUser.refreshToken !== token) {
    return next(new AppError('The user belonging to this token does no longer exist or the token is invalid.', 401));
  }

  const accessToken = signToken(currentUser._id, config.jwtExpiresIn, config.jwtSecret);

  // also send user data
  currentUser.password = undefined;
  currentUser.refreshToken = undefined;

  res.status(200).json({
    status: 'success',
    token: accessToken,
    data: {
      user: currentUser
    }
  });
});

exports.logout = catchAsync(async (req, res, next) => {
  // On the client, you should also remove the access token
  res.cookie(config.jwtCookieName, 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  // Invalidate the refresh token in the database
  const token = req.cookies[config.jwtCookieName];
  if (token) {
    const decoded = await promisify(jwt.verify)(token, config.jwtRefreshSecret).catch(() => null);
    if (decoded) {
      const user = await User.findById(decoded.id);
      if (user) {
        user.refreshToken = undefined;
        await user.save({ validateBeforeSave: false });
      }
    }
  }

  res.status(200).json({ status: 'success' });
});

exports.forgotPassword = catchAsync(async (req, res, next) => {
  // ... (existing code)
});

exports.resetPassword = catchAsync(async (req, res, next) => {
  // ... (existing code)
});

exports.protect = authMiddleware.protect;

exports.updatePassword = catchAsync(async (req, res, next) => {
  const { oldPassword, newPassword, newPasswordConfirm } = req.body;

  // 1) Get user from collection
  const user = req.user; // User is available from the protect middleware

  // 2) Check if posted current password is correct
  if (!(await user.correctPassword(oldPassword, user.password))) {
    return next(new AppError('Your current password is wrong', 401));
  }

  // 3) If all good, update password
  if (newPassword !== newPasswordConfirm) {
    return next(new AppError('New password and confirm password do not match', 400));
  }

  user.password = newPassword;
  user.passwordConfirm = newPasswordConfirm; // This will be validated by the model
  await user.save();

  // 4) Log out the user by clearing the refresh token cookie and invalidating the refresh token in the database
  res.cookie(config.jwtCookieName, 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  if (user.refreshToken) {
    user.refreshToken = undefined;
    await user.save({ validateBeforeSave: false });
  }

  res.status(200).json({
    status: 'success',
    message: 'Password updated successfully. Please log in again.'
  });
});

exports.changePassword = catchAsync(async (req, res, next) => {
  const { oldPassword, newPassword } = req.body;

  // 1) Get user from collection
  const user = req.user; // User is available from the protect middleware

  // 2) Check if posted current password is correct
  if (!(await user.correctPassword(oldPassword, user.password))) {
    return next(new AppError('Your current password is wrong', 401));
  }

  // 3) If all good, update password
  user.password = newPassword;
  user.passwordConfirm = newPassword; // For model validation
  await user.save();

  // 4) Log out the user by clearing the refresh token cookie and invalidating the refresh token in the database
  res.cookie(config.jwtCookieName, 'loggedout', {
    expires: new Date(Date.now() + 10 * 1000),
    httpOnly: true
  });

  if (user.refreshToken) {
    user.refreshToken = undefined;
    await user.save({ validateBeforeSave: false });
  }

  res.status(200).json({
    status: 'success',
    message: 'Password changed successfully. Please log in again.'
  });
});
