import { NextFunction, Request, Response } from 'express';
import { StatusCodes } from 'http-status-codes';
import { Secret } from 'jsonwebtoken';
import { TokenService } from '../modules/token/token.services';
import { config } from '../config';
import { TokenType } from '../modules/token/token.interface';
import { IUser } from '../modules/user/user.interface';
import catchAsync from '../utils/catchAsync';
import AppError from '../errors/AppError';
import User from '../modules/user/user.model';
import validateUserStatus from '../helper/validateUserStatus';
import { roleRights } from './roles';

const auth = (...roles: string[]) =>
  catchAsync(async (req: Request, res: Response, next: NextFunction) => {
    const tokenWithBearer = req.headers.authorization;
    if (!tokenWithBearer || !tokenWithBearer.startsWith('Bearer')) {
      throw new AppError(StatusCodes.UNAUTHORIZED, 'Unauthorized to access');
    }

    const token = tokenWithBearer.split(' ')[1];
    const verifyUser = await TokenService.verifyToken(
      token,
      config.jwt.accessSecret as Secret,
      TokenType.ACCESS,
    );
    if (verifyUser) {
      req.user = verifyUser;
    } else {
      throw new AppError(StatusCodes.UNAUTHORIZED, 'Invalid token.');
    }
    // Check if user exists
    const user = await User.findById(verifyUser.userId);
    if (!user) {
      throw new AppError(StatusCodes.UNAUTHORIZED, 'User not found.');
    }
    // Check if user exists
    validateUserStatus(user as IUser);
    if (roles.length) {
      const userRole = roleRights.get(verifyUser?.role);
      const hasRole = userRole?.some((role) => roles.includes(role));
      if (!hasRole) {
        throw new AppError(
          StatusCodes.FORBIDDEN,
          "You don't have permission to access this API.",
        );
      }
    }
    next();
  });

export default auth;
