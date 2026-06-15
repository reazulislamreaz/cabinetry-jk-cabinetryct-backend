import path from 'path';
import DailyRotateFile from 'winston-daily-rotate-file';
import { createLogger, format, transports, Logger } from 'winston';
const { combine, timestamp, label, printf } = format;

const myFormat = printf((info) => {
  const date = new Date(info.timestamp as string);
  const hour = date.getHours();
  const minutes = date.getMinutes();
  const seconds = date.getSeconds();

  return `${date.toDateString()} ${hour}:${minutes}:${seconds} [${
    info.label
  }] ${info.level}: ${info.message}`;
});

// Base logger configuration
const baseConfig = {
  level: process.env.NODE_ENV === 'production' ? 'warn' : 'info',
  format: combine(label({ label: 'J-K-Cabinetry' }), timestamp(), myFormat),
};

// Production-optimized transports
const productionTransports = [
  new transports.Console({
    level: 'error', // Only log errors to console in production
  }),
  new DailyRotateFile({
    filename: path.join(
      process.cwd(),
      'winston',
      'success',
      '%DATE%-success.log',
    ),
    datePattern: 'DD-MM-YYYY',
    zippedArchive: true,
    maxSize: '5m', // Reduced from 10m
    maxFiles: '3d', // Reduced from 7d
    level: 'info',
  }),
];

// Development transports
const developmentTransports = [
  new transports.Console(),
  new DailyRotateFile({
    filename: path.join(
      process.cwd(),
      'winston',
      'success',
      '%DATE%-success.log',
    ),
    datePattern: 'DD-MM-YYYY',
    zippedArchive: true,
    maxSize: '2m', // Smaller for development
    maxFiles: '1d', // Only keep 1 day in development
  }),
];

const logger: Logger = createLogger({
  ...baseConfig,
  transports:
    process.env.NODE_ENV === 'production'
      ? productionTransports
      : developmentTransports,
});

const errorLogger: Logger = createLogger({
  level: 'error',
  format: combine(label({ label: 'J-K-Cabinetry' }), timestamp(), myFormat),
  transports: [
    new transports.Console(),
    new DailyRotateFile({
      filename: path.join(
        process.cwd(),
        'winston',
        'error',
        '%DATE%-error.log',
      ),
      datePattern: 'DD-MM-YYYY',
      zippedArchive: true,
      maxSize: '5m',
      maxFiles: '7d',
    }),
  ],
});

export { errorLogger, logger };
