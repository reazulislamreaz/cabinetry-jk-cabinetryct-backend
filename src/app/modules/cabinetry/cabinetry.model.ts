import mongoose, { Schema } from 'mongoose';
import { ICabinetry, ICabinetryModel } from './cabinetry.interface';
import paginate from '../../common/plugins/paginate';

const CabinetrySchema = new Schema<ICabinetry>(
  {
    code: {
      type: String,
      required: [true, 'Code is required'],
      trim: true,
    },
    color: {
      type: String,
      required: [true, 'Color is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: false,
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    cabinetryCategoryId: {
      type: Schema.Types.ObjectId,
      ref: 'CabinetryCategory',
      required: [true, 'CabinetryCategoryId is required'],
    },
    images: {
      type: [String],
    },
    mainImage: {
      type: String,
      trim: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    deletedBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true },
);

// Middleware to generate slug before saving
CabinetrySchema.pre('save', function (next) {
  if (this.isModified('code') || this.isModified('color')) {
    const code = this.code ? this.code.trim().toLowerCase().replace(/\s+/g, '-') : '';
    const color = this.color ? this.color.trim().toLowerCase().replace(/\s+/g, '-') : '';
    // Only set slug if both code and color are provided
    if (code && color) {
      this.slug = `${code}-${color}`;
    } else if (code) {
      this.slug = code;
    } else if (color) {
      this.slug = color;
    }
  }
  next();
});

// Compound indexes for better query performance
CabinetrySchema.index({ cabinetryCategoryId: 1, isDeleted: 1 });

// add paginate
CabinetrySchema.plugin(paginate);

export const CabinetryModel = mongoose.model<ICabinetry, ICabinetryModel>(
  'Cabinetry',
  CabinetrySchema,
);
