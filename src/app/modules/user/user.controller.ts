import { Request, Response, Express } from 'express';
import { userService } from './user.service';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import httpStatus from 'http-status';
import { IUser, UserStatus } from './user.interface';
import pick from '../../helper/pick';
import { s3Services } from '../../aws/s3Service';
import { UPLOADS_USER_FOLDER } from './user.route';
import User from './user.model';
import ApiError from '../../errors/ApiError';

const createAdminOrSupportingAdmin = catchAsync(
  async (req: Request, res: Response) => {
    const result = await userService.createAdminOrSupportingAdmin(req.body);
    sendResponse<IUser>(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Admin or Supporting Admin created successfully',
      data: result,
    });
  },
);

const getAllAdminOrSupportingAdmins = catchAsync(
  async (req: Request, res: Response) => {
    const filters = pick(req.query, ['searchTerm', 'role']);
    const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);
    const result = await userService.getAllAdminOrSupportingAdmins(
      filters,
      options,
    );
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Admins and Supporting Admins retrieved successfully',
      meta: result.pagination,
      data: result.results,
    });
  },
);

const getSingleAdminOrSupportingAdmin = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.params;
    const result =
      await userService.getSingleAdminOrSupportingAdminFromDB(userId);
    sendResponse<IUser>(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Admin or Supporting Admin retrieved successfully',
      data: result,
    });
  },
);

const deleteAdminOrSupportingAdminFromDB = catchAsync(
  async (req: Request, res: Response) => {
    const { userId } = req.params;
    const result = await userService.deleteAdminOrSupportingAdminFromDB(userId);
    sendResponse(res, {
      statusCode: httpStatus.OK,
      success: true,
      message: 'Admin or Supporting Admin deleted successfully',
      data: result,
    });
  },
);
const getAllUsers = catchAsync(async (req: Request, res: Response) => {
  const filters = pick(req.query, ['status', 'searchTerm', 'role']);
  const options = pick(req.query, ['page', 'limit', 'sortBy', 'sortOrder']);
  const result = await userService.getAllUsersFromDB(filters, options);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Users retrieved successfully',
    meta: result.pagination,
    data: result.results,
  });
});

const getSingleUser = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const result = await userService.getSingleUserFromDB(userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User retrieved successfully',
    data: result,
  });
});

const verifyUser = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const result = await userService.verifyUserFromDB(userId, req.body);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User verified successfully',
    data: result,
  });
});
const rejectUserFromDB = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const result = await userService.rejectUserFromDB(userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User rejected successfully',
    data: result,
  });
});
const updateUserStatus = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.params;
  const { status } = req.body;
  const result = await userService.updateUserStatusFromDB(
    userId,
    status as UserStatus,
  );
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User status updated successfully',
    data: result,
  });
});

const INVALID_FILE_PLACEHOLDER = '[object File]';

const getUploadedFile = (
  files: { [fieldname: string]: Express.Multer.File[] } | undefined,
  fieldNames: string[],
): Express.Multer.File | undefined => {
  if (!files) return undefined;
  for (const fieldName of fieldNames) {
    const file = files[fieldName]?.[0];
    if (file) return file;
  }
  return undefined;
};

const sanitizeInvalidFileFields = (body: Record<string, unknown>) => {
  const fileFieldNames = [
    'businessDocument',
    'businessLicense',
    'driveingLicense',
    'drivingLicense',
    'salesTaxExemption',
  ];

  for (const fieldName of fileFieldNames) {
    if (body[fieldName] === INVALID_FILE_PLACEHOLDER) {
      delete body[fieldName];
    }
  }
};

const assertValidFileUploads = (
  body: Record<string, unknown>,
  files: { [fieldname: string]: Express.Multer.File[] } | undefined,
) => {
  const fileChecks = [
    {
      bodyFields: ['businessDocument', 'businessLicense', 'driveingLicense', 'drivingLicense'],
      fileFields: ['businessDocument', 'businessLicense', 'driveingLicense', 'drivingLicense'],
      label: 'Business document',
    },
    {
      bodyFields: ['salesTaxExemption'],
      fileFields: ['salesTaxExemption'],
      label: 'Sales tax exemption document',
    },
  ];

  for (const check of fileChecks) {
    const hasInvalidPlaceholder = check.bodyFields.some(
      (field) => body[field] === INVALID_FILE_PLACEHOLDER,
    );
    const hasUploadedFile = getUploadedFile(files, check.fileFields) !== undefined;

    if (hasInvalidPlaceholder && !hasUploadedFile) {
      throw new ApiError(
        httpStatus.BAD_REQUEST,
        `${check.label} must be uploaded as a file using multipart/form-data.`,
      );
    }
  }
};

