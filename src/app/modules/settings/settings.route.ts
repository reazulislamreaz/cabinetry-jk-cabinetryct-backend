import express from 'express';
import { settingsController } from './settings.controller';
import validateRequest from '../../middlewares/validateRequest';
import { settingsValidation } from './settings.validation';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';

const router = express.Router();

// Create or update settings - Only Super Admin
router.post(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  validateRequest(settingsValidation.createOrUpdateSettingsValidation),
  settingsController.createOrUpdateSettings,
);

// Get all settings - Only Super Admin
router.get(
  '/all',
  settingsController.getAllSettings,
);

// Get settings by type - Public (no auth required)
router.get(
  '/:type',
  settingsController.getSettingsByType,
);

export const settingsRoutes = router;
