/* eslint-disable no-unused-vars */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
// src/middlewares/globalErrorHandler.ts
import { ErrorRequestHandler } from 'express';
import handleDuplicateError from '../errors/handleDuplicateError';
import handleValidationError from '../errors/handleValidationError';
import handleZodError from '../errors/handleZodError';
import { config } from '../config';
import multer from 'multer';
import AppError, {
  AuthError,
  ExternalServiceError,
  RateLimitError,
} from '../errors/CommonError';
import { IErrorMessage } from '../../types/error';
import { errorLogger } from '../../logger';

const globalErrorHandler: ErrorRequestHandler = (error, req, res, next) => {
  let statusCode = 500;
  let message = 'Something went wrong';
  let errorMessages: IErrorMessage[] = [];

  // Handle specific error types
  if (error.name === 'ZodError') {
    const simplifiedError = handleZodError(error);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (error.name === 'ValidationError') {
    const simplifiedError = handleValidationError(error);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (
    error.name === 'DuplicateError' ||
    (error.name === 'MongoServerError' && error.code === 11000)
  ) {
    const simplifiedError = handleDuplicateError(error);
    statusCode = simplifiedError.statusCode;
    message = simplifiedError.message;
    errorMessages = simplifiedError.errorMessages;
  } else if (error.name === 'MongoServerError') {
    if (error.code === 121) {
      statusCode = 400;
      message = 'Document validation failed';
      errorMessages = [{ path: '', message }];
    } else {
      statusCode = 500;
      message = 'Database error';
      errorMessages = [{ path: '', message: error.message || message }];
    }
  } else if (error instanceof AuthError) {
    statusCode = error.code;
    message = error.message;
    errorMessages = [{ path: '', message: error.message }];
  } else if (error instanceof RateLimitError) {
    statusCode = error.code;
    message = error.message;
    errorMessages = [{ path: '', message: error.message }];
  } else if (error instanceof ExternalServiceError) {
    statusCode = error.code;
    message = error.message;
    errorMessages = [{ path: '', message: error.message }];
  } else if (error instanceof multer.MulterError) {
    // Enhanced Multer error handling with specific messages
    statusCode = 400;

    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        message = `File size exceeds the limit. Maximum allowed size is ${Math.floor(
          (error as any).limit / (1024 * 1024),
        )}MB`;
        errorMessages = [
          {
            path: 'file',
            message: `File "${
              error.field
            }" is too large. Max size: ${Math.floor(
              (error as any).limit / (1024 * 1024),
            )}MB`,
          },
        ];
        break;

      case 'LIMIT_FILE_COUNT':
        message = 'Too many files uploaded';
        errorMessages = [
          {
            path: 'files',
            message: `Maximum ${(error as any).limit} files allowed`,
          },
        ];
        break;

      case 'LIMIT_UNEXPECTED_FILE':
        message = 'Unexpected field in form data';
        errorMessages = [
          {
            path: error.field || 'file',
            message: `Unexpected field "${error.field}"`,
          },
        ];
        break;

      case 'LIMIT_PART_COUNT':
        message = 'Too many parts in multipart form';
        errorMessages = [{ path: 'form', message }];
        break;

      case 'LIMIT_FIELD_KEY':
        message = 'Field name too long';
        errorMessages = [{ path: 'field', message }];
        break;

      case 'LIMIT_FIELD_VALUE':
        message = 'Field value too long';
        errorMessages = [{ path: error.field || 'field', message }];
        break;

      case 'LIMIT_FIELD_COUNT':
        message = 'Too many fields';
        errorMessages = [{ path: 'form', message }];
        break;

      default:
        message = 'File upload error';
        errorMessages = [
          {
            path: 'file',
            message: error.message || 'Unknown file upload error',
          },
        ];
    }

    // Log multer error details for debugging
    errorLogger.error('Multer Error Details:', {
      code: error.code,
      field: error.field,
      message: error.message,
      limit: (error as any).limit,
    });
  } else if (error.message && error.message.includes('File type')) {
    // Handle file type validation errors from fileFilter
    statusCode = 400;
    message = error.message;
    errorMessages = [{ path: 'file', message: error.message }];

    errorLogger.error('File Type Validation Error:', {
      message: error.message,
      originalError: error,
    });
  } else if (error.message && error.message.includes('upload')) {
    // Handle S3 upload errors or other upload-related errors
    statusCode = 400;
    message = error.message || 'File upload failed';
    errorMessages = [{ path: 'file', message: error.message }];

    errorLogger.error('Upload Error Details:', {
      message: error.message,
      stack: error.stack,
    });
  } else if (error instanceof SyntaxError && error.message.includes('JSON')) {
    statusCode = 400;
    message = 'Invalid JSON format';
    errorMessages = [{ path: 'body', message }];
  } else if (
    error.name === 'MongoNetworkError' ||
    error.message.includes('ECONNREFUSED')
  ) {
    statusCode = 503;
    message = 'Database connection failed';
    errorMessages = [{ path: '', message }];
  } else if (
    error.message.includes('timeout') ||
    error.name === 'TimeoutError'
  ) {
    statusCode = 504;
    message = 'Request timed out';
    errorMessages = [{ path: '', message }];
  } else if (error instanceof AppError) {
    statusCode = error.code;
    message = error.message || 'Something went wrong';
    errorMessages = [
      {
        path: '',
        message: error.message,
      },
    ];
  } else if (error instanceof Error) {
    message = error.message || 'Internal Server Error';
    errorMessages = [{ path: '', message: error.message }];
  } else {
    errorLogger.error('Unknown error type:', error);
    message = 'Internal Server Error';
    errorMessages = [{ path: '', message }];
  }

  // Enhanced logging for development and production
  if (config.environment === 'development') {
    console.log('🚨 globalErrorHandler ~~', {
      statusCode,
      message,
      errorType: error.name || error.constructor.name,
      errorCode: (error as any).code,
      stack: error.stack,
    });
  } else {
    errorLogger.error('🚨 globalErrorHandler ~~', {
      statusCode,
      message,
      errorType: error.name || error.constructor.name,
      path: req.path,
      method: req.method,
    });
  }

  // Build error response
  const errorResponse: {
    success: boolean;
    statusCode: number;
    message: string;
    errors?: IErrorMessage[];
    stack?: string;
    timestamp: string;
  } = {
    success: false,
    statusCode,
    message,
    timestamp: new Date().toISOString(),
  };

  if (errorMessages.length > 0) {
    errorResponse.errors = errorMessages;
  }

  // Include stack trace in development mode
  if (config.environment === 'development' && error.stack) {
    errorResponse.stack = error.stack;
  }

  res.status(statusCode).json(errorResponse);
};

export default globalErrorHandler;
