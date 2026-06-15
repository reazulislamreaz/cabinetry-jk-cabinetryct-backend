import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authValidations } from './auth.validation';
import auth from '../../middlewares/auth';
import validateRequest from '../../middlewares/validateRequest';
const router = Router();

router.post(
  '/register',
  validateRequest(authValidations.register),
  AuthController.register,
);

router.post(
  '/login',
  validateRequest(authValidations.login),
  AuthController.login,
);

router.post(
  '/verify-otp',
  validateRequest(authValidations.verifyOTP),
  AuthController.verifyOtp,
);

router.post(
  '/forgot-password',
  validateRequest(authValidations.forgotPassword),
  AuthController.forgotPassword,
);

router.post(
  '/resend-otp',
  validateRequest(authValidations.resendOtp),
  AuthController.resendOtp,
);

router.post(
  '/reset-password',
  validateRequest(authValidations.resetPassword),
  AuthController.resetPassword,
);

router.post(
  '/change-password',
  auth('common'),
  validateRequest(authValidations.changePassword),
  AuthController.changePassword,
);

router.post(
  '/refresh-token',
  validateRequest(authValidations.refreshToken),
  AuthController.refreshToken,
);

router.patch(
  '/change-password',
  auth('common'),
  validateRequest(authValidations.changePassword),
  AuthController.changePassword,
);

router.post(
  '/logout',
  validateRequest(authValidations.logout),
  AuthController.logout,
);

export const authRoutes = router;
