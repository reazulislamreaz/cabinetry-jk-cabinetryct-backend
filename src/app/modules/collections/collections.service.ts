/* eslint-disable @typescript-eslint/no-explicit-any */
import httpStatus from 'http-status';
import mongoose from 'mongoose';
import { Express } from 'express';
import { s3Services } from '../../aws/s3Service';
import AppError from '../../errors/AppError';
import { ICollection, ICollectionRequest } from './collections.interface';
import { CollectionModel } from './collections.model';
import { UPLOADS_COLLECTION_FOLDER } from './collections.route';

const createCollectionIntoDB = async (
  payload: ICollectionRequest,
  imageFiles: Express.Multer.File[],
) => {
  try {
    //check same code exists
    const existingCollection = await CollectionModel.findOne({
      code: payload.code,
      isDeleted: false,
    });
    if (existingCollection) {
      throw new AppError(httpStatus.CONFLICT, 'Collection already exists');
    }

    let imageUrls: string[] = [];
    if (imageFiles.length > 0) {
      imageUrls = await s3Services.uploadFilesToS3(
        imageFiles,
        UPLOADS_COLLECTION_FOLDER,
      );
    }

    const newCollectionData = {
      ...payload,
      images: imageUrls,
      // mainImage is already handled in the controller and passed in payload
    };

    const result = await CollectionModel.create(newCollectionData);
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

// Get all collections with filters
const getAllCollections = async (filters: Record<string, any>) => {
  try {
    const matchQuery: Record<string, any> = { isDeleted: false };

    // Add search term for collections (OR condition)
    if (filters.searchTerm) {
      matchQuery.$or = [
        { code: { $regex: filters.searchTerm, $options: 'i' } },
        { color: { $regex: filters.searchTerm, $options: 'i' } },
        { description: { $regex: filters.searchTerm, $options: 'i' } },
      ];
    }

    // Get all collections
    const result = await CollectionModel.find(matchQuery);

    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const getSingleCollectionFromDB = async (id: string) => {
  try {
    const result = await CollectionModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Collection not found');
    }
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const updateCollectionIntoDB = async (
  id: string,
  payload: Partial<ICollection>,
) => {
  try {
    // Check if collection exists
    const collection = await CollectionModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!collection) {
      throw new AppError(httpStatus.NOT_FOUND, 'Collection not found');
    }

    // If mainImage is not provided but images exist, set the first image as mainImage
    if (!payload.mainImage && payload.images && payload.images.length > 0) {
      payload.mainImage = payload.images[0];
    }

    Object.assign(collection, payload);
    const result = await collection.save();
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const deleteCollectionFromDB = async (id: string, userId: string) => {
  try {
    // Check if collection exists
    const collection = await CollectionModel.findOne({
      _id: id,
      isDeleted: false,
    });
    if (!collection) {
      throw new AppError(httpStatus.NOT_FOUND, 'Collection not found');
    }

    const result = await CollectionModel.findByIdAndUpdate(
      id,
      {
        isDeleted: true,
        deletedBy: new mongoose.Types.ObjectId(userId),
      },
      {
        new: true,
      },
    );
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

const getCollectionBySlugFromDB = async (slug: string) => {
  try {
    const result = await CollectionModel.findOne({
      slug: slug,
      isDeleted: false,
    });
    if (!result) {
      throw new AppError(httpStatus.NOT_FOUND, 'Collection not found');
    }
    return result;
  } catch (error) {
    const err = error as Error;
    throw new AppError(httpStatus.BAD_REQUEST, err?.message);
  }
};

export const CollectionService = {
  createCollectionIntoDB,
  getAllCollections,
  getSingleCollectionFromDB,
  updateCollectionIntoDB,
  deleteCollectionFromDB,
  getCollectionBySlugFromDB,
};
