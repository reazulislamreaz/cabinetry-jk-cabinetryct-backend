import express from 'express';
import { userController } from './user.controller';
import validateRequest from '../../middlewares/validateRequest';
import { userValidation } from './user.validation';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import auth from '../../middlewares/auth';
import { USER_ROLE } from './user.constant';
const router = express.Router();

// Define the upload folder
export const UPLOADS_USER_FOLDER = 'uploads/users';
const upload = fileUploadHandler(UPLOADS_USER_FOLDER);

// Admin/Supporting Admin routes
router.post(
  '/admin-supporting-admin',
  auth(USER_ROLE.super_admin),
  validateRequest(userValidation.AdminCreateAdminSchema),
  userController.createAdminOrSupportingAdmin,
);

router.get(
  '/admin-supporting-admin',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.getAllAdminOrSupportingAdmins,
);

router.get(
  '/admin-supporting-admin/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.getSingleAdminOrSupportingAdmin,
);

router.delete(
  '/admin-supporting-admin/delete/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.deleteAdminOrSupportingAdminFromDB,
);

router.post(
  '/create-user',
  upload.fields([
    { name: 'businessDocument', maxCount: 1 },
    { name: 'businessLicense', maxCount: 1 },
    { name: 'driveingLicense', maxCount: 1 },
    { name: 'drivingLicense', maxCount: 1 },
    { name: 'salesTaxExemption', maxCount: 1 },
  ]),
  validateRequest(userValidation.CreateUserSchema),
  userController.createUser,
);
// Profile routes
router.get('/get-my-profile', auth('common'), userController.getMyProfile);

router.patch(
  '/update-my-profile',
  auth('common'),
  upload.single('profileImage'),
  userController.updateMyProfile,
);

router.patch(
  '/update-user-profile/',
  auth(USER_ROLE.admin, USER_ROLE.user, USER_ROLE.super_admin),
  upload.fields([
    { name: 'profileImage', maxCount: 1 },
    { name: 'businessDocument', maxCount: 1 },
    { name: 'businessLicense', maxCount: 1 },
    { name: 'driveingLicense', maxCount: 1 },
    { name: 'drivingLicense', maxCount: 1 },
    { name: 'salesTaxExemption', maxCount: 1 },
  ]),
  userController.updateUserProfile,
);

router.delete(
  '/delete-my-profile',
  auth(USER_ROLE.admin, USER_ROLE.user, USER_ROLE.super_admin),
  userController.deleteMyProfile,
);

// User routes
router.get(
  '/get-all-users',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.getAllUsers,
);

router.get(
  '/get-all-users/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.getSingleUser,
);

router.patch(
  '/get-all-users/status/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.updateUserStatus,
);

// User verification route
router.patch(
  '/get-all-users/verify/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.verifyUser,
);
// User rejection route
router.patch(
  '/get-all-users/reject/:userId',
  auth(USER_ROLE.super_admin, USER_ROLE.admin),
  userController.rejectUserFromDB,
);

export const userRoutes = router;
