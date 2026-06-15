/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import AppError from '../../errors/AppError';
import {
  IOrder,
  IOrderItem,
  IPaymentNotificationData,
} from './order.interface';
import { OrderModel } from './order.model';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import { Types } from 'mongoose';
import { PartsModel } from '../parts/parts.model';
import { emailService } from '../emailService/emailService';
import { config } from '../../config';
import UserModel from '../user/user.model';
import { IUser } from '../user/user.interface';

const generateOrderNumber = async (): Promise<string> => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  // Find the last order of the day
  const startOfDay = new Date(date.setHours(0, 0, 0, 0));
  const endOfDay = new Date(date.setHours(23, 59, 59, 999));

  const lastOrder = await OrderModel.findOne({
    createdAt: { $gte: startOfDay, $lte: endOfDay },
  })
    .sort({ createdAt: -1 })
    .select('orderNumber');

  let sequence = 1;
  if (lastOrder && lastOrder.orderNumber) {
    const lastSequence = parseInt(lastOrder.orderNumber.slice(-4));
    sequence = lastSequence + 1;
  }

  const sequenceStr = String(sequence).padStart(4, '0');
  return `ORD-${year}${month}${day}-${sequenceStr}`;
};

const createOrderIntoDB = async (userId: string, payload: Partial<IOrder>) => {
  try {
    // Validate all parts exist
    if (payload.items && payload.items.length > 0) {
      for (const item of payload.items) {
        const parts = await PartsModel.findOne({
          _id: item.partsId,
          isDeleted: false,
        });

        if (!parts) {
          throw new AppError(
            httpStatus.NOT_FOUND,
            `Parts with ID ${item.partsId} not found`,
          );
        }
      }
    }

    // Generate order number
    const orderNumber = await generateOrderNumber();

    // Create order data
    const orderData: Partial<IOrder> = {
      ...payload,
      orderNumber,
      userId: new Types.ObjectId(userId),
      createdBy: new Types.ObjectId(userId),
    };

    const result = await OrderModel.create(orderData);

    // Populate the result
    const populatedResult = await OrderModel.findById(result._id)
      .populate('userId', 'firstName lastName email')
      .populate(
        'items.partsId',
        'title code price assemblyPrice images mainImage',
      );

    // Send order confirmation email
    if (populatedResult) {
      const user = await UserModel.findById(userId);
      if (user && user.email) {
        const orderEmailData = {
          orderNumber: populatedResult.orderNumber,
          userName: `${user.firstName} ${user.lastName}`,
          items: populatedResult.items.map((item: IOrderItem) => ({
            partsId: item.partsId,
            quantity: item.quantity,
            totalPrice: item.totalPrice,
            partDetails: item.partsId ? {
              title: (item.partsId as any).title,
              code: (item.partsId as any).code,
              price: (item.partsId as any).price,
              assemblyPrice: (item.partsId as any).assemblyPrice,
            } : undefined,
          })),
          subtotal: populatedResult.subtotal,
          totalPrice: populatedResult.totalPrice,
          shippingAddress: populatedResult.shippingAddress,
        };
        await emailService.sendOrderCreateEmail(user.email, orderEmailData);

        // Send admin notification email about new order
        await emailService.sendAdminOrderNotification(config.smtp.emailFrom, {
          orderNumber: populatedResult.orderNumber,
          userName: `${user.firstName} ${user.lastName}`,
          userEmail: user.email,
          items: populatedResult.items.map((item: IOrderItem) => ({
            partsId: item.partsId._id || item.partsId,
            quantity: item.quantity,
            totalPrice: item.totalPrice,
            partDetails: item.partsId ? {
              title: (item.partsId as any).title,
              code: (item.partsId as any).code,
              price: (item.partsId as any).price,
              assemblyPrice: (item.partsId as any).assemblyPrice,
            } : undefined,
          })),
          subtotal: populatedResult.subtotal,
          totalPrice: populatedResult.totalPrice,
          shippingAddress: populatedResult.shippingAddress,
        });
      }
    }

    return populatedResult;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to create order',
    );
  }
};

