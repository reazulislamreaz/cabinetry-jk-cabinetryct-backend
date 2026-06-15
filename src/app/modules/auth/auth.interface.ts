import { UserRole } from '../user/user.interface';

export interface IRegisterData {
  fullName: string;
  email: string;
  password: string;
  role: UserRole;
  profileImage?: string;
  speciality?: string; // For professionals
}

export interface ILoginData {
  email: string;
  password: string;
}

export interface IVerifyOtpData {
  email: string;
  otp: string;
}

export interface IForgotPasswordData {
  email: string;
}

export interface IResendOtpData {
  email: string;
}

export interface IResetPasswordData {
  newPassword: string;
}
