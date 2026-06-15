/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-unused-vars */
import mongoose, { Model } from 'mongoose';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import { IUser } from '../user/user.interface';

// Order item interface - stores parts details with reference
export interface IOrderItem {
  partsId: mongoose.Types.ObjectId;
  isAssemblyPrice: boolean;
  quantity: number;
  totalPrice: number;
}

// Shipping address interface
export interface IShippingAddress {
  firstName: string;
  lastName: string;
  companyName?: string;
  phoneNumber: string;
  address: string;
  addressLine2?: string;
  email: string;
  country: string;
  city: string;
  state: string;
  zipCode: string;
}

export interface IPaymentDetails {
  payableAmount: number;
  paymentLink: string;
}
// Order status enum
export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  PROCESSING = 'processing',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

// Order interface
export interface IOrder {
  _id: mongoose.Types.ObjectId;
  orderNumber: string;
  userId: mongoose.Types.ObjectId | IUser;

  // Order items
  items: IOrderItem[];
  // Pricing
  subtotal: number;
  totalPrice: number;

  // Addresses
  shippingAddress?: IShippingAddress;
  // Order status
  status: OrderStatus;
  // Additional info
  notes?: string;
  paymentDetails?: IPaymentDetails;
  isPaymentLinkSent: boolean;

  // Tracking
  createdBy?: mongoose.Types.ObjectId;
  updatedBy?: mongoose.Types.ObjectId;
  deletedBy?: mongoose.Types.ObjectId;
  isDeleted: boolean;

  createdAt: Date;
  updatedAt: Date;
}

export interface IOrderModel extends Model<IOrder> {
  paginate(
    filters: Record<string, any>,
    options: IPaginationOptions,
  ): Promise<IPaginationResult<IOrder>>;
}

export interface IPaymentNotificationData {
  orderId: string;
  payableAmount: number;
  paymentLink: string;
  adminId: string;
}
