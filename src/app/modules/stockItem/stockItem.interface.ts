/* eslint-disable no-unused-vars */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface IStockItem {
  _id: mongoose.Types.ObjectId;
  name: string;
  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStockItemModel extends Model<IStockItem> {
  paginate(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<IStockItem>>;
}
