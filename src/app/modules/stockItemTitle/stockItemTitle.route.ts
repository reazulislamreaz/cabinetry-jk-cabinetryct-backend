import express from 'express';
import { stockItemTitleController } from './stockItemTitle.controller';
import validateRequest from '../../middlewares/validateRequest';
import { stockItemTitleValidation } from './stockItemTitle.validation';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';

const router = express.Router();
router.post(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(stockItemTitleValidation.createStockItemTitleValidation),
  stockItemTitleController.createStockItemTitle,
);

router.get(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemTitleController.getAllStockItemTitles,
);

router.get(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemTitleController.getSingleStockItemTitle,
);

router.patch(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(stockItemTitleValidation.updateStockItemTitleValidation),
  stockItemTitleController.updateStockItemTitle,
);

router.delete(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  stockItemTitleController.deleteStockItemTitle,
);

export const stockItemTitleRoute = router;
