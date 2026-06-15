import express from 'express';
import { orderController } from './order.controller';
import validateRequest from '../../middlewares/validateRequest';
import { orderValidation } from './order.validation';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';

const router = express.Router();

// Get user's own orders - Users can see their own orders
router.get(
  '/my-orders',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  orderController.getUserOrders,
);

// Get user's order statistics
router.get(
  '/my-orders/stats',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  orderController.getUserOrderStats,
);

// Get order by order number
router.get(
  '/order-number/:orderNumber',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  orderController.getOrderByOrderNumber,
);

// send paymentlink
router.post(
  '/send-payment-link',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  validateRequest(orderValidation.sendPaymentLinkValidation),
  orderController.sendPaymentNotification,
);

// Create order - All authenticated users can create orders
router.post(
  '/',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  validateRequest(orderValidation.createOrderValidation),
  orderController.createOrder,
);

// Get all orders - Only admin can see all orders
router.get(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  orderController.getAllOrders,
);

// Get single order by ID
router.get(
  '/:id',
  auth(
    UserRole.Super_Admin,
    UserRole.Admin,
    UserRole.Supporting_Admin,
    UserRole.User,
  ),
  orderController.getSingleOrder,
);

// Update order
router.patch(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(orderValidation.updateOrderValidation),
  orderController.updateOrder,
);

// Update order status
router.patch(
  '/:id/status',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(orderValidation.updateOrderStatusValidation),
  orderController.updateOrderStatus,
);

// Delete order (soft delete)
router.delete(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  orderController.deleteOrder,
);

export const orderRoutes = router;
