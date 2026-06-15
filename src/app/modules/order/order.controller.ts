import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { OrderService } from './order.service';
import pick from '../../helper/pick';

const createOrder = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const result = await OrderService.createOrderIntoDB(userId, req.body);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Order created successfully',
    data: result,
  });
});

const getAllOrders = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['searchTerm', 'status']);
  const options = pick(req.query, [
    'page',
    'limit',
    'sortBy',
    'sortOrder',
    'populate',
  ]);

  const result = await OrderService.getAllOrdersFromDB(filters, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Orders retrieved successfully',
    meta: result.pagination,
    data: result.results,
  });
});

const getUserOrders = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;

  const filters = pick(req.query, ['status']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);

  const result = await OrderService.getUserOrdersFromDB(
    userId,
    filters,
    options,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Your orders retrieved successfully',
    meta: result.pagination,
    data: result.results,
  });
});

const getSingleOrder = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await OrderService.getSingleOrderFromDB(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Order retrieved successfully',
    data: result,
  });
});

const getOrderByOrderNumber = catchAsync(
  async (req: Request, res: Response) => {
    const { orderNumber } = req.params;

    const result = await OrderService.getOrderByOrderNumber(orderNumber);

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Order retrieved successfully',
      data: result,
    });
  },
);

const updateOrder = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;

  const result = await OrderService.updateOrderInDB(userId, id, req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Order updated successfully',
    data: result,
  });
});

const updateOrderStatus = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;
  const { status } = req.body;

  const result = await OrderService.updateOrderStatusInDB(userId, id, status);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Order status updated successfully',
    data: result,
  });
});

const deleteOrder = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;

  const result = await OrderService.deleteOrderFromDB(userId, id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Order deleted successfully',
    data: result,
  });
});

const getUserOrderStats = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;

  const result = await OrderService.getUserOrderStatsFromDB(userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Order statistics retrieved successfully',
    data: result,
  });
});

const sendPaymentNotification = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.user;
    const result = await OrderService.sendPaymentNotificationToUser({
      ...req.body,
      adminId: userId,
    });

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: result.message,
      data: result.data,
    });
  },
);
export const orderController = {
  createOrder,
  getAllOrders,
  getUserOrders,
  getUserOrderStats,
  getSingleOrder,
  getOrderByOrderNumber,
  updateOrder,
  updateOrderStatus,
  deleteOrder,
  sendPaymentNotification,
};
