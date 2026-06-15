import { Request, Response } from 'express';
import httpStatus from 'http-status';
import {
  getDashboardOverview,
  getOrderStatistics,
  getRecentOrders,
} from './analytics.service';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';

const getDashboardOverviewController = catchAsync(
  async (req: Request, res: Response) => {
    const result = await getDashboardOverview();
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Dashboard overview retrieved successfully',
      data: result,
    });
  },
);

const getOrderStatisticsController = catchAsync(
  async (req: Request, res: Response) => {
    const period = (req.query.period as string) || 'daily';
    const yearParam = req.query.year as string;

    // For yearly period, year parameter is required
    if (
      period.toLowerCase() === 'yearly' &&
      (!yearParam || isNaN(parseInt(yearParam)))
    ) {
      return res.status(httpStatus.BAD_REQUEST).json({
        success: false,
        message: 'Year parameter is required for yearly statistics',
        data: null,
      });
    }

    const year = yearParam ? parseInt(yearParam) : undefined;
    const result = await getOrderStatistics(period, year);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: `Order statistics for ${period} ${year ? year : ''} retrieved successfully`,
      data: result,
    });
  },
);

const getRecentOrdersController = catchAsync(
  async (req: Request, res: Response) => {
    const result = await getRecentOrders();
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Recent orders retrieved successfully',
      data: result,
    });
  },
);

export const AnalyticsController = {
  getDashboardOverview: getDashboardOverviewController,
  getOrderStatistics: getOrderStatisticsController,
  getRecentOrders: getRecentOrdersController,
};
