/* eslint-disable no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface ICabinetry {
  _id: mongoose.Types.ObjectId;
  cabinetryCategoryId: mongoose.Types.ObjectId;
  code: string;
  color: string;
  slug: string;
  description: string;
  images?: string[];
  mainImage?: string;
  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICabinetryModel extends Model<ICabinetry> {
  paginate(
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<ICabinetry>>;
}

export interface ICabinetryRequest {
  code: string;
  color: string;
  description: string;
  cabinetryCategoryId: string;
}

export interface ICabinetryUpdateRequest {
  code?: string;
  color?: string;
  description?: string;
  cabinetryCategoryId?: string;
  deleteImages?: string[];
}
