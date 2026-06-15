import { Error } from 'mongoose';
import { IErrorMessage } from '../../types/error';

const handleValidationError = (error: Error.ValidationError) => {
  const errorMessages: IErrorMessage[] = Object.values(error.errors).map(
    (el: Error.ValidatorError | Error.CastError) => {
      return {
        path: el.path,
        message: el.message,
      };
    },
  );

  // Extract all messages and join with comma for specific error details
  const message = errorMessages.map((err) => err.message).join(', ');

  const statusCode = 400;
  return {
    statusCode,
    message,
    errorMessages,
  };
};

export default handleValidationError;