const createUser = catchAsync(async (req: Request, res: Response) => {
  const files = req.files as { [fieldname: string]: Express.Multer.File[] };

  sanitizeInvalidFileFields(req.body);
  assertValidFileUploads(req.body, files);

  const businessDocumentFile = getUploadedFile(files, [
    'businessDocument',
    'businessLicense',
    'driveingLicense',
    'drivingLicense',
  ]);
  if (businessDocumentFile) {
    req.body.businessDocument = await s3Services.uploadSingleFileToS3(
      businessDocumentFile,
      UPLOADS_USER_FOLDER,
    );
  }

  const salesTaxExemptionFile = getUploadedFile(files, ['salesTaxExemption']);
  if (salesTaxExemptionFile) {
    req.body.salesTaxExemption = await s3Services.uploadSingleFileToS3(
      salesTaxExemptionFile,
      UPLOADS_USER_FOLDER,
    );
  }

  if (req.body.perMonthSpend !== undefined && req.body.perMonthSpend !== '') {
    req.body.perMonthSpend = Number(req.body.perMonthSpend);
  }

  await userService.createUser(req.body);

  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'User created successfully please wait for admin approval',
    data: null,
  });
});
const getMyProfile = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const result = await userService.getMyProfile(userId);
  sendResponse(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'My profile retrieved successfully',
    data: result,
  });
});

const updateMyProfile = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const file = req.file as Express.Multer.File;
  if (file) {
    const fileUrl = await s3Services.uploadSingleFileToS3(
      file,
      UPLOADS_USER_FOLDER,
    );
    req.body.profileImage = fileUrl;
  }
  const result = await userService.updateMyProfile(userId, req.body);
  sendResponse<IUser>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Profile updated successfully',
    data: result,
  });
});

const updateUserProfile = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const files = req.files as { [fieldname: string]: Express.Multer.File[] };
  const user = await User.findOne({ _id: userId, status: UserStatus.Verified });
  if (!user) {
    throw new ApiError(httpStatus.BAD_REQUEST, 'User not found');
  }
  if (files?.profileImage?.[0]) {
    const profileImageUrl = await s3Services.uploadSingleFileToS3(
      files.profileImage[0],
      UPLOADS_USER_FOLDER,
    );
    req.body.profileImage = profileImageUrl;

    //delete previous image
    if (user.profileImage) {
      await s3Services.deleteFileFromS3(user.profileImage);
    }
  }
  sanitizeInvalidFileFields(req.body);
  assertValidFileUploads(req.body, files);

  const businessDocumentFile = getUploadedFile(files, [
    'businessDocument',
    'businessLicense',
    'driveingLicense',
    'drivingLicense',
  ]);
  if (businessDocumentFile) {
    req.body.businessDocument = await s3Services.uploadSingleFileToS3(
      businessDocumentFile,
      UPLOADS_USER_FOLDER,
    );
    if (user.businessDocument) {
      await s3Services.deleteFileFromS3(user.businessDocument);
    }
  }

  const salesTaxExemptionFile = getUploadedFile(files, ['salesTaxExemption']);
  if (salesTaxExemptionFile) {
    req.body.salesTaxExemption = await s3Services.uploadSingleFileToS3(
      salesTaxExemptionFile,
      UPLOADS_USER_FOLDER,
    );
    if (user.salesTaxExemption) {
      await s3Services.deleteFileFromS3(user.salesTaxExemption);
    }
  }
  const result = await userService.updateMyProfile(userId, req.body);
  sendResponse<IUser>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Profile updated successfully',
    data: result,
  });
});

const deleteMyProfile = catchAsync(async (req: Request, res: Response) => {
  const { userId } = req.user;
  const result = await userService.deleteMyProfile(userId);
  sendResponse<IUser>(res, {
    statusCode: httpStatus.OK,
    success: true,
    message: 'Profile deleted successfully',
    data: result,
  });
});

export const userController = {
  createAdminOrSupportingAdmin,
  getAllAdminOrSupportingAdmins,
  getSingleAdminOrSupportingAdmin,
  deleteAdminOrSupportingAdminFromDB,
  getAllUsers,
  getSingleUser,
  verifyUser,
  rejectUserFromDB,
  updateUserStatus,
  createUser,
  getMyProfile,
  updateUserProfile,
  updateMyProfile,
  deleteMyProfile,
};
