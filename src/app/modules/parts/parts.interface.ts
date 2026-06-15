/* eslint-disable no-unused-vars */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';

export interface IParts {
  _id: mongoose.Types.ObjectId;
  title: string;
  slug: string;
  code: string;
  description: string;
  images: string[];
  mainImage?: string;
  stockItemId: mongoose.Types.ObjectId;
  stockItemTitleId: mongoose.Types.ObjectId;
  price: {
    wholesale: number;
    wholesaleWithTenPercent: number;
    contractor: number;
  };
  assemblyPrice: number;

  createdBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface IPartsModel extends Model<IParts> {
  paginate(
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    query: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<IParts>>;
}
