/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import AppError from '../../errors/AppError';
import { IParts } from './parts.interface';
import { PartsModel } from './parts.model';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import mongoose, { Types } from 'mongoose';
import { StockItemModel } from '../stockItem/stockItem.model';
import { StockItemTitleModel } from '../stockItemTitle/stockItemTitle.model';

const createPartsIntoDB = async (userId: string, payload: Partial<IParts>) => {
  try {
    // Check if stockItemId exists
    const stockItemExists = await StockItemModel.findOne({
      _id: payload.stockItemId,
      isDeleted: false,
    });

    if (!stockItemExists) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item not found');
    }

    // Check if stockItemTitleId exists
    const stockItemTitleIdExists = await StockItemTitleModel.findOne({
      _id: payload.stockItemTitleId,
      isDeleted: false,
    });

    if (!stockItemTitleIdExists) {
      throw new AppError(httpStatus.NOT_FOUND, 'Stock item title not found');
    }
    // Prepare parts data
    const partsData: Partial<IParts> = {
      ...payload,
      createdBy: new Types.ObjectId(userId),
    };

    const result = await PartsModel.create(partsData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to create part',
    );
  }
};

const getAllPartsPublic = async (stockItemId?: string) => {
  try {
    const matchStage: any = {
      isDeleted: false,
    };

    if (stockItemId) {
      matchStage._id = new mongoose.Types.ObjectId(stockItemId);
    }

    const result = await StockItemModel.aggregate([
      // Step 1: Match active StockItems
      { $match: matchStage },

      // Step 2: Lookup StockItemTitles
      {
        $lookup: {
          from: 'stockitemtitles',
          let: { stockItemId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: { $eq: ['$stockItemId', '$$stockItemId'] },
                isDeleted: false,
              },
            },

            // Step 3: Lookup Parts under each Title
            {
              $lookup: {
                from: 'parts',
                let: { titleId: '$_id', stockItemId: '$$stockItemId' },
                pipeline: [
                  {
                    $match: {
                      $expr: {
                        $and: [
                          { $eq: ['$stockItemTitleId', '$$titleId'] },
                          { $eq: ['$stockItemId', '$$stockItemId'] },
                          { $eq: ['$isDeleted', false] },
                        ],
                      },
                    },
                  },
                  { $sort: { title: 1 } },
                  {
                    $project: {
                      _id: 1,
                      title: 1,
                      code: 1,
                      description: 1,
                      mainImage: 1,
                      images: 1,
                      slug: 1,
                      stockItemId: 1,
                      stockItemTitleId: 1,
                      price: 1,
                      assemblyPrice: 1,
                      createdAt: 1,
                      updatedAt: 1,
                    },
                  },
                ],
                as: 'parts',
              },
            },

            // Clean title output
            {
              $project: {
                titleId: { $toString: '$_id' },
                titleName: '$title',
                parts: 1,
                _id: 0,
              },
            },
          ],
          as: 'titles',
        },
      },

      // Final projection
      {
        $project: {
          stockItemId: { $toString: '$_id' },
          stockItemName: '$name',
          createdAt: '$createdAt',
          titles: 1,
          _id: 0,
        },
      },

      { $sort: { createdAt: 1 } },
    ]);

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.INTERNAL_SERVER_ERROR,
      err?.message || 'Failed to retrieve parts data',
    );
  }
};

const getAllPartsFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IParts>> => {
  try {
    const { searchTerm, stockItemId, stockItemTitleId, ...otherFilters } =
      filters;

    // Build query
    const query: Record<string, any> = {
      isDeleted: false,
      ...otherFilters,
    };

    // Add stockItemId filter
    if (stockItemId) {
      query.stockItemId = stockItemId;
    }

    // Add stockItemTitleId filter
    if (stockItemTitleId) {
      query.stockItemTitleId = stockItemTitleId;
    }

    // Add search functionality
    if (searchTerm) {
      query.$or = [
        { title: { $regex: searchTerm, $options: 'i' } },
        { code: { $regex: searchTerm, $options: 'i' } },
        { description: { $regex: searchTerm, $options: 'i' } },
      ];
    }

    // Set default sorting
    options.sortBy = options.sortBy || '-createdAt';

    // Populate options
    options.populate = [
      { path: 'stockItemId', select: 'title' },
      { path: 'stockItemTitleId', select: 'title' },
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'deletedBy', select: 'firstName lastName email' },
    ];

    const result = await PartsModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve parts',
    );
  }
};

const getSinglePartsFromDB = async (partsId: string) => {
  try {
    const result = await PartsModel.findOne({
      _id: partsId,
      isDeleted: false,
    })
      .populate('stockItemId', 'title')
      .populate('stockItemTitleId', 'title')
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Part not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve part',
    );
  }
};

const updatePartsInDB = async (partsId: string, payload: Partial<IParts>) => {
  try {
    // Check if part exists
    const part = await PartsModel.findOne({
      _id: partsId,
      isDeleted: false,
    });

    if (!part) {
      throw new AppError(httpStatus.NOT_FOUND, 'Part not found');
    }

    // If updating stockItemId, check if it exists
    if (payload.stockItemId) {
      const stockItemExists = await StockItemModel.findOne({
        _id: payload.stockItemId,
        isDeleted: false,
      });

      if (!stockItemExists) {
        throw new AppError(httpStatus.NOT_FOUND, 'Stock item not found');
      }
    }

    // If updating stockItemTitleId, check if it exists
    if (payload.stockItemTitleId) {
      const stockItemTitleIdExists = await StockItemTitleModel.findOne({
        _id: payload.stockItemTitleId,
        isDeleted: false,
      });

      if (!stockItemTitleIdExists) {
        throw new AppError(httpStatus.NOT_FOUND, 'Stock item title not found');
      }
    }

    // Update part - mainImage is already handled in the controller
    const result = await PartsModel.findByIdAndUpdate(partsId, payload, {
      new: true,
      runValidators: true,
    })
      .populate('stockItemId', 'title')
      .populate('stockItemTitleId', 'title')
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to update part',
    );
  }
};

const deletePartsFromDB = async (userId: string, partsId: string) => {
  try {
    // Check if part exists
    const part = await PartsModel.findOne({
      _id: partsId,
      isDeleted: false,
    });

    if (!part) {
      throw new AppError(httpStatus.NOT_FOUND, 'Part not found');
    }

    // Soft delete
    const result = await PartsModel.findByIdAndUpdate(
      partsId,
      {
        isDeleted: true,
        deletedBy: userId,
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
      err?.message || 'Failed to delete part',
    );
  }
};

const getPartsBySlugFromDB = async (slug: string) => {
  try {
    const result = await PartsModel.findOne({
      slug: slug,
      isDeleted: false,
    })
      .populate('stockItemId', 'title')
      .populate('stockItemTitleId', 'title')
      .populate('createdBy', 'firstName lastName email')
      .populate('deletedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Part not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve part by slug',
    );
  }
};

export const PartsService = {
  createPartsIntoDB,
  getAllPartsPublic,
  getAllPartsFromDB,
  getSinglePartsFromDB,
  updatePartsInDB,
  deletePartsFromDB,
  getPartsBySlugFromDB,
};
