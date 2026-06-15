import express from 'express';
import { AnalyticsController } from './analytics.controller';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';

const router = express.Router();

// Dashboard overview route - only accessible by admin users
router.get(
  '/dashboard-overview',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  AnalyticsController.getDashboardOverview,
);

// Order statistics route - only accessible by admin users
router.get(
  '/order-statistics',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  AnalyticsController.getOrderStatistics,
);

// Recent orders route - only accessible by admin users
router.get(
  '/recent-orders',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  AnalyticsController.getRecentOrders,
);

export const AnalyticsRoutes = router;
