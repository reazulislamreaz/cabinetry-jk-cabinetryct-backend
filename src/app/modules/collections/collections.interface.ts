/* eslint-disable no-unused-vars */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface ICollection {
  _id: mongoose.Types.ObjectId;
  code: string;
  color: string;
  slug: string;
  description: string;
  images: string[];
  mainImage?: string;
  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface ICollectionModel extends Model<ICollection> {
  paginate(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<ICollection>>;
}

export interface ICollectionRequest {
  code: string;
  color: string;
  description: string;
}

export interface ICollectionUpdateRequest {
  code?: string;
  color?: string;
  description?: string;
  deleteImages?: string[];
}
