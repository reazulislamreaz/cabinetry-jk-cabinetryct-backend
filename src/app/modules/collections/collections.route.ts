import express from 'express';
import auth from '../../middlewares/auth';
import convertHeicToPngMiddleware from '../../middlewares/convertHeicToPngMiddleware';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import validateRequest from '../../middlewares/validateRequest';
import { UserRole } from '../user/user.interface';
import { collectionController } from './collections.controller';
import { CollectionValidation } from './collections.validation';
export const UPLOADS_COLLECTION_FOLDER = 'uploads/collections';
const upload = fileUploadHandler(UPLOADS_COLLECTION_FOLDER);

const router = express.Router();


router.get(
  '/slug/:slug',
  collectionController.getCollectionBySlug,
);

router
  .route('/')
  .post(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    upload.fields([
      { name: 'mainImage', maxCount: 1 },
      { name: 'images', maxCount: 14 }
    ]),
    convertHeicToPngMiddleware(UPLOADS_COLLECTION_FOLDER),
    validateRequest(CollectionValidation.createCollectionValidationSchema),
    collectionController.createCollection,
  )
  .get(collectionController.getAllCollections);

router
  .route('/:id')
  .get(auth('common'), collectionController.getSingleCollection)
  .patch(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    upload.fields([
      { name: 'mainImage', maxCount: 1 },
      { name: 'images', maxCount: 9 }
    ]),
    convertHeicToPngMiddleware(UPLOADS_COLLECTION_FOLDER),
    validateRequest(CollectionValidation.createCollectionValidationSchema),
    collectionController.updateCollection,
  )
  .delete(
    auth(UserRole.Super_Admin, UserRole.Admin, UserRole.Supporting_Admin),
    collectionController.deleteCollection,
  );
export const collectionRoutes = router;
