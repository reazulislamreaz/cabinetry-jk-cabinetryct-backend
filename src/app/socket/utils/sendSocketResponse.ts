import { Server } from 'socket.io';
import { emitError } from './eventEmmiter';

type TSocketResponse<T> = {
  statusCode: number;
  success: boolean;
  message?: string;
  data?: T;
  meta?: {
    page: number;
    limit: number;
    totalResult: number;
    totalPages: number;
  };
};

export const sendSocketResponse = <T>(
  callback: Function | undefined,
  data: TSocketResponse<T>,
  io?: Server,
  userId?: string,
  eventName?: string,
) => {
  const response: {
    success: boolean;
    statusCode: number;
    message?: string;
    data?: T;
    meta?: {
      page: number;
      limit: number;
      totalResult: number;
      totalPages: number;
    };
    timestamp: string;
  } = {
    success: data.success,
    statusCode: data.statusCode,
    message: data.message,
    timestamp: new Date().toISOString(),
  };

  if (data.data !== undefined) {
    response.data = data.data;
  }

  if (data.meta) {
    response.meta = data.meta;
  }

  if (callback && typeof callback === 'function') {
    callback(response);
  } else if (io && userId && eventName) {
    // If no callback but we have socket parameters, emit the error
    emitError(io, userId, eventName, response.message || 'Error occurred', response.statusCode);
  }
};

export default sendSocketResponse;