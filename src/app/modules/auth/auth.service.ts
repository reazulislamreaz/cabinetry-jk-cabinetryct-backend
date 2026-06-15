import { StatusCodes } from 'http-status-codes';
import bcrypt from 'bcrypt';
import { IRegisterData, IVerifyOtpData } from './auth.interface';
import UserModel from '../user/user.model';
import AppError from '../../errors/AppError';
import User from '../user/user.model';
import { config } from '../../config';
import { TokenService } from '../token/token.services';
import { OtpService } from '../otp/otp.services';
import { OtpType } from '../otp/otp.interface';
import validateUserStatus from '../../helper/validateUserStatus';
import { UserStatus } from '../user/user.interface';
import { Token } from '../token/token.model';
import { TokenType } from '../token/token.interface';

// Register new user
const register = async (userData: IRegisterData) => {
  try {
    const newUser = await UserModel.create(userData);
    const tokens = await TokenService.accessAndRefreshToken(newUser);
    const formattedUser = {
      id: newUser._id,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      status: newUser.status,
      email: newUser.email,
      role: newUser.role,
    };
    return {
      user: formattedUser,
      tokens: tokens,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

const verifyOtp = async (payload: IVerifyOtpData) => {
  try {
    const user = await User.findOne({ email: payload.email });
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }
    validateUserStatus(user);

    // send OTP
    await OtpService.verifyOTP(
      user.email,
      payload.otp,
      user.isResetPassword ? OtpType.RESET_PASSWORD : OtpType.VERIFY,
    );

    // Update user status based on OTP type
    if (!user.isResetPassword) {
      // Email verification
      user.status = UserStatus.Unverified;
    }
    await user.save();

    return {
      message: user.isResetPassword
        ? 'OTP verified. You can now reset your password.'
        : 'Email verified successfully. Your account is now active.',
      email: user.email,
      verified: true,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};
const forgotPassword = async (email: string) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }
    validateUserStatus(user);
    // Create OTP first (critical operation - must await)
    await OtpService.createResetPasswordOtp(user.email);
    user.isResetPassword = true;
    await user.save();

    return {
      message: 'Password reset OTP sent to your email.',
      email: user.email,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

const resendOtp = async (email: string) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }

    validateUserStatus(user);

    let message: string;

    if (user.isResetPassword) {
      // Check if user is already verified
      try {
        await OtpService.createResetPasswordOtp(user.email);
        message = 'Password reset OTP has been resent to your email.';
      } catch (error) {
        throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to resend OTP.');
      }
    } else {
      try {
        // Send verification email
        await OtpService.createVerificationEmailOtp(user.email);
        message = 'Verification OTP has been resent to your email.';
      } catch (error) {
        throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to resend OTP.');
      }
    }

    return {
      message,
      email: user.email,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

const resetPassword = async (email: string, password: string) => {
  try {
    const user = await User.findOne({ email });
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }
    validateUserStatus(user);
    // Verify that password reset was requested
    if (!user.isResetPassword) {
      throw new AppError(
        StatusCodes.BAD_REQUEST,
        'Password reset was not requested. Please request password reset first.',
      );
    }
    user.password = password;
    user.isResetPassword = false;
    await user.save();

    return {
      message: 'Password reset successfully.',
      email: user.email,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

const changePassword = async (
  userId: string,
  oldPassword: string,
  newPassword: string,
) => {
  try {
    const user = await User.findById(userId).select('+password');
    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }
    validateUserStatus(user);
    // Verify current password
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);
    if (!isPasswordValid) {
      throw new AppError(
        StatusCodes.UNAUTHORIZED,
        'Current password is incorrect.',
      );
    }
    // Check if new password is same as current
    const isSamePassword = await bcrypt.compare(newPassword, user.password);
    if (isSamePassword) {
      throw new AppError(
        StatusCodes.BAD_REQUEST,
        'New password must be different from current password.',
      );
    }
    user.password = newPassword;
    await user.save();
    return {
      message: 'Password changed successfully.',
      userId: user._id,
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

const logout = async (refreshToken: string) => {
  try {
    const token = await Token.findOneAndDelete({
      token: refreshToken,
      type: TokenType.REFRESH,
    });

    if (!token) {
      throw new AppError(StatusCodes.BAD_REQUEST, 'Invalid refresh token.');
    }

    return {
      message: 'Logged out successfully.',
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

// Refresh authentication
const refreshAuth = async (refreshToken: string) => {
  try {
    const payload = await TokenService.verifyToken(
      refreshToken,
      config.jwt.refreshSecret,
      TokenType.REFRESH,
    );

    const user = await User.findOne({
      _id: payload?.userId,
    });

    if (!user) {
      throw new AppError(StatusCodes.NOT_FOUND, 'User not found.');
    }
    validateUserStatus(user);
    await user.save();
    // Delete old refresh token
    await Token.deleteOne({ token: refreshToken, type: TokenType.REFRESH });

    // Generate new tokens
    const tokens = await TokenService.accessAndRefreshToken(user);

    return {
      tokens,
      user: {
        _id: user._id,
        email: user.email,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        status: user.status,
      },
    };
  } catch (error) {
    const err = error as Error;
    throw new AppError(StatusCodes.BAD_REQUEST, err?.message);
  }
};

export const AuthService = {
  register,
  verifyOtp,
  resetPassword,
  forgotPassword,
  resendOtp,
  logout,
  changePassword,
  refreshAuth,
};