const getAllOrdersFromDB = async (
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IOrder>> => {
  try {
    const { searchTerm, status, ...otherFilters } = filters;

    // Build query
    const query: Record<string, any> = {
      isDeleted: false,
      ...otherFilters,
    };

    // Add status filter
    if (status) {
      query.status = status;
    }

    // Add search functionality
    if (searchTerm) {
      query.$or = [
        { orderNumber: { $regex: searchTerm, $options: 'i' } },
        { 'shippingAddress.firstName': { $regex: searchTerm, $options: 'i' } },
        { 'shippingAddress.lastName': { $regex: searchTerm, $options: 'i' } },
        { 'shippingAddress.email': { $regex: searchTerm, $options: 'i' } },
      ];
    }

    // Set default sorting
    options.sortBy = options.sortBy || '-createdAt';

    // Populate options
    options.populate = [
      { path: 'userId', select: 'firstName lastName email' },
      {
        path: 'items.partsId',
        select: 'title code price assemblyPrice images mainImage',
      },
      { path: 'createdBy', select: 'firstName lastName email' },
      { path: 'updatedBy', select: 'firstName lastName email' },
    ];

    const result = await OrderModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve orders',
    );
  }
};

const getSingleOrderFromDB = async (orderId: string) => {
  try {
    const result = await OrderModel.findOne({
      _id: orderId,
      isDeleted: false,
    })
      .populate('userId', 'firstName lastName email')
      .populate(
        'items.partsId',
        'title code price assemblyPrice mainImage images',
      )
      .populate('createdBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve order',
    );
  }
};

const getOrderByOrderNumber = async (orderNumber: string) => {
  try {
    const result = await OrderModel.findOne({
      orderNumber,
      isDeleted: false,
    })
      .populate('userId', 'firstName lastName email')
      .populate(
        'items.partsId',
        'title code price assemblyPrice mainImage images',
      )
      .populate('createdBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve order',
    );
  }
};

const updateOrderInDB = async (
  userId: string,
  orderId: string,
  payload: Partial<IOrder>,
) => {
  try {
    // Check if order exists
    const order = await OrderModel.findOne({
      _id: orderId,
      isDeleted: false,
    });

    if (!order) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }

    // Add updatedBy field
    payload.updatedBy = new Types.ObjectId(userId);

    // Update order
    const result = await OrderModel.findByIdAndUpdate(orderId, payload, {
      new: true,
      runValidators: true,
    })
      .populate('userId', 'firstName lastName email')
      .populate(
        'items.partsId',
        'title code price assemblyPrice mainImage images',
      )
      .populate('createdBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email');

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to update order',
    );
  }
};

const updateOrderStatusInDB = async (
  userId: string,
  orderId: string,
  status: string,
) => {
  try {
    // Check if order exists
    const order = await OrderModel.findOne({
      _id: orderId,
      isDeleted: false,
    });

    if (!order) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }

    const oldStatus = order.status;

    // Update order status
    const result = await OrderModel.findByIdAndUpdate(
      orderId,
      {
        status,
        updatedBy: new Types.ObjectId(userId),
      },
      {
        new: true,
        runValidators: true,
      },
    )
      .populate('userId', 'firstName lastName email')
      .populate(
        'items.partsId',
        'title code price assemblyPrice mainImage images',
      );

    // Send order status update email
    if (result) {
      const orderUser = await UserModel.findById(order.userId);
      if (orderUser && orderUser.email) {
        await emailService.sendOrderUpdateEmail(
          orderUser.email,
          result.orderNumber,
          `${orderUser.firstName} ${orderUser.lastName}`,
          status,
        );

        // Send admin notification email about order status update
        await emailService.sendAdminOrderStatusUpdateNotification(config.smtp.emailFrom, {
          orderNumber: result.orderNumber,
          userName: `${orderUser.firstName} ${orderUser.lastName}`,
          userEmail: orderUser.email,
          status,
          oldStatus,
        });
      }
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to update order status',
    );
  }
};

const deleteOrderFromDB = async (userId: string, orderId: string) => {
  try {
    // Check if order exists
    const order = await OrderModel.findOne({
      _id: orderId,
      isDeleted: false,
    });

    if (!order) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }

    // Soft delete
    const result = await OrderModel.findByIdAndUpdate(
      orderId,
      {
        isDeleted: true,
        deletedBy: new Types.ObjectId(userId),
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
      err?.message || 'Failed to delete order',
    );
  }
};

