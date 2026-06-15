/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import AppError from '../../errors/AppError';
import { IStockItem } from './stockItem.interface';
import { StockItemModel } from './stockItem.model';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import { Types } from 'mongoose';

const createStockItemIntoDB = async (
  userId: string,
  payload: Partial<IStockItem>,
) => {
  try {
    // Prepare stock item data
    const stockItemData: Partial<IStockItem> = {
      ...payload,
      createdBy: new Types.ObjectId(userId),
    };

    const result = await StockItemModel.create(stockItemData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to create stock item',
    );
  }
};

/**
 * Get all stock items with pagination and filtering
 */
const getAllStockItemsFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IStockItem>> => {
  try {
    const { searchTerm, ...otherFilters } = filters;

    // Build query
    const query: Record<string, any> = {
      isDeleted: false,
      ...otherFilters,
    };

    // Add search functionality
    if (searchTerm) {
      query.$or = [{ title: { $regex: searchTerm, $options: 'i' } }];
    }

    // Set default sorting
    options.sortBy = options.sortBy || 'createdAt';

    // Populate options
    options.populate = [
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'deletedBy', select: 'firstName lastName email' },
    ];

    const result = await StockItemModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve stock items',
    );
  }
};

/**
 * Get single stock item by ID
 */
const getSingleStockItemFromDB = async (
  stockItemId: string,
) => {
  try {
    const result = await StockItemModel.findOne({
      _id: stockItemId,
      isDeleted: false,
    })
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve stock item',
    );
  }
};

/**
 * Update stock item
 */
const updateStockItemInDB = async (
  stockItemId: string,
  payload: Partial<IStockItem>,
) => {
  try {
    // Check if stock item exists
    const stockItem = await StockItemModel.findOne({
      _id: stockItemId,
      isDeleted: false,
    });

    if (!stockItem) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item not found');
    }

    // Update stock item
    const result = await StockItemModel.findByIdAndUpdate(
      stockItemId,
      payload,
      {
        new: true,
        runValidators: true,
      },
    )
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to update stock item',
    );
  }
};

/**
 * Soft delete stock item
 */
const deleteStockItemFromDB = async (userId: string, stockItemId: string) => {
  try {
    // Check if stock item exists
    const stockItem = await StockItemModel.findOne({
      _id: stockItemId,
      isDeleted: false,
    });

    if (!stockItem) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item not found');
    }

    // Soft delete
    const result = await StockItemModel.findByIdAndUpdate(
      stockItemId,
      {
        isDeleted: true,
        deletedBy: userId ,
      },
      {
        new: true,
      },
    );

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to delete stock item',
    );
  }
};

export const StockItemService = {
  createStockItemIntoDB,
  getAllStockItemsFromDB,
  getSingleStockItemFromDB,
  updateStockItemInDB,
  deleteStockItemFromDB,
};
