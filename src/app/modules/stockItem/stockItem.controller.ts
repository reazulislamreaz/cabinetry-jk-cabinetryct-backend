import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { StockItemService } from './stockItem.service';
import pick from '../../helper/pick';

/**
 * Create a new stock item
 */
const createStockItem = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const result = await StockItemService.createStockItemIntoDB(userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Stock item created successfully',
    data: result,
  });
});

/**
 * Get all stock items with pagination
 */
const getAllStockItems = catchAsync(async (req: Request, res: Response) => {
  // Pick filters and options from query
  const filters = pick(req.query, ['searchTerm']);
  const options = pick(req.query, [
    'page',
    'limit',
    'sortBy',
    'sortOrder',
    'populate',
  ]);

  const result = await StockItemService.getAllStockItemsFromDB(
    filters,
    options,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock items retrieved successfully',
    meta: result.pagination,
    data: result.results,
  });
});

/**
 * Get single stock item by ID
 */
const getSingleStockItem = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await StockItemService.getSingleStockItemFromDB(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock item retrieved successfully',
    data: result,
  });
});

/**
 * Update stock item
 */
const updateStockItem = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await StockItemService.updateStockItemInDB(
    id,
    req.body,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock item updated successfully',
    data: result,
  });
});

/**
 * Delete stock item (soft delete)
 */
const deleteStockItem = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;

  const result = await StockItemService.deleteStockItemFromDB(userId, id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Stock item deleted successfully',
    data: result,
  });
});

export const stockItemController = {
  createStockItem,
  getAllStockItems,
  getSingleStockItem,
  updateStockItem,
  deleteStockItem,
};
