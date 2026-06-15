import express from 'express';
import { stockItemController } from './stockItem.controller';
import validateRequest from '../../middlewares/validateRequest';
import { stockItemValidation } from './stockItem.validation';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';

const router = express.Router();

router.post(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(stockItemValidation.createStockItemValidation),
  stockItemController.createStockItem,
);

router.get(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemController.getAllStockItems,
);
router.get(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemController.getSingleStockItem,
);

router.patch(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(stockItemValidation.updateStockItemValidation),
  stockItemController.updateStockItem,
);

router.delete(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemController.deleteStockItem,
);

export const stockItemRoutes = router;
