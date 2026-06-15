import httpStatus from 'http-status';
import AppError from '../../errors/AppError';
import { ISettings, SettingsType } from './settings.interface';
import { SettingsModel } from './settings.model';
import { Types } from 'mongoose';

/**
 * Create or update settings by type
 * If settings exists, update it. Otherwise, create new.
 */
const createOrUpdateSettingsIntoDB = async (
  userId: string,
  payload: Partial<ISettings>,
) => {
  try {
    if (!payload.type) {
      throw new AppError(httpStatus.BAD_REQUEST, 'Settings type is required');
    }

    // Check if settings already exists for this type
    const existingSettings = await SettingsModel.findOne({
      type: payload.type,
    });

    if (existingSettings) {
      // Update existing settings
      const result = await SettingsModel.findByIdAndUpdate(
        existingSettings._id,
        {
          content: payload.content,
          updatedBy: new Types.ObjectId(userId),
        },
        {
          new: true,
          runValidators: true,
        },
      )
        .populate('createdBy', 'firstName lastName email')
        .populate('updatedBy', 'firstName lastName email');

      return result;
    }

    // Create new settings if doesn't exist
    const settingsData: Partial<ISettings> = {
      ...payload,
      createdBy: new Types.ObjectId(userId),
    };

    const result = await SettingsModel.create(settingsData);

    // Populate the result
    const populatedResult = await SettingsModel.findById(result._id).populate(
      'createdBy',
      'firstName lastName email',
    );

    return populatedResult;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to save settings',
    );
  }
};

/**
 * Get settings by type
 */
const getSettingsByTypeFromDB = async (type: SettingsType) => {
  try {
    const result = await SettingsModel.findOne({ type })
      .populate('createdBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email');

    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, `${type} settings not found`);
    }

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve settings',
    );
  }
};

/**
 * Get all settings
 */
const getAllSettingsFromDB = async () => {
  try {
    const result = await SettingsModel.find({})
      .populate('createdBy', 'firstName lastName email')
      .populate('updatedBy', 'firstName lastName email')
      .sort({ type: 1 });

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(
      httpStatus.BAD_REQUEST,
      err?.message || 'Failed to retrieve settings',
    );
  }
};

export const SettingsService = {
  createOrUpdateSettingsIntoDB,
  getSettingsByTypeFromDB,
  getAllSettingsFromDB,
};
