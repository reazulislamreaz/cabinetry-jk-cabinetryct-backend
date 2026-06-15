import { Types } from 'mongoose';

export type TToken = {
  user: Types.ObjectId;
  token: string;
  type: string;
  expiresAt: Date;
};

export const TokenType = {
  ACCESS: 'access',
  REFRESH: 'refresh',
  RESET_PASSWORD: 'resetPassword',
  VERIFY_EMAIL: 'verifyEmail',
} as const;
