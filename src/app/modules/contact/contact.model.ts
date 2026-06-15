import { Schema, model } from 'mongoose';
import { IContactMessage } from './contact.interface';

const ContactMessageSchema: Schema = new Schema<IContactMessage>(
  {
    fullName: {
      type: String,
      required: [true, 'Full name is required'],
      trim: true,
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      trim: true,
      lowercase: true,
    },
    phoneNumber: {
      type: String,
      required: [true, 'Phone number is required'],
      trim: true,
    },
    customerType: {
      type: String,
      required: [true, 'Customer type is required'],
      trim: true,
    },
    howHearAboutUs: {
      type: String,
      required: [true, 'How did you hear about us is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Message is required'],
      trim: true,
    },
    nearestLocation: {
      type: String,
      required: [true, 'Nearest location is required'],
      trim: true,
    },
  },
  {
    timestamps: true, // Adds createdAt and updatedAt
  },
);

export const ContactMessageModel = model<IContactMessage>(
  'ContactMessage',
  ContactMessageSchema,
);
