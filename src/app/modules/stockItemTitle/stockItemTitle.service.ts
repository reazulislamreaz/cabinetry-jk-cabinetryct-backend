import httpStatus from 'http-status';
import AppError from '../../errors/AppError';
import { IStockItemTitle } from './stockItemTitle.interface';
import { StockItemTitleModel } from './stockItemTitle.model';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import { Types } from 'mongoose';

const createStockItemTitleIntoDB = async (
  userId: string,
  payload: Partial<IStockItemTitle>,
) => {
  try {
    // Prepare title data
    const titleData: Partial<IStockItemTitle> = {
      ...payload,
      createdBy: new Types.ObjectId(userId),
    };

    const result = await StockItemTitleModel.create(titleData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to create stock item title',
    );
  }
};

/**
 * Get all stock item titles with pagination and filtering
 */
const getAllStockItemTitlesFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IStockItemTitle>> => {
  try {
    const { searchTerm, stockItemId } = filters;

    // Build query
    const query: Record<string, any> = {
      isDeleted: false,
      stockItemId,
    };

    // Add search functionality
    if (searchTerm) {
      query.$or = [{ title: { $regex: searchTerm, $options: 'i' } }];
    }

    // Set default sorting
    options.sortBy = options.sortBy || '-createdAt';

    // Populate options
    options.populate = [
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'deletedBy', select: 'firstName lastName email' },
    ];

    console.log('Query', query);
    const result = await StockItemTitleModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve stock item titles',
    );
  }
};

/**
 * Get single stock item title by ID
 */
const getSingleStockItemTitleFromDB = async (titleId: string) => {
  try {
    const result = await StockItemTitleModel.findOne({
      _id: titleId,
      isDeleted: false,
    })
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item title not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve stock item title',
    );
  }
};

/**
 * Update stock item title
 */
const updateStockItemTitleInDB = async (
  titleId: string,
  payload: Partial<IStockItemTitle>,
) => {
  try {
    // Check if title exists
    const title = await StockItemTitleModel.findOne({
      _id: titleId,
      isDeleted: false,
    });

    if (!title) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item title not found');
    }

    // Update stock item title
    const result = await StockItemTitleModel.findByIdAndUpdate(
      titleId,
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
      err?.message || 'Failed to update stock item title',
    );
  }
};

/**
 * Soft delete stock item title
 */
const deleteStockItemTitleFromDB = async (userId: string, titleId: string) => {
  try {
    // Check if title exists
    const title = await StockItemTitleModel.findOne({
      _id: titleId,
      isDeleted: false,
    });

    if (!title) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item title not found');
    }

    // Soft delete
    const result = await StockItemTitleModel.findByIdAndUpdate(
      titleId,
      {
        isDeleted: true,
        deletedBy: userId as any,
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
      err?.message || 'Failed to delete stock item title',
    );
  }
};

export const stockItemTitleService = {
  createStockItemTitleIntoDB,
  getAllStockItemTitlesFromDB,
  getSingleStockItemTitleFromDB,
  updateStockItemTitleInDB,
  deleteStockItemTitleFromDB,
};
