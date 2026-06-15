/* eslint-disable no-unused-vars */
import { z } from 'zod';

export enum BusinessType {
  CONTRACTOR = 'contractor',
  DEALER = 'dealer',
  SALESREPRESENTATIVE = 'salesRepresentative',
  SHOWROOM = 'showroom',
  BUILDERDEVELOPER = 'builderDeveloper',
  DISTRIBUTOR = 'distributor',
  RETAILER = 'retailer',
  ONLINERETAILER = 'onlineRetailer',
  OTHER = 'other',
}

export const CreateUserSchema = z.object({
  body: z.object({
    firstName: z
      .string({
        required_error: 'First name is required',
        invalid_type_error: 'First name must be a string',
      })
      .min(1, 'First name cannot be empty')
      .trim(),

    lastName: z
      .string({
        required_error: 'Last name is required',
        invalid_type_error: 'Last name must be a string',
      })
      .min(1, 'Last name cannot be empty')
      .trim(),

    companyName: z
      .string({
        invalid_type_error: 'Company name must be a string',
      })
      .trim()
      .optional(),

    companyWebsite: z
      .string({
        invalid_type_error: 'Website must be a string',
      })
      .url({ message: 'Please enter a valid URL (e.g., https://example.com)' })
      .optional()
      .or(z.literal('')),

    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email({ message: 'Please enter a valid email address' })
      .toLowerCase()
      .trim(),

    password: z
      .string({
        required_error: 'Password is required',
        invalid_type_error: 'Password must be a string',
      })
      .min(6, { message: 'Password must be at least 6 characters long' }),

    phoneNumber: z
      .string({
        required_error: 'Phone number is required',
        invalid_type_error: 'Phone number must be a string',
      })
      .min(1, 'Phone number cannot be empty')
      .trim(),

    address: z
      .string({
        invalid_type_error: 'Address must be a string',
      })
      .trim()
      .optional(),

    addressLine2: z
      .string({
        invalid_type_error: 'Address line 2 must be a string',
      })
      .optional(),

    city: z
      .string({
        invalid_type_error: 'City must be a string',
      })
      .trim()
      .optional(),

    state: z
      .string({
        invalid_type_error: 'State must be a string',
      })
      .trim()
      .optional(),

    country: z
      .string({
        invalid_type_error: 'Country must be a string',
      })
      .trim()
      .optional(),

    zipCode: z
      .string({
        invalid_type_error: 'Zip code must be a string',
      })
      .trim()
      .optional(),

    businessType: z.nativeEnum(BusinessType, {
      required_error: 'Please select your business type',
      invalid_type_error: 'Invalid business type selected',
    }).optional(),
    perMonthSpend: z
      .string({
        invalid_type_error: 'Monthly spend must be a string',
      })
      .optional(),
    closestLocation: z
      .string({
        invalid_type_error: 'Closest location must be a string',
      })
      .optional(),
    howHearAboutUs: z
      .string({
        invalid_type_error: 'This field must be a string',
      })
      .optional(),
  }),
});

const AdminCreateAdminSchema = z.object({
  body: z.object({
    email: z
      .string({
        required_error: 'Email is required',
        invalid_type_error: 'Email must be a string',
      })
      .email('Invalid email address'),
    password: z
      .string({
        required_error: 'Password is required',
        invalid_type_error: 'Password must be a string',
      })
      .min(6, 'Password must be at least 6 characters long'),
    role: z
      .enum(['admin', 'user', 'super_admin', 'supporting_admin'])
      .default('user'),
    message: z.string().optional(),
  }),
});

const LoginValidationSchema = z.object({
  body: z.object({
    email: z
      .string({ required_error: 'Email is required.' })
      .email('Invalid email address'),
    password: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
  }),
});

const UpdateUserSchema = z.object({
  body: z.object({
    companyName: z.string().optional(),
    firstName: z.string().optional(),
    lastName: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    addressLine2: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    country: z.string().optional(),
    zipCode: z.string().optional(),
    businessLicense: z.string().optional(),
    driveingLicense: z.string().optional(),
    showroom: z.string().optional(),
    builder: z.string().optional(),
    designer: z.string().optional(),
    contractor: z.string().optional(),
    dealer: z.string().optional(),
    salesRepresentativeName: z.string().optional(),
    selectYourAgency: z.string().optional(),
    password: z
      .string()
      .trim()
      .optional(),
    confirmPassword: z
      .string()
      .min(6, 'Confirm password must be at least 6 characters long'),
    termsAndCondition: z.string().optional(),
    role: z.enum(['admin', 'user', 'super_admin', 'sub-admin']).optional(),
    isSuspend: z.string().optional(),
    message: z.string().optional(),
    createdAt: z.date().optional(),
    updatedAt: z.date().optional(),
  }),
});

const ForgetPasswordValidationSchema = z.object({
  body: z.object({
    newPassword: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
    confirmNewPassword: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
  }),
});
const ResetPasswordValidationSchema = z.object({
  body: z.object({
    oldPassword: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
    newPassword: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
    confirmNewPassword: z
      .string({ required_error: 'Password is required.' })
      .min(6, 'Password must be at least 6 characters long'),
  }),
});
export const userValidation = {
  CreateUserSchema,
  LoginValidationSchema,
  UpdateUserSchema,
  ForgetPasswordValidationSchema,
  ResetPasswordValidationSchema,
  AdminCreateAdminSchema,
};
