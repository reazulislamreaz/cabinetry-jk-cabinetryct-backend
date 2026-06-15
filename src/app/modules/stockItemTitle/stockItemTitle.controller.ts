import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { stockItemTitleService } from './stockItemTitle.service';
import pick from '../../helper/pick';
import ApiError from '../../errors/ApiError';

const createStockItemTitle = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const result = await stockItemTitleService.createStockItemTitleIntoDB(
    userId,
    req.body,
  );

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Stock item title created successfully',
    data: result,
  });
});

const getAllStockItemTitles = catchAsync(
  async (req: Request, res: Response) => {
    const filters = pick(req.query, ['searchTerm', 'stockItemId']);
    const options = pick(req.query, [
      'page',
      'limit',
      'sortBy',
      'sortOrder',
      'populate',
    ]);
    if (!filters.stockItemId) {
      throw new ApiError(httpStatus.BAD_REQUEST, 'stockItemId is required');
    }

    const result = await stockItemTitleService.getAllStockItemTitlesFromDB(
      filters,
      options,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Stock item titles retrieved successfully',
      meta: result.pagination,
      data: result.results,
    });
  },
);

/**
 * Get single stock item title by ID
 */
const getSingleStockItemTitle = catchAsync(
  async (req: Request, res: Response) => {
    const { id } = req.params;

    const result =
      await stockItemTitleService.getSingleStockItemTitleFromDB(id);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Stock item title retrieved successfully',
      data: result,
    });
  },
);

/**
 * Update stock item title
 */
const updateStockItemTitle = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await stockItemTitleService.updateStockItemTitleInDB(
    id,
    req.body,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock item title updated successfully',
    data: result,
  });
});

/**
 * Delete stock item title (soft delete)
 */
const deleteStockItemTitle = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;

  const result = await stockItemTitleService.deleteStockItemTitleFromDB(
    userId,
    id,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock item title deleted successfully',
    data: result,
  });
});

export const stockItemTitleController = {
  createStockItemTitle,
  getAllStockItemTitles,
  getSingleStockItemTitle,
  updateStockItemTitle,
  deleteStockItemTitle,
};
