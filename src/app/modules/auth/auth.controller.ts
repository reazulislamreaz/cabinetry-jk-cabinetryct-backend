import { StatusCodes } from 'http-status-codes';
import { config } from '../../config';
import { TokenService } from '../token/token.services';
import { AuthService } from './auth.service';
import catchAsync from '../../utils/catchAsync';
import { Request, Response } from 'express';
import sendResponse from '../../utils/sendResponse';
import User from '../user/user.model';
import AppError from '../../errors/AppError';
import validateUserStatus from '../../helper/validateUserStatus';
import bcrypt from 'bcrypt';
// Register
const register = catchAsync(async (req: Request, res: Response) => {
  const result = await AuthService.register(req.body);

  sendResponse(res, {
    statusCode: StatusCodes.CREATED,
    success: true,
    message: 'User registered successfully.',
    data: result,
  });
});

// Login
const login = catchAsync(async (req, res) => {
  const email = String(req.body.email || '')
    .toLowerCase()
    .trim();
  const { password } = req.body;

  const user = await User.findOne({
    email,
  }).select('+password');

  if (!user) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'Invalid credentials.');
  }
  // Validate user status
  validateUserStatus(user);

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'Invalid credentials.');
  }

  // Generate tokens
  const tokens = await TokenService.accessAndRefreshToken(user);

  // SPA reads tokens from the JSON body — clear any legacy HttpOnly cookies
  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/' });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'User logged in successfully.',
    data: {
      user: {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        profileImage: user.profileImage,
        email: user.email,
        role: user.role,
      },
      tokens,
    },
  });
});

// Verify OTP
const verifyOtp = catchAsync(async (req, res) => {
  const { email, otp } = req.body;
  const result = await AuthService.verifyOtp({ email, otp });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: result.message,
    data: {
      user: result.email,
      verified: result.verified,
    },
  });
});

// Resend OTP
const resendOtp = catchAsync(async (req, res) => {
  const { email } = req.body;
  const result = await AuthService.resendOtp(email);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: result.message,
    data: {
      email: result.email,
    },
  });
});

// Forgot password
const forgotPassword = catchAsync(async (req, res) => {
  const result = await AuthService.forgotPassword(req.body.email);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: result.message,
    data: {
      email: result.email,
    },
  });
});

// Change password
const changePassword = catchAsync(async (req, res) => {
  const userId = req.user?.userId;
  if (!userId) {
    throw new AppError(StatusCodes.UNAUTHORIZED, 'User not authenticated');
  }

  const { oldPassword, newPassword } = req.body;
  const result = await AuthService.changePassword(
    userId,
    oldPassword,
    newPassword,
  );

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Password changed successfully.',
    data: result,
  });
});

// Reset password
const resetPassword = catchAsync(async (req, res) => {
  const { email, newPassword } = req.body;
  const result = await AuthService.resetPassword(email, newPassword);

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: result.message,
    data: {
      email: result.email,
    },
  });
});

// Logout
const logout = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'Refresh token is required.');
  }

  await AuthService.logout(refreshToken);

  // Clear cookies
  res.clearCookie('accessToken');
  res.clearCookie('refreshToken');

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'User logged out successfully.',
    data: null,
  });
});

// Refresh token
const refreshToken = catchAsync(async (req, res) => {
  const { refreshToken } = req.body;
  if (!refreshToken) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'Refresh token is required.');
  }

  const tokens = await AuthService.refreshAuth(refreshToken);

  res.clearCookie('accessToken', { path: '/' });
  res.clearCookie('refreshToken', { path: '/' });

  sendResponse(res, {
    statusCode: StatusCodes.OK,
    success: true,
    message: 'Refresh token retrieved successfully.',
    data: tokens,
  });
});

export const AuthController = {
  register,
  login,
  verifyOtp,
  resendOtp,
  logout,
  changePassword,
  refreshToken,
  forgotPassword,
  resetPassword,
};
