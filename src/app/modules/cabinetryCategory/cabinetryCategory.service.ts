import { ICabinetryCategory } from './cabinetryCategory.interface';
import { CabinetryCategoryModel } from './cabinetryCategory.model';
import AppError from '../../errors/AppError';
import httpStatus from 'http-status';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import { Types } from 'mongoose';

/**
 * Create a new cabinetry category
 */
const createCabinetryCategoryIntoDB = async (
  userId: string,
  payload: Partial<ICabinetryCategory>,
) => {
  try {
    //check same name
    const existingCategory = await CabinetryCategoryModel.findOne({
      name: payload.name,
      isDeleted: false,
    });
    if (existingCategory) {
      throw new AppError(httpStatus.CONFLICT, 'Category already exists');
    }

    // Prepare category data
    const categoryData: Partial<ICabinetryCategory> = {
      ...payload,
      createdBy: new Types.ObjectId(userId),
    };

    const result = await CabinetryCategoryModel.create(categoryData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to create cabinetry category',
    );
  }
};

/**
 * Get all cabinetry categories with pagination and filtering
 */
const getAllCabinetryCategoriesFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<ICabinetryCategory>> => {
  try {
    const { searchTerm, ...otherFilters } = filters;

    // Build query
    const query: Record<string, any> = {
      isDeleted: false,
      ...otherFilters,
    };

    // Add search functionality
    if (searchTerm) {
      query.$or = [{ name: { $regex: searchTerm, $options: 'i' } }];
    }

    // Set default sorting
    options.sortBy = options.sortBy || '-createdAt';

    // Populate options
    options.populate = [
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'deletedBy', select: 'firstName lastName email' },
    ];

    const result = await CabinetryCategoryModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve cabinetry categories',
    );
  }
};

/**
 * Get single cabinetry category by ID
 */
const getSingleCabinetryCategoryFromDB = async (
  categoryId: string,
) => {
  try {
    const result = await CabinetryCategoryModel.findOne({
      _id: categoryId,
      isDeleted: false,
    })
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry Category not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve cabinetry category',
    );
  }
};

/**
 * Update cabinetry category
 */
const updateCabinetryCategoryIntoDB = async (
  categoryId: string,
  payload: Partial<ICabinetryCategory>,
) => {
  try {
    // Check if category exists
    const category = await CabinetryCategoryModel.findOne({
      _id: categoryId,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry Category not found');
    }

    // Update category
    const result = await CabinetryCategoryModel.findByIdAndUpdate(
      categoryId,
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
      err?.message || 'Failed to update cabinetry category',
    );
  }
};

/**
 * Soft delete cabinetry category
 */
const deleteCabinetryCategoryFromDB = async (
  userId: string,
  categoryId: string,
) => {
  try {
    // Check if category exists
    const category = await CabinetryCategoryModel.findOne({
      _id: categoryId,
      isDeleted: false,
    });

    if (!category) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry Category not found');
    }

    // Soft delete with deletedBy tracking
    const result = await CabinetryCategoryModel.findByIdAndUpdate(
      categoryId,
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
      err?.message || 'Failed to delete cabinetry category',
    );
  }
};

export const CabinetryCategoryService = {
  createCabinetryCategoryIntoDB,
  getAllCabinetryCategoriesFromDB,
  getSingleCabinetryCategoryFromDB,
  updateCabinetryCategoryIntoDB,
  deleteCabinetryCategoryFromDB,
};
