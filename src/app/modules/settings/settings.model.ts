import mongoose, { Schema } from 'mongoose';
import { ISettings, ISettingsModel, SettingsType } from './settings.interface';

// Settings Schema
const SettingsSchema = new Schema<ISettings>(
  {
    type: {
      type: String,
      enum: Object.values(SettingsType),
      required: [true, 'Settings type is required'],
    },
    content: {
      type: String,
      required: [true, 'Content is required'],
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  },
);

// Add indexes for better query performance
// type field is already indexed via unique: true

export const SettingsModel = mongoose.model<ISettings, ISettingsModel>(
  'Settings',
  SettingsSchema,
);
