/* eslint-disable no-unused-vars */
import { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export enum UserRole {
  Super_Admin = 'super_admin',
  Supporting_Admin = 'supporting_admin',
  User = 'user',
  Admin = 'admin',
}
export enum UserStatus {
  Verified = 'verified',
  Unverified = 'unverified',
  Blocked = 'blocked',
  Delete = 'deleted',
  Banned = 'banned',
}

export enum BusinessType {
  CONSTRACTOR = 'contractor',
  DEALER = 'dealer',
  SALESREPRESENTATIVE = 'salesRepresentative',
  SHOWROOM = 'showroom',
  BUILDERDEVELOPER = 'builderDeveloper',
  DISTRIBUTOR = 'distributor',
  RETAILER = 'retailer',
  ONLINERETAILER = 'onlineRetailer',
  OTHER = 'other',
}

export interface IUser {
  _id: string;
  firstName?: string;
  lastName?: string;
  profileImage?: string;
  email: string;
  password: string;
  companyName?: string;
  companyWebsite?: string;
  phoneNumber?: string;
  address?: string;
  addressLine2?: string;
  country?: string;
  state?: string;
  city?: string;
  zipCode?: string;
  businessDocument?: string;
  salesTaxExemption?: string;
  businessType?: BusinessType;
  perMonthSpend?: number;
  closestLocation?: string;
  howHearAboutUs?: string;
  role: UserRole;
  status: UserStatus;
  isResetPassword: boolean;
  lastPasswordChange?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface IUserModel extends Model<IUser> {
  paginate(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<IUser>>;
}

export interface ICreateUserData {
  firstName: string;
  lastName: string;
  companyName: string;
  companyWebsite: string;
  email: string;
  password: string;
  phoneNumber: string;
  address: string;
  addressLine2?: string;
  state: string;
  country: string;
  city: string;
  zipCode: string;
  businessDocument?: string;
  salesTaxExemption?: string;
  businessType?: BusinessType;
  perMonthSpend?: number;
  closestLocation?: string;
  howHearAboutUs?: string;
}
export interface ICreateAdminOrSupportingAdminData {
  email: string;
  password: string;
  role: string;
  invitationMessage?: string;
}
