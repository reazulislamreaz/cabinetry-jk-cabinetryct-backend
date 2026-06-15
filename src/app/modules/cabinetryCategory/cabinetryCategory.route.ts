import express from 'express';
import { cabinetryCategoryController } from './cabinetryCategory.controller';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { CabinetryCategoryValidation } from './cabinetryCategory.validation';
import { UserRole } from '../user/user.interface';

const router = express.Router();

router.post(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(CabinetryCategoryValidation.createCategoryValidationSchema),
  cabinetryCategoryController.createCabinetryCategory,
);

router.get(
  '/',
  auth('common'),
  cabinetryCategoryController.getAllCabinetryCategories,
);

router.get(
  '/:id',
  auth('common'),
  cabinetryCategoryController.getSingleCabinetryCategory,
);

router.patch(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(CabinetryCategoryValidation.updateCategoryValidationSchema),
  cabinetryCategoryController.updateCabinetryCategory,
);

router.delete(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  cabinetryCategoryController.deleteCabinetryCategory,
);

export const cabinetryCategoryRoutes = router;
