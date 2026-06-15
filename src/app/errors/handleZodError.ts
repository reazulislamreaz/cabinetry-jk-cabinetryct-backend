import { ZodError } from 'zod';
import { IErrorMessage } from '../../types/error';

const handleZodError = (error: ZodError) => {
  const errorMessages: IErrorMessage[] = error.errors.map((el) => {
    return {
      path: el.path[el.path.length - 1],
      message: el.message,
    };
  });

  // Extract all messages and join with comma for specific error details
  const message = errorMessages.map((err) => err.message).join(', ');

  const statusCode = 400;
  return {
    statusCode,
    message,
    errorMessages,
  };
};

export default handleZodError;
