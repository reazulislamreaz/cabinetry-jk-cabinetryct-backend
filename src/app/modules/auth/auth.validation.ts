import { z } from 'zod';
import { UserRole } from '../user/user.interface';

const register = z.object({
  body: z.object({
    fullName: z.string({
      required_error: 'Full name is required',
      invalid_type_error: 'Full name must be a string',
    }),
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
    password: z
      .string({
        required_error: 'Password is required',
        invalid_type_error: 'Password must be a string',
      })
      .min(8, 'Password must be at least 8 characters long'),
    role: z.enum(
      [
        UserRole.Admin,
        UserRole.Super_Admin,
        UserRole.Supporting_Admin,
        UserRole.User,
      ],
      {
        required_error: 'Role is required',
        invalid_type_error: 'Role must be a string',
      },
    ),
  }),
});

const login = z.object({
  body: z.object({
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
    password: z
      .string({
        required_error: 'Password is required',
        invalid_type_error: 'Password must be a string',
      })
      .min(1, 'Password is required'),
  }),
});

const verifyOTP = z.object({
  body: z.object({
    otp: z
      .string({
        required_error: 'OTP is required',
        invalid_type_error: 'OTP must be a string',
      })
      .length(6, 'OTP must be 6 digits'),
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
  }),
});

const forgotPassword = z.object({
  body: z.object({
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
  }),
});

const resendOtp = z.object({
  body: z.object({
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
  }),
});

const changePassword = z.object({
  body: z.object({
    newPassword: z
      .string({
        required_error: 'New password is required',
        invalid_type_error: 'New password must be a string',
      })
      .min(8, {
        message: 'New password must be at least 8 characters',
      }),
    oldPassword: z
      .string({
        required_error: 'Old password is required',
        invalid_type_error: 'Old password must be a string',
      })
      .min(8, {
        message: 'Old password must be at least 8 characters',
      }),
  }),
});
const resetPassword = z.object({
  body: z.object({
    newPassword: z
      .string({
        required_error: 'New password is required',
        invalid_type_error: 'New password must be a string',
      })
      .min(8, {
        message: 'New password must be at least 8 characters',
      }),
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email format')
      .toLowerCase(),
  }),
});

const refreshToken = z.object({
  body: z.object({
    refreshToken: z.string({
      required_error: 'Refresh Token is required',
      invalid_type_error: 'Refresh Token must be string',
    }),
  }),
});

const logout = z.object({
  body: z.object({
    refreshToken: z.string({
      required_error: 'Refresh Token is required',
      invalid_type_error: 'Refresh Token must be string',
    }),
  }),
});


const updateVerificationStatus = z.object({
  body: z.object({
    userId: z
      .string({
        required_error: 'User ID is required',
        invalid_type_error: 'User ID must be a string',
      })
      .min(1, 'User ID cannot be empty'),
    verificationStatus: z.enum(
      ['verified', 'unverified', 'pending', 'rejected'],
      {
        required_error: 'Verification status is required',
        invalid_type_error: 'Verification status must be a valid value',
      },
    ),
  }),
});

export const authValidations = {
  register,
  login,
  verifyOTP,
  forgotPassword,
  resendOtp,
  resetPassword,
  refreshToken,
  logout,
  changePassword,
  updateVerificationStatus,
};
