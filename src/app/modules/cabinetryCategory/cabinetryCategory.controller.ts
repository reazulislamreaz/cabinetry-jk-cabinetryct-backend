import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import { CabinetryCategoryService } from './cabinetryCategory.service';
import { Request, Response } from 'express';
import sendResponse from '../../utils/sendResponse';
import pick from '../../helper/pick';

/**
 * Create a new cabinetry category
 */
const createCabinetryCategory = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.user;

    const result =
      await CabinetryCategoryService.createCabinetryCategoryIntoDB(
        userId,
        req.body,
      );

    sendResponse(res, {
      statusCode: httpStatus.CREATED,
      success: true,
      message: 'Cabinetry Category created successfully',
      data: result,
    });
  },
);

/**
 * Get all cabinetry categories with pagination
 */
const getAllCabinetryCategories = catchAsync(
  async (req: Request, res: Response) => {
    // Pick filters and options from query
    const filters = pick(req.query, ['searchTerm']);
    const options = pick(req.query, [
      'page',
      'limit',
      'sortBy',
      'sortOrder',
      'populate',
    ]);

    const result =
      await CabinetryCategoryService.getAllCabinetryCategoriesFromDB(
        filters,
        options,
      );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Cabinetry Categories retrieved successfully',
      meta: result.pagination,
      data: result.results,
    });
  },
);

/**
 * Get single cabinetry category by ID
 */
const getSingleCabinetryCategory = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const result =
      await CabinetryCategoryService.getSingleCabinetryCategoryFromDB(
        id,
      );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Cabinetry Category retrieved successfully',
      data: result,
    });
  },
);

/**
 * Update cabinetry category
 */
const updateCabinetryCategory = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const result = await CabinetryCategoryService.updateCabinetryCategoryIntoDB(
      id,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Cabinetry Category updated successfully',
      data: result,
    });
  },
);

/**
 * Delete cabinetry category (soft delete)
 */
const deleteCabinetryCategory = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.user;
    const { id } = req.params;

    const result =
      await CabinetryCategoryService.deleteCabinetryCategoryFromDB(userId, id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Cabinetry Category deleted successfully',
      data: result,
    });
  },
);

export const cabinetryCategoryController = {
  createCabinetryCategory,
  getAllCabinetryCategories,
  getSingleCabinetryCategory,
  updateCabinetryCategory,
  deleteCabinetryCategory,
};
