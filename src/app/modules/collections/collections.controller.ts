import { Request, Response, Express } from 'express';
import httpStatus from 'http-status';
import { s3Services } from '../../aws/s3Service';
import AppError from '../../errors/AppError';
import pick from '../../helper/pick';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { CollectionModel } from './collections.model';
import { UPLOADS_COLLECTION_FOLDER } from './collections.route';
import { CollectionService } from './collections.service';

const createCollection = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;

  // Handle files from different fields
  const mainImageFile =
    (req.files as { [fieldname: string]: Express.Multer.File[] })
      ?.mainImage?.[0] || null;

  const imageFiles =
    (req.files as { [fieldname: string]: Express.Multer.File[] })?.images || [];

  // Set createdBy from user
  const payload = {
    ...req.body,
    createdBy: userId,
  };

  // If a specific main image was uploaded, add it to the payload
  if (mainImageFile) {
    // Upload main image to S3 and get URL
    const mainImageUrl = await s3Services.uploadSingleFileToS3(
      mainImageFile,
      UPLOADS_COLLECTION_FOLDER,
    );
    payload.mainImage = mainImageUrl;
  }

  const result = await CollectionService.createCollectionIntoDB(
    payload,
    imageFiles,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collection created successfully',
    data: result,
  });
});

// Public endpoint - can filter by query params
const getAllCollections = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['searchTerm']);
  const result = await CollectionService.getAllCollections(filters);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collections retrieved successfully',
    data: result,
  });
});

// Get single collection
const getSingleCollection = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await CollectionService.getSingleCollectionFromDB(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collection retrieved successfully',
    data: result,
  });
});

const updateCollection = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const collection = await CollectionModel.findOne({
    _id: id,
    isDeleted: false,
  });
  if (!collection) {
    throw new AppError(httpStatus.NOT_FOUND, 'Collection not found');
  }
  let exstingImages = [...(collection?.images || [])];

  // Handle files from different fields
  const mainImageFile =
    (req.files as { [fieldname: string]: Express.Multer.File[] })
      ?.mainImage?.[0] || null;

  const imageFiles =
    (req.files as { [fieldname: string]: Express.Multer.File[] })?.images || [];

  // Upload new images if any
  if (imageFiles && imageFiles.length > 0) {
    const newImageUrls = await s3Services.uploadFilesToS3(
      imageFiles,
      UPLOADS_COLLECTION_FOLDER,
    );
    exstingImages = [...exstingImages, ...newImageUrls];
  }

  // Handle main image upload
  let mainImageUrl = collection?.mainImage; // Keep existing main image by default
  if (mainImageFile) {
    // If a new main image is uploaded, upload it and use its URL
    mainImageUrl = await s3Services.uploadSingleFileToS3(
      mainImageFile,
      UPLOADS_COLLECTION_FOLDER,
    );
    // Delete the old main image if it exists
    if (collection?.mainImage) {
      await s3Services.deleteFileFromS3(collection?.mainImage);
    }
  }

  // Handle deleted images
  if (req.body.deletedImages && typeof req.body.deletedImages === 'string') {
    const parsedDeletedImages = JSON.parse(req.body.deletedImages);
    exstingImages = exstingImages.filter(
      (image) => !parsedDeletedImages.includes(image),
    );
    await s3Services.deleteMultipleFilesFromS3(parsedDeletedImages);
  }
  delete req.body.deletedImages;

  // Add payload
  const payload = {
    ...req.body,
    images: exstingImages,
    mainImage: mainImageUrl,
  };

  const result = await CollectionService.updateCollectionIntoDB(id, payload);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collection updated successfully',
    data: result,
  });
});

const deleteCollection = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { userId } = req.user;

  const result = await CollectionService.deleteCollectionFromDB(id, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collection deleted successfully',
    data: result,
  });
});

const getCollectionBySlug = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;

  const result = await CollectionService.getCollectionBySlugFromDB(slug);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Collection retrieved successfully',
    data: result,
  });
});

export const collectionController = {
  createCollection,
  getAllCollections,
  getSingleCollection,
  updateCollection,
  deleteCollection,
  getCollectionBySlug,
};
