import { Response } from 'express';

type TResponse<T> = {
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

const sendResponse = <T>(res: Response, data: TResponse<T>) => {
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

  res.status(data.statusCode).json(response);
};

export default sendResponse;
