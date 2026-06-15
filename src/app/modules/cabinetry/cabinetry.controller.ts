import { Request, Response, Express } from 'express';
import httpStatus from 'http-status';
import pick from '../../helper/pick';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { CabinetryService } from './cabinetry.service';
import { CabinetryModel } from './cabinetry.model';
import { s3Services } from '../../aws/s3Service';
import { UPLOADS_CABINETRY_FOLDER } from './cabinetry.route';
import AppError from '../../errors/AppError';

const createCabinetry = catchAsync(async (req: Request, res: Response) => {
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
      UPLOADS_CABINETRY_FOLDER,
    );
    payload.mainImage = mainImageUrl;
  }

  const result = await CabinetryService.createCabinetryIntoDB(
    payload,
    imageFiles,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetry created successfully',
    data: result,
  });
});

// Public endpoint - can filter by query params
const getAllCabinetries = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['cabinetryCategoryId', 'searchTerm']);
  const result = await CabinetryService.getAllCabinetries(filters);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetries retrieved successfully',
    data: result,
  });
});

// Get single cabinetry
const getSingleCabinetry = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const result = await CabinetryService.getSingleCabinetryFromDB(id);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetry retrieved successfully',
    data: result,
  });
});

const getSingleCabinetryByStockItemFromDB = catchAsync(
  async (req: Request, res: Response) => {
    const { id: cabinetryId } = req.params;
    const result =
      await CabinetryService.getSingleCabinetryByStockItemFromDB(cabinetryId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Cabinetry retrieved successfully',
      data: result,
    });
  },
);

const updateCabinetry = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;

  const cabinetry = await CabinetryModel.findOne({
    _id: id,
    isDeleted: false,
  });
  if (!cabinetry) {
    throw new AppError(httpStatus.NOT_FOUND, 'Cabinetry not found');
  }
  let exstingImages = [...(cabinetry?.images || [])];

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
      UPLOADS_CABINETRY_FOLDER,
    );
    exstingImages = [...exstingImages, ...newImageUrls];
  }

  // Handle main image upload
  let mainImageUrl = cabinetry?.mainImage; // Keep existing main image by default
  if (mainImageFile) {
    // If a new main image is uploaded, upload it and use its URL
    mainImageUrl = await s3Services.uploadSingleFileToS3(
      mainImageFile,
      UPLOADS_CABINETRY_FOLDER,
    );

    // Delete the old main image if it exists
    if (cabinetry?.mainImage) {
      await s3Services.deleteFileFromS3(cabinetry?.mainImage);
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
    mainImage: mainImageUrl, // Use the main image URL that was determined
  };

  const result = await CabinetryService.updateCabinetryIntoDB(id, payload);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetry updated successfully',
    data: result,
  });
});

const deleteCabinetry = catchAsync(async (req: Request, res: Response) => {
  const { id } = req.params;
  const { userId } = req.user;

  const result = await CabinetryService.deleteCabinetryFromDB(id, userId);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetry deleted successfully',
    data: result,
  });
});

const getCabinetryBySlug = catchAsync(async (req: Request, res: Response) => {
  const { slug } = req.params;

  const result = await CabinetryService.getCabinetryBySlugFromDB(slug);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Cabinetry retrieved successfully',
    data: result,
  });
});

export const cabinetryController = {
  createCabinetry,
  getAllCabinetries,
  getSingleCabinetry,
  getSingleCabinetryByStockItemFromDB,
  updateCabinetry,
  deleteCabinetry,
  getCabinetryBySlug,
};
