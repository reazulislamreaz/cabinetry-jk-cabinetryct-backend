import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface ICabinetryCategory {
  _id: mongoose.Types.ObjectId;
  name: string;
  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICabinetryCategoryModel extends Model<ICabinetryCategory> {
  paginate(
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<ICabinetryCategory>>;
}
