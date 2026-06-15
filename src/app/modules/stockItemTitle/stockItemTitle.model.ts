import mongoose, { Schema } from 'mongoose';
import {
  IStockItemTitle,
  IStockItemTitleModel,
} from './stockItemTitle.interface';
import paginate from '../../common/plugins/paginate';

// Mongoose Schema
const StockItemTitleSchema = new Schema<IStockItemTitle>(
  {
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    stockItemId: {
      type: Schema.Types.ObjectId,
      ref: 'StockItem',
      required: [true, 'stockItemId is required'],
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

// Add indexes for better query performance
StockItemTitleSchema.index({ isDeleted: 1 });
StockItemTitleSchema.index({ createdAt: -1 });

// Add pagination plugin
StockItemTitleSchema.plugin(paginate);

export const StockItemTitleModel = mongoose.model<
  IStockItemTitle,
  IStockItemTitleModel
>('StockItemTitle', StockItemTitleSchema);
