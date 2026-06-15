import { Request, Response, Express } from 'express';
import httpStatus from 'http-status';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { PartsService } from './parts.service';
import pick from '../../helper/pick';
import { PartsModel } from './parts.model';
import { s3Services } from '../../aws/s3Service';
import { UPLOADS_FOLDER_PARTS } from './parts.routes';
import AppError from '../../errors/AppError';

const createParts = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;

  // Handle files from different fields
  const mainImageFile =
    (req.files as { [fieldname: string]: Express.Multer.File[] })
      ?.mainImage?.[0] || null;
  const imageFiles =
    (req.files as { [fieldname: string]: Express.Multer.File[] })?.images || [];

  // Handle file uploads if images are provided
  const payload = req.body;

  // If a specific main image was uploaded, add it to the payload
  if (mainImageFile) {
    // Upload main image to S3 and get URL
    const mainImageUrl = await s3Services.uploadSingleFileToS3(
      mainImageFile,
      UPLOADS_FOLDER_PARTS,
    );
    payload.mainImage = mainImageUrl;
  }

  if (imageFiles && Array.isArray(imageFiles) && imageFiles.length > 0) {
    const imageUrls = await s3Services.uploadFilesToS3(
      imageFiles,
      UPLOADS_FOLDER_PARTS,
    );
    // Add the image URLs to the payload
    if (payload.images && Array.isArray(payload.images)) {
      payload.images = [...payload.images, ...imageUrls];
    } else {
      payload.images = imageUrls;
    }
  }

  if (payload.price && typeof payload.price === 'string') {
    try {
      payload.price = JSON.parse(payload.price);
    } catch (error) {
      throw new AppError(httpStatus.BAD_REQUEST, 'Invalid price format');
    }
  }

  const result = await PartsService.createPartsIntoDB(userId, payload);

  sendResponse(res, {
    statusCode: httpStatus.CREATED,
    success: true,
    message: 'Part created successfully',
    data: result,
  });
});

const getAllPartsPublic = catchAsync(async (req: Request, res: Response) => {
  const { stockItemId } = req.query;
  const result = await PartsService.getAllPartsPublic(stockItemId as string);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Parts retrieved successfully',
    data: result,
  });
});

// Get all parts
const getAllParts = catchAsync(async (req: Request, res: Response) => {
  // Pick filters and options from query
  const filters = pick(req.query, [
    'searchTerm',
    'stockItemId',
    'stockItemTitel',
  ]);
  const options = pick(req.query, [
    'page',
    'limit',
    'sortBy',
    'sortOrder',
    'populate',
  ]);

  const result = await PartsService.getAllPartsFromDB(filters, options);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Parts retrieved successfully',
    meta: result.pagination,
    data: result.results,
  });
});

/**
 * Get single part by ID
 */
const getSingleParts = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await PartsService.getSinglePartsFromDB(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Part retrieved successfully',
    data: result,
  });
});

/**
 * Update part
 */
const updateParts = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const parts = await PartsModel.findOne({
    _id: id,
    isDeleted: false,
  });
  let exstingImages = [...(parts?.images || [])];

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
      UPLOADS_FOLDER_PARTS,
    );
    exstingImages = [...exstingImages, ...newImageUrls];
  }

  // Handle main image upload
  let mainImageUrl = parts?.mainImage; // Keep existing main image by default
  if (mainImageFile) {
    // If a new main image is uploaded, upload it and use its URL
    mainImageUrl = await s3Services.uploadSingleFileToS3(
      mainImageFile,
      UPLOADS_FOLDER_PARTS,
    );

    //delete existing main image
    if (parts?.mainImage) {
      await s3Services.deleteFileFromS3(parts.mainImage);
    }
  }

  // Handle deleted images
  if (req.body.deletedImages && req.body.deletedImages.length > 0) {
    exstingImages = exstingImages.filter(
      (image) => !req.body.deletedImages.includes(image),
    );
  }

  // Parse price from formData string to object
  const payload = {
    ...req.body,
    images: exstingImages,
    mainImage: mainImageUrl, // Use the main image URL that was determined
  };

  if (payload.price && typeof payload.price === 'string') {
    try {
      payload.price = JSON.parse(payload.price);
    } catch (error) {
      throw new Error('Invalid price format');
    }
  }

  const result = await PartsService.updatePartsInDB(id, payload);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Part updated successfully',
    data: result,
  });
});

const deleteParts = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const { id } = req.params;

  const result = await PartsService.deletePartsFromDB(userId, id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Part deleted successfully',
    data: result,
  });
});

const getPartsBySlug = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;

  const result = await PartsService.getPartsBySlugFromDB(slug);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Part retrieved successfully',
    data: result,
  });
});

export const partsController = {
  createParts,
  getAllParts,
  getAllPartsPublic,
  getSingleParts,
  updateParts,
  deleteParts,
  getPartsBySlug,
};
