/* eslint-disable @typescript-eslint/no-explicit-any */
import { ICabinetry, ICabinetryRequest } from './cabinetry.interface';
import { CabinetryModel } from './cabinetry.model';
import AppError from '../../errors/AppError';
import httpStatus from 'http-status';
import { CabinetryCategoryModel } from '../cabinetryCategory/cabinetryCategory.model';
import { UPLOADS_CABINETRY_FOLDER } from './cabinetry.route';
import mongoose from 'mongoose';
import { PartsService } from '../parts/parts.service';
import { StockItemModel } from '../stockItem/stockItem.model';
import { s3Services } from '../../aws/s3Service';
import { Express } from 'express';

const createCabinetryIntoDB = async (
  payload: ICabinetryRequest,
  imageFiles: Express.Multer.File[],
) => {
  try {
    // Check cabinetry category exists
    const category = await CabinetryCategoryModel.findOne({
      _id: payload.cabinetryCategoryId,
      isDeleted: false,
    });
    if (!category) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry Category not found');
    }

    //check same code exists
    const existingCabinetry = await CabinetryModel.findOne({
      code: payload.code,
      isDeleted: false,
    });
    if (existingCabinetry) {
      throw new AppError(httpStatus.CONFLICT, 'Cabinetry already exists');
    }

    let imageUrls: string[] = [];
    if (imageFiles.length > 0) {
      imageUrls = await s3Services.uploadFilesToS3(
        imageFiles,
        UPLOADS_CABINETRY_FOLDER,
      );
    }

    const newCabinetryData = {
      ...payload,
      images: imageUrls,
    };

    const result = await CabinetryModel.create(newCabinetryData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

// Get all cabinetries with filters
const getAllCabinetries = async (filters: Record<string, any>) => {
  try {
    const matchQuery: Record<string, any> = { isDeleted: false };

    // Build cabinetry search conditions
    const cabinetryMatchConditions: any = {
      $expr: {
        $and: [
          { $eq: ['$cabinetryCategoryId', '$$categoryId'] },
          { $eq: ['$isDeleted', false] },
        ],
      },
    };

    // Add search term for cabinetries (OR condition)
    if (filters.searchTerm) {
      cabinetryMatchConditions.$or = [
        { code: { $regex: filters.searchTerm, $options: 'i' } },
        { color: { $regex: filters.searchTerm, $options: 'i' } },
        { description: { $regex: filters.searchTerm, $options: 'i' } },
      ];
    }

    // Get all categories with their cabinetries using aggregation
    const result = await CabinetryCategoryModel.aggregate([
      {
        $match: matchQuery,
      },
      {
        $lookup: {
          from: 'cabinetries',
          let: { categoryId: '$_id' },
          pipeline: [
            {
              $match: cabinetryMatchConditions,
            },
          ],
          as: 'cabinetryDatas',
        },
      },
      {
        $project: {
          categoryName: '$name',
          categoryId: '$_id',
          isDeleted: '$isDeleted',
          cabinetryDatas: 1,
          _id: 0,
        },
      },
      {
        $sort: { categoryName: 1 },
      },
    ]);

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const getSingleCabinetryFromDB = async (
  id: string,
  includePartsData?: boolean,
) => {
  try {
    const result = await CabinetryModel.findOne({
      _id: id,
      isDeleted: false,
    }).populate('cabinetryCategoryId');
    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry not found');
    }

    // If includePartsData is true, fetch parts grouped by stockItem and stockItemTitle
    if (includePartsData) {
      const stockItems = await PartsService.getAllPartsPublic();

      return {
        ...result.toObject(),
        stockItems,
      };
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const getSingleCabinetryByStockItemFromDB = async (cabinetryId: string) => {
  // Validate ObjectIds
  if (!mongoose.Types.ObjectId.isValid(cabinetryId)) {
    throw new Error('Invalid cabinetry ID');
  }

  // First check if cabinetry exists
  const cabinetry = await CabinetryModel.findOne({
    _id: cabinetryId,
    isDeleted: false,
  });

  if (!cabinetry) {
    throw new Error('Cabinetry not found');
  }

  // Aggregate pipeline to get all related data
  const result = await StockItemModel.aggregate([
    // Stage 1: Match stock items
    {
      $match: {
        isDeleted: false,
      },
    },

    // Stage 2: Lookup stock item titles
    {
      $lookup: {
        from: 'stockitemtitles',
        let: { stockItemId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [{ $eq: ['$isDeleted', false] }],
              },
            },
          },
          // Lookup parts for each stock item title
          {
            $lookup: {
              from: 'parts',
              let: { stockItemTitleId: '$_id' },
              pipeline: [
                {
                  $match: {
                    $expr: {
                      $and: [
                        { $eq: ['$stockItemTitleId', '$$stockItemTitleId'] },
                        { $eq: ['$isDeleted', false] },
                      ],
                    },
                  },
                },
                // Project only required fields for parts
                {
                  $project: {
                    _id: 1,
                    title: 1,
                    code: 1,
                    description: 1,
                    images: 1,
                    price: 1,
                    assemblyPrice: 1,
                    createdAt: 1,
                  },
                },
              ],
              as: 'parts',
            },
          },
          // Project stock item title fields
          {
            $project: {
              stockItemTitleName: '$title',
              stockItemTitleId: '$_id',
              parts: 1,
              createdAt: 1,
            },
          },
        ],
        as: 'stockItemTitles',
      },
    },

    // Stage 3: Project final structure
    {
      $project: {
        stockItemName: '$title',
        stockItemId: '$_id',
        stockItemTitles: 1,
        createdAt: 1,
      },
    },

    // Stage 4: Sort by creation date
    {
      $sort: { createdAt: -1 },
    },
  ]);

  // Prepare final response
  const response = {
    // Cabinetry details
    cabinetryId: cabinetry._id,
    code: cabinetry.code,
    color: cabinetry.color,
    description: cabinetry.description,
    cabinetryCategoryId: cabinetry.cabinetryCategoryId,
    images: cabinetry.images,
    createdAt: cabinetry.createdAt,
    updatedAt: cabinetry.updatedAt,

    // Stock items with nested structure
    stockItems: result,
  };

  return response;
};

const updateCabinetryIntoDB = async (
  id: string,
  payload: Partial<ICabinetry>,
) => {
  try {
    // Check if cabinetry exists
    const cabinetry = await CabinetryModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!cabinetry) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry not found');
    }

    // If updating cabinetryCategoryId, check category exists
    if (payload.cabinetryCategoryId) {
      const category = await CabinetryCategoryModel.findOne({
        _id: payload.cabinetryCategoryId,
        isDeleted: false,
      });
      if (!category) {
        throw new AppError(
          httpStatus.NOT_FOUND,
          'Cabinetry Category not found',
        );
      }
    }

    // Only update mainImage if explicitly provided in payload (controller has already handled it)
    // Don't auto-assign mainImage from images array here since controller handles it
    Object.assign(cabinetry, payload);
    const result = await cabinetry.save();
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const deleteCabinetryFromDB = async (id: string, userId: string) => {
  try {
    // Check if cabinetry exists
    const cabinetry = await CabinetryModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!cabinetry) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry not found');
    }

    const result = await CabinetryModel.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedBy: new mongoose.Types.ObjectId(userId),
      },
      {
        new: true,
      },
    );
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const getCabinetryBySlugFromDB = async (slug: string) => {
  try {
    const result = await CabinetryModel.findOne({
      slug: slug,
      isDeleted: false,
    }).populate('cabinetryCategoryId');
    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry not found');
    }
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

export const CabinetryService = {
  createCabinetryIntoDB,
  getAllCabinetries,
  getSingleCabinetryFromDB,
  getSingleCabinetryByStockItemFromDB,
  updateCabinetryIntoDB,
  deleteCabinetryFromDB,
  getCabinetryBySlugFromDB,
};
