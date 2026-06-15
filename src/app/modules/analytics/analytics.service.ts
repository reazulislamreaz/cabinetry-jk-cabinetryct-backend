import { OrderModel } from '../order/order.model';
import User from '../user/user.model';
import { OrderStatus } from '../order/order.interface';
import { IDashboardOverview, IOrderStatistics } from './analytics.interface';

const getDashboardOverview = async (): Promise<IDashboardOverview> => {
  // Calculate total revenue from delivered orders only (not pending, processing, or shipped)
  const totalRevenueResult = await OrderModel.aggregate([
    {
      $match: {
        status: OrderStatus.DELIVERED,
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: null,
        totalRevenue: { $sum: '$totalPrice' },
      },
    },
  ]);

  const totalRevenue = totalRevenueResult[0]?.totalRevenue || 0;

  // Count total orders
  const totalOrders = await OrderModel.countDocuments({ isDeleted: false });

  // Count total customers (active users)
  const totalCustomers = await User.countDocuments({
    role: 'customer',
    status: { $ne: 'delete' },
  });

  // Count pending orders
  const pendingOrders = await OrderModel.countDocuments({
    status: OrderStatus.PENDING,
    isDeleted: false,
  });

  // Count completed orders (delivered only)
  const completedOrders = await OrderModel.countDocuments({
    status: OrderStatus.DELIVERED,
    isDeleted: false,
  });

  return {
    totalRevenue,
    totalOrders,
    totalCustomers,
    pendingOrders,
    completedOrders,
  };
};

const getOrderStatistics = async (
  period: string,
  year?: number,
): Promise<IOrderStatistics> => {
  // For yearly period, return all months of the specified year with order counts
  if (period.toLowerCase() === 'yearly') {
    const targetYear = year || new Date().getFullYear();

    // Generate aggregation for each month of the target year
    const result = await OrderModel.aggregate([
      {
        $match: {
          createdAt: {
            $gte: new Date(targetYear, 0, 1), // January 1st of target year
            $lt: new Date(targetYear + 1, 0, 1), // January 1st of next year
          },
          isDeleted: false,
        },
      },
      {
        $group: {
          _id: {
            month: { $month: '$createdAt' },
          },
          count: { $sum: 1 },
          revenue: { $sum: '$totalPrice' },
        },
      },
      {
        $project: {
          _id: 0,
          month: '$_id.month',
          count: 1,
          revenue: 1,
        },
      },
      {
        $sort: { month: 1 },
      },
    ]);

    // Create a map of month numbers to their counts from the database result
    const monthDataMap = new Map<number, { count: number; revenue: number }>();
    result.forEach((item) => {
      monthDataMap.set(item.month, {
        count: item.count,
        revenue: item.revenue,
      });
    });

    // Define month names in order
    const monthNames = [
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ];

    // Build the final result with all 12 months
    const finalResult = monthNames.map((monthName, index) => {
      const monthNumber = index + 1; // Month numbers are 1-12
      const data = monthDataMap.get(monthNumber);

      return {
        period: monthName,
        count: data?.count || 0,
        revenue: data?.revenue || 0,
      };
    });

    return finalResult;
  }

  // For other periods, use the actual database aggregation
  const now = new Date();
  let startDate: Date;
  const endDate: Date = now;
  let groupFormat: string;

  switch (period.toLowerCase()) {
    case 'daily':
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      groupFormat = '%Y-%m-%d';
      break;
    case 'weekly':
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 7);
      groupFormat = '%Y-%m-%d';
      break;
    case 'monthly':
      startDate = new Date(now.getFullYear(), now.getMonth(), 1);
      groupFormat = '%Y-%m';
      break;
    default:
      startDate = new Date(now);
      startDate.setHours(0, 0, 0, 0);
      groupFormat = '%Y-%m-%d';
  }

  const result = await OrderModel.aggregate([
    {
      $match: {
        createdAt: { $gte: startDate, $lte: endDate },
        isDeleted: false,
      },
    },
    {
      $group: {
        _id: {
          date: {
            $dateToString: {
              format: groupFormat,
              date: '$createdAt',
            },
          },
        },
        count: { $sum: 1 },
        revenue: { $sum: '$totalPrice' },
      },
    },
    {
      $sort: { '_id.date': 1 },
    },
    {
      $project: {
        _id: 0,
        period: '$_id.date',
        count: 1,
        revenue: 1,
      },
    },
  ]);

  return result;
};

const getRecentOrders = async () => {
  const result = await OrderModel.find({ isDeleted: false })
    .populate('userId', 'firstName lastName email')
    .sort({ createdAt: -1 })
    .limit(10)
    .select('orderNumber userId totalPrice status createdAt')
    .lean();

  return result;
};

export { getDashboardOverview, getOrderStatistics, getRecentOrders };
