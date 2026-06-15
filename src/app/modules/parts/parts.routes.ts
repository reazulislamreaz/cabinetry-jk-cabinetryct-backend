import express from 'express';
import { partsController } from './parts.controller';
import validateRequest from '../../middlewares/validateRequest';
import { partsValidation } from './parts.validation';
import auth from '../../middlewares/auth';
import { UserRole } from '../user/user.interface';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import convertHeicToPngMiddleware from '../../middlewares/convertHeicToPngMiddleware';
const router = express.Router();
export const UPLOADS_FOLDER_PARTS = 'uploads/parts';
const upload = fileUploadHandler(UPLOADS_FOLDER_PARTS);

router.post(
  '/',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'images', maxCount: 10 }
  ]),
  convertHeicToPngMiddleware(UPLOADS_FOLDER_PARTS),
  validateRequest(partsValidation.createPartsValidation),
  partsController.createParts,
);

router.get('/', auth('common'), partsController.getAllPartsPublic);

router.get('/slug/:slug', partsController.getPartsBySlug);

router.get('/:id', partsController.getSingleParts);

router.patch(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  upload.fields([
    { name: 'mainImage', maxCount: 1 },
    { name: 'images', maxCount: 4 }
  ]), // Support up to 5 total images (1 main + 4 additional)
  validateRequest(partsValidation.updatePartsValidation),
  partsController.updateParts,
);

router.delete(
  '/:id',
  auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
  partsController.deleteParts,
);

export const partsRoutes = router;
