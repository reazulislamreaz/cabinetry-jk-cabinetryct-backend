import express from 'express';
import { cabinetryController } from './cabinetry.controller';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
import { CabinetryValidation } from './cabinetry.validation';
import { UserRole } from '../user/user.interface';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import convertHeicToPngMiddleware from '../../middlewares/convertHeicToPngMiddleware';
export const UPLOADS_CABINETRY_FOLDER = 'uploads/cabinetry';
const upload = fileUploadHandler(UPLOADS_CABINETRY_FOLDER);

const router = express.Router();

router.get(
  '/get-cabinetry-by-stock-item/:id',
  cabinetryController.getSingleCabinetryByStockItemFromDB,
);

router.get('/slug/:slug', cabinetryController.getCabinetryBySlug);

router
  .route('/')
  .post(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    upload.fields([
      { name: 'mainImage', maxCount: 1 },
      { name: 'images', maxCount: 15 },
    ]),
    convertHeicToPngMiddleware(UPLOADS_CABINETRY_FOLDER),
    validateRequest(CabinetryValidation.createCabinetryValidationSchema),
    cabinetryController.createCabinetry,
  )
  .get(cabinetryController.getAllCabinetries);

router
  .route('/:id')
  .get(auth('common'), cabinetryController.getSingleCabinetry)
  .patch(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    upload.fields([
      { name: 'mainImage', maxCount: 1 },
      { name: 'images', maxCount: 9 },
    ]),
    convertHeicToPngMiddleware(UPLOADS_CABINETRY_FOLDER),
    validateRequest(CabinetryValidation.updateCabinetryValidationSchema),
    cabinetryController.updateCabinetry,
  )
  .delete(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    cabinetryController.deleteCabinetry,
  );
export const cabinetryRoutes = router;
