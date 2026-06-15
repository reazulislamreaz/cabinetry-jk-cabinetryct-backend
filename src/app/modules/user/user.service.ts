/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import AppError from '../../errors/AppError';
import { emailService } from '../emailService/emailService';
import { config } from '../../config';
import {
  ICreateAdminOrSupportingAdminData,
  IUser,
  UserRole,
  UserStatus,
} from './user.interface';
import UserModel from './user.model';

// admin or supporting admin api
const createAdminOrSupportingAdmin = async (
  payload: ICreateAdminOrSupportingAdminData,
) => {
  try {
    const existingUser = await UserModel.findOne({
      email: payload?.email,
      status: { $ne: UserStatus.Delete },
    });
    if (existingUser) {
      throw new AppError(
        httpStatus.CONFLICT,
        'Admin/Supporting Admin  already exists',
      );
    }

    const newUser = await UserModel.create(payload);

    // Send welcome email with credentials
    await emailService.sendAdminCreationEmail(
      payload?.email as string,
      payload?.role as string,
      payload?.password as string,
      payload?.invitationMessage,
    );

    return newUser;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const getAllAdminOrSupportingAdmins = async (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IUser>> => {
  try {
    const { role, status, searchTerm } = filters;

    const query: Record<string, any> = {
      role: { $in: ['admin', 'supporting_admin'] },
      status: { $ne: UserStatus.Delete },
    };

    if (role) {
      query.role = role;
    }
    if (searchTerm) {
      query.$or = [
        { firstName: { $regex: searchTerm, $options: 'i' } },
        { lastName: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    if (status) {
      query.status = status;
    }
    options.sortBy = options.sortBy || 'createdAt';

    const result = await UserModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const getSingleAdminOrSupportingAdminFromDB = async (userId: string) => {
  try {
    const user = await UserModel.findOne({
      _id: userId,
      role: { $in: ['admin', 'supporting_admin'] },
      status: { $ne: UserStatus.Delete },
    });
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found');
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const deleteAdminOrSupportingAdminFromDB = async (userId: string) => {
  try {
    const user = await UserModel.findOneAndUpdate(
      { _id: userId, role: { $in: ['admin', 'supporting_admin'] } },
      { status: UserStatus.Delete },
      { new: true },
    );
    if (!user) {
      throw new AppError(
        httpStatus.NOT_FOUND,
        'Admin/Supporting Admin not found',
      );
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};
const getAllUsersFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IUser>> => {
  try {
    const { status, searchTerm } = filters;
    const query: Record<string, any> = {
      status: { $ne: UserStatus.Delete },
      role: UserRole.User,
    };
    if (searchTerm) {
      query.$or = [
        { firstName: { $regex: searchTerm, $options: 'i' } },
        { email: { $regex: searchTerm, $options: 'i' } },
      ];
    }
    if (status) {
      query.status = status;
    }

    options.sortBy = options.sortBy || '-createdAt';

    const users = await UserModel.paginate(query, options);
    return users;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};
const getSingleUserFromDB = async (userId: string) => {
  try {
    const user = await UserModel.findOne({
      _id: userId,
      role: UserRole.User,
      status: { $ne: UserStatus.Delete },
    });
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found');
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};
const verifyUserFromDB = async (userId: string, payload: Partial<IUser>) => {
  const verifyData = {
    ...payload,
    status: UserStatus.Verified,
  };
  try {
    const result = await UserModel.findOneAndUpdate(
      { _id: userId, status: UserStatus.Unverified },
      verifyData,
      { new: true },
    );

    if (result && result.email) {
      // Send verification confirmation email to the user
      await emailService.sendWelcomeEmail(
        result.email,
        `${result.firstName} ${result.lastName}`,
      );
    }

    return result;
  } catch (error) {
    throw new AppError(httpStatus.NOT_FOUND, 'Something went wrong');
  }
};

const rejectUserFromDB = async (userId: string) => {
  try {
    // Get user info before deletion for email
    const user = await UserModel.findOne({
      _id: userId,
    });

    const result = await UserModel.findOneAndDelete({
      _id: userId,
    });

    // Send rejection email if user existed
    if (user && user.email) {
      await emailService.sendRejectAccountEmail(
        user.email,
        `${user.firstName} ${user.lastName}`,
      );
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const updateUserStatusFromDB = async (userId: string, status: UserStatus) => {
  try {
    const user = await UserModel.findOne({
      _id: userId,
      status: { $ne: UserStatus.Delete },
    });
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found');
    }
    user.status = status;
    await user.save();
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

// user api

const createUser = async (payload: Partial<IUser>) => {
  try {
    const newUserData: Partial<IUser> = {
      ...payload,
      status: UserStatus.Unverified,
    };
    const user = await UserModel.create(newUserData);

    // Send verification confirmation email to the user
    await emailService.sendRegisterAccountRequest(
      user.email,
      `${user.firstName} ${user.lastName}`,
    );
    // Send admin notification email about new user registration
    await emailService.sendAdminUserRegistrationNotification(
      config.smtp.emailFrom,
      {
        firstName: user.firstName as string,
        lastName: user.lastName as  string,
        email: user.email,
        phone: user.phoneNumber,
      }
    );

    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};
const getMyProfile = async (userId: string) => {
  try {
    const user = await UserModel.findById(userId);
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found!');
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const updateMyProfile = async (userId: string, payload: Partial<IUser>) => {
  try {
    const user = await UserModel.findOneAndUpdate({ _id: userId }, payload, {
      new: true,
    });
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found!');
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};

const deleteMyProfile = async (userId: string) => {
  try {
    const user = await UserModel.findOneAndUpdate(
      { _id: userId },
      { status: UserStatus.Delete },
      { new: true },
    );
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found!');
    }
    return user;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.NOT_FOUND,
      err?.message || 'Something went wrong',
    );
  }
};
export const userService = {
  createAdminOrSupportingAdmin,
  getAllAdminOrSupportingAdmins,
  deleteAdminOrSupportingAdminFromDB,
  getSingleAdminOrSupportingAdminFromDB,
  rejectUserFromDB,
  getAllUsersFromDB,
  getSingleUserFromDB,
  verifyUserFromDB,
  updateUserStatusFromDB,
  createUser,
  getMyProfile,
  updateMyProfile,
  deleteMyProfile,
};
