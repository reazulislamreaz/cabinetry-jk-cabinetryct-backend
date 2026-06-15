import mongoose, { Model } from 'mongoose';

// Settings type enum
export enum SettingsType {
  ABOUT_US = 'aboutUs',
  PRIVACY_POLICY = 'privacyPolicy',
  TERMS_CONDITIONS = 'termsConditions',
}

// Settings interface
export interface ISettings {
  _id: mongoose.Types.ObjectId;
  type: SettingsType; // aboutUs, privacyPolicy, termsConditions
  content: string; // HTML or text content
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

export interface ISettingsModel extends Model<ISettings> {}
