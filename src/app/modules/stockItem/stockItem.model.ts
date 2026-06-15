import mongoose, { Schema } from 'mongoose';
import { IStockItem, IStockItemModel } from './stockItem.interface';
import paginate from '../../common/plugins/paginate';

// Mongoose Schema
const StockItemSchema = new Schema<IStockItem>(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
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
  {
    timestamps: true,
  },
);

//add index
StockItemSchema.index({ isDeleted: 1, createdAt: -1 });

//add paginate
StockItemSchema.plugin(paginate);

export const StockItemModel = mongoose.model<IStockItem, IStockItemModel>(
  'StockItem',
  StockItemSchema,
);
