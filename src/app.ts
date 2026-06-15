/* eslint-disable no-undef */
/* eslint-disable no-unused-vars */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express, { Application, Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import hpp from 'hpp';
import compression from 'compression';
import morgan from 'morgan';
import bodyParser from 'body-parser';
import path from 'path';
import { config } from './app/config';
import globalErrorHandler from './app/middlewares/globalErrorhandler';
import notFound from './app/middlewares/notFound';
import router from './app/routes';
import { setupSwagger } from './app/docs/swagger';
import { logger } from './logger';
// start of selection
// end of selection
const app: Application = express();

app.set('trust proxy', 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        scriptSrc: ["'self'"],
        imgSrc: ["'self'", 'data:', 'https:'],
      },
    },
    crossOriginEmbedderPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);

const corsOptions = {
  origin: (
    origin: string | undefined,
    callback: (err: Error | null, allow?: boolean) => void,
  ) => {
    if (!origin) return callback(null, true);

    const allowedOrigins =
      config.environment === 'production'
        ? config.cors.allowedOrigins
        : config.cors.developmentOrigins;
    if (allowedOrigins.includes('*')) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, false);
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'Accept',
    'Origin',
  ],
  exposedHeaders: ['Content-Range', 'X-Content-Range'],
  maxAge: 86400,
};

app.use(cors(corsOptions));

// 3. Rate Limiting -
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: config.environment === 'production' ? 2000 : 20000, // Limit each IP (20x)
  message: {
    success: false,
    statusCode: 429,
    message: 'Too many requests from this IP, please try again later.',
    timestamp: new Date().toISOString(),
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  skip: (req) => {
    // Skip rate limiting for health check
    return req.path === '/health';
  },
});

// Apply to all requests
app.use(limiter);

// Stricter rate limit for auth routes
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: config.environment === 'production' ? 100 : 1000, // Auth attempts per window (20x)
  message: {
    success: false,
    statusCode: 429,
    message:
      'Too many login attempts from this IP, please try again after 15 minutes.',
    timestamp: new Date().toISOString(),
  },
  skipSuccessfulRequests: true, // Don't count successful requests
});

app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1/auth/forgot-password', authLimiter);
app.use('/api/v1/auth/reset-password', authLimiter);

// 4. Data Sanitization - Prevent NoSQL injection
app.use(
  mongoSanitize({
    replaceWith: '_', // Replace prohibited characters with underscore
    onSanitize: ({ req, key }) => {
      logger.warn(`Sanitized request key: ${key}`);
    },
  }),
);

// 5. Prevent HTTP Parameter Pollution
app.use(
  hpp({
    whitelist: [
      'page',
      'limit',
      'sortBy',
      'sortOrder',
      'status',
      'role',
      'category',
    ], // Allow duplicate parameters for these fields
  }),
);

// 6. Compression - Compress response bodies
app.use(
  compression({
    level: 6, // Compression level (0-9)
    threshold: 1024, // Only compress responses larger than 1kb
    filter: (req, res) => {
      if (req.headers['x-no-compression']) {
        return false;
      }
      return compression.filter(req, res);
    },
  }),
);

// 7. HTTP Request Logging
if (config.environment === 'development') {
  app.use(morgan('dev')); // Colored, concise output
} else {
  // Production logging with Winston
  app.use(
    morgan('combined', {
      stream: {
        write: (message: string) => logger.info(message.trim()),
      },
      skip: (req) => req.path === '/health', // Skip health check logs
    }),
  );
}

// Middleware to parse JSON and handle raw body for Stripe webhook
app.use((req: Request, res: Response, next: NextFunction): void => {
  if (req.originalUrl === '/payment/webhook/stripe') {
    next();
  } else {
    express.json({ limit: '10mb' })(req, res, next);
  }
});

// URL-encoded body parser
app.use(
  bodyParser.urlencoded({
    extended: true,
    limit: '10mb',
    parameterLimit: 10000,
  }),
);

// Cookie parser middleware
app.use(cookieParser());

// ==================== ROUTES ====================

// Health check endpoint - No rate limiting
app.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Server is running successfully',
    environment: config.environment,
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API base route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to J-K Cabinetry API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    documentation: '/api/v1/docs',
  });
});

// API documentation (Swagger UI)
setupSwagger(app);

// Application routes
app.use('/api/v1', router);

app.use(
  '/uploads',
  (req, res, next) => {
    res.header('Access-Control-Allow-Origin', '*');
    res.header('Access-Control-Allow-Methods', 'GET');
    res.header('Cross-Origin-Resource-Policy', 'cross-origin');
    res.header('Cache-Control', 'public, max-age=31536000');
    next();
  },
  express.static(path.join(__dirname, '../uploads/'), {
    maxAge: '1y', // Browser cache
    etag: true,
    lastModified: true,
  }),
);

// Serve static assets
app.use(
  '/public',
  express.static(path.join(__dirname, '../public'), {
    maxAge: '1y',
    etag: true,
  }),
);

// Global error handler middleware
app.use(globalErrorHandler);

// Not found middleware - Must be last
app.use(notFound);

export default app;
