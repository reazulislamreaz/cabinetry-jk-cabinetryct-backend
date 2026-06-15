import { Request, Response } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { SettingsService } from './settings.service';
import { SettingsType } from './settings.interface';

/**
 * Create or update settings (POST)
 * If settings for the type exists, update it. Otherwise, create new.
 */
const createOrUpdateSettings = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.user;
    const result = await SettingsService.createOrUpdateSettingsIntoDB(
      userId,
      req.body,
    );

    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Settings saved successfully',
      data: result,
    });
  },
);

/**
 * Get settings by type (GET)
 * Type can be: aboutUs, privacyPolicy, termsConditions
 */
const getSettingsByType = catchAsync(async (req: Request, res: Response) => {
  const { type } = req.params;

  // Validate type
  if (!Object.values(SettingsType).includes(type as SettingsType)) {
    sendResponse(res, {
      statusCode: httpStatus.BAD_REQUEST,
      success: false,
      message: 'Invalid settings type',
      data: null,
    });
    return;
  }

  const result = await SettingsService.getSettingsByTypeFromDB(
    type as SettingsType,
  );

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Settings retrieved successfully',
    data: result,
  });
});

/**
 * Get all settings
 */
const getAllSettings = catchAsync(async (req: Request, res: Response) => {
  const result = await SettingsService.getAllSettingsFromDB();

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'All settings retrieved successfully',
    data: result,
  });
});

export const settingsController = {
  createOrUpdateSettings,
  getSettingsByType,
  getAllSettings,
};
