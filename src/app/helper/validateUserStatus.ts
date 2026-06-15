import { StatusCodes } from 'http-status-codes';
import { IUser, UserStatus } from '../modules/user/user.interface';
import AppError from '../errors/AppError';

const validateUserStatus = (user: IUser) => {
  if (user?.status === UserStatus.Blocked) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'User account is blocked.');
  } else if (user?.status === UserStatus.Unverified) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      'User account is unverified. Please wait for admin approval.',
    );
  } else if (user?.status === UserStatus.Delete) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'User account is deleted.');
  } else if (user?.status === UserStatus.Banned) {
    throw new AppError(StatusCodes.BAD_REQUEST, 'User account is banned.');
  }
};
export default validateUserStatus;
