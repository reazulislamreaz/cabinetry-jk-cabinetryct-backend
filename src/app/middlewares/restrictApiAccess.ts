import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../../logger'; // Adjust path as needed

export const restrictApiAccess = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // Public routes that don't need restriction
  const publicPaths = ['/health', '/uploads', '/webhook', '/public'];
  const isPublicPath = publicPaths.some((path) => req.path.startsWith(path));

  if (isPublicPath) {
    return next();
  }

  // Skip restriction in development
  if (config.environment !== 'production') {
    return next();
  }

  // Get allowed origins based on environment
  const allowedOrigins =
    config.environment === 'production'
      ? config.cors.allowedOrigins
      : config.cors.developmentOrigins;

  // Helper function to normalize URLs
  const normalizeUrl = (url: string | undefined): string => {
    if (!url) return '';
    try {
      // Remove protocol, trailing slash, query params
      return url
        .toLowerCase()
        .replace(/^https?:\/\//, '')
        .split('?')[0]
        .split('#')[0]
        .replace(/\/$/, '');
    } catch (e) {
      return '';
    }
  };

  // Get and normalize origin and referer
  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const host = req.headers.host;

  const normalizedOrigin = normalizeUrl(origin);
  const normalizedReferer = normalizeUrl(referer);

  // Normalize allowed origins
  const normalizedAllowedOrigins = allowedOrigins.map((allowed: string) =>
    normalizeUrl(allowed),
  );

  // Check if request is from allowed origin
  const isAllowed =
    !origin || // Allow requests with no origin (server-to-server, mobile apps)
    normalizedAllowedOrigins.includes(normalizedOrigin) ||
    normalizedAllowedOrigins.includes(normalizedReferer) ||
    normalizedAllowedOrigins.some(
      (allowed) =>
        normalizedOrigin.includes(allowed) ||
        normalizedReferer.includes(allowed),
    );

  if (!isAllowed) {
    logger.warn('API Access Denied', {
      origin,
      referer,
      host,
      path: req.path,
      method: req.method,
      ip: req.ip,
    });

    return res.status(403).json({
      success: false,
      statusCode: 403,
      message: 'Access denied: Domain not authorized',
      timestamp: new Date().toISOString(),
    });
  }

  next();
};
