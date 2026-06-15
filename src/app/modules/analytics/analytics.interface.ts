import { Model } from 'mongoose';

export type IDashboardOverview = {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
  completedOrders: number;
};

export type IOrderStatistics = {
  period: string;
  count: number;
  revenue: number;
}[];

export type IRecentOrder = {
  _id: string;
  orderNumber: string;
  userId: string;
  totalPrice: number;
  status: string;
  createdAt: Date;
};

export interface IAnalyticsModel extends Model<any> {
  // Add any static methods if needed
}