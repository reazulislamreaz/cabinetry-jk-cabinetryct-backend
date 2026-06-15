import { Router } from 'express';
import { authRoutes } from '../modules/auth/auth.route';
import { cabinetryRoutes } from '../modules/cabinetry/cabinetry.route';
import { orderRoutes } from '../modules/order/order.route';
import { partsRoutes } from '../modules/parts/parts.routes';
import { stockItemRoutes } from '../modules/stockItem/stockItem.route';
import { stockItemTitleRoute } from '../modules/stockItemTitle/stockItemTitle.route';
import { userRoutes } from '../modules/user/user.route';
import { cabinetryCategoryRoutes } from '../modules/cabinetryCategory/cabinetryCategory.route';
import { settingsRoutes } from '../modules/settings/settings.route';
import { messageRoutes } from '../modules/message/message.routes';
import { chatRoutes } from '../modules/chat/chat.routes';
import { collectionRoutes } from '../modules/collections/collections.route';
import { AnalyticsRoutes } from '../modules/analytics/analytics.route';
import { ContactRoutes } from '../modules/contact/contact.route';
const router = Router();

const moduleRoutes = [
  {
    path: '/auth',
    route: authRoutes,
  },
  {
    path: '/user',
    route: userRoutes,
  },

  {
    path: '/chat',
    route: chatRoutes,
  },
  {
    path: '/message',
    route: messageRoutes,
  },
  {
    path: '/cabinetry-category',
    route: cabinetryCategoryRoutes,
  },
  {
    path: '/cabinetry',
    route: cabinetryRoutes,
  },
  {
    path: '/stock-item',
    route: stockItemRoutes,
  },
  {
    path: '/stock-item-title',
    route: stockItemTitleRoute,
  },
  {
    path: '/parts',
    route: partsRoutes,
  },
  {
    path:"/collections",
    route:collectionRoutes
  },
  {
    path: '/order',
    route: orderRoutes,
  },
  {
    path: '/settings',
    route: settingsRoutes,
  },
  {
    path: '/analytics',
    route: AnalyticsRoutes,
  },
  {
    path: '/contact',
    route: ContactRoutes,
  }
];

moduleRoutes.forEach((route) => router.use(route.path, route.route));

export default router;