const getUserOrdersFromDB = async (
  userId: string,
  filters: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IOrder>> => {
  try {
    const { status, ...otherFilters } = filters;

    // Build query - only get orders for this specific user
    const query: Record<string, any> = {
      isDeleted: false,
      userId: new Types.ObjectId(userId),
      ...otherFilters,
    };

    // Add status filter
    if (status) {
      query.status = status;
    }

    // Set default sorting
    options.sortBy = options.sortBy || '-createdAt';

    // Populate options
    options.populate = [
      {
        path: 'items.partsId',
        select: 'title code price assemblyPrice mainImage images',
      },
    ];

    const result = await OrderModel.paginate(query, options);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve orders',
    );
  }
};

const getUserOrderStatsFromDB = async (userId: string) => {
  try {
    const userObjectId = new Types.ObjectId(userId);

    // Get all stats in a single aggregation
    const stats = await OrderModel.aggregate([
      {
        $match: {
          userId: userObjectId,
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalSpend: { $sum: '$totalPrice' },
          pendingOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'pending'] }, 1, 0],
            },
          },
          confirmedOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'confirmed'] }, 1, 0],
            },
          },
          processingOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'processing'] }, 1, 0],
            },
          },
          shippedOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'shipped'] }, 1, 0],
            },
          },
          deliveredOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'delivered'] }, 1, 0],
            },
          },
          cancelledOrders: {
            $sum: {
              $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0],
            },
          },
        },
      },
      {
        $project: {
          _id: 0,
          totalOrders: 1,
          totalSpend: { $round: ['$totalSpend', 2] },
          pendingOrders: 1,
          confirmedOrders: 1,
          processingOrders: 1,
          shippedOrders: 1,
          deliveredOrders: 1,
          cancelledOrders: 1,
          completedOrders: '$deliveredOrders',
        },
      },
    ]);

    // Return default values if no orders found
    if (!stats || stats.length === 0) {
      return {
        totalOrders: 0,
        totalSpend: 0,
        pendingOrders: 0,
        confirmedOrders: 0,
        processingOrders: 0,
        shippedOrders: 0,
        deliveredOrders: 0,
        cancelledOrders: 0,
        completedOrders: 0,
      };
    }

    return stats[0];
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve order statistics',
    );
  }
};

const sendPaymentNotificationToUser = async (
  payload: IPaymentNotificationData,
) => {
  try {
    const order = await OrderModel.findOne({
      _id: payload.orderId,
    }).populate<{
      userId: IUser;
    }>('userId');
    if (!order) {
      throw new AppError(httpStatus.NOT_FOUND, 'Order not found');
    }
    // Check if payment link already sent
    if (order.isPaymentLinkSent) {
      throw new AppError(
        httpStatus.BAD_REQUEST,
        'Payment link already sent for this order',
      );
    }
    // Extract user information from the order
    const user = order?.userId as IUser;
    if (!user) {
      throw new AppError(httpStatus.NOT_FOUND, 'User not found for this order');
    }

    // Update order
    order.paymentDetails = {
      payableAmount: payload.payableAmount,
      paymentLink: payload.paymentLink,
    };
    order.isPaymentLinkSent = true;
    await order.save();

    // Send payment notification email to the user
    await emailService.sendPaymentNotificationEmail(
      user.email,
      order.orderNumber,
      `${user.firstName} ${user.lastName}`,
      payload.payableAmount,
      payload.paymentLink,
    );
    return {
      success: true,
      message: 'Payment notification sent successfully',
      data: {
        orderId: order._id,
        userEmail: user.email,
        payableAmount: payload.payableAmount,
        paymentLink: payload.paymentLink,
        sentBy: payload.adminId,
      },
    };
  } catch (error) {
    throw new AppError(
      httpStatus.INTERNAL_SERVER_ERROR,
      error instanceof Error
        ? error.message
        : 'Failed to send payment notification',
    );
  }
};

export const OrderService = {
  createOrderIntoDB,
  getAllOrdersFromDB,
  getSingleOrderFromDB,
  getOrderByOrderNumber,
  updateOrderInDB,
  updateOrderStatusInDB,
  deleteOrderFromDB,
  getUserOrdersFromDB,
  getUserOrderStatsFromDB,
  sendPaymentNotificationToUser,
};
