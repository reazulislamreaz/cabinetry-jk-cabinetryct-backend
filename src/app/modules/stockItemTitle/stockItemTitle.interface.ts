/* eslint-disable no-unused-vars */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface IStockItemTitle {
  _id: mongoose.Types.ObjectId;
  title: string;
  stockItemId: mongoose.Types.ObjectId;
  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IStockItemTitleModel extends Model<IStockItemTitle> {
  paginate(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    query: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<IStockItemTitle>>;
}
