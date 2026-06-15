import mongoose, { Schema } from 'mongoose';
import {
  ICabinetryCategory,
  ICabinetryCategoryModel,
} from './cabinetryCategory.interface';
import paginate from '../../common/plugins/paginate';

const categorySchema = new mongoose.Schema<ICabinetryCategory>(
  {
    name: {
      type: String,
      required: [true, 'name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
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
  {
    timestamps: true,
  },
);

// Compound indexes for better query performance
categorySchema.index({ isDeleted: 1 });
categorySchema.index({ name: 1, isDeleted: 1 }, { unique: true });

//add paginate
categorySchema.plugin(paginate);

export const CabinetryCategoryModel = mongoose.model<
  ICabinetryCategory,
  ICabinetryCategoryModel
>('CabinetryCategory', categorySchema);
