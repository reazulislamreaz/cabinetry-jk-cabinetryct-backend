import dotenv from 'dotenv';
dotenv.config();

const parseOrigins = (envVar?: string): string[] => {
  if (!envVar) return [];
  return envVar
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0); // empty string remove
};

export const config = {
  environment: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 8083,
  socketPort: Number(process.env.SOCKET_PORT) || 8082,

  database: {
    mongoUrl: process.env.MONGODB_URL || 'mongodb://localhost:27017/jkc-db',
  },

  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || 'default-access-secret',
    refreshSecret: process.env.JWT_REFRESH_SECRET || 'default-refresh-secret',
    accessExpiration: process.env.JWT_ACCESS_EXPIRATION_TIME || '5d',
    refreshExpiration: process.env.JWT_REFRESH_EXPIRATION_TIME || '365d',
  },

  token: {
    TokenSecret: process.env.TOKEN_SECRET || 'default-token-secret',
    verifyEmailTokenExpiration:
      process.env.VERIFY_EMAIL_TOKEN_EXPIRATION_TIME || '30m',
    resetPasswordTokenExpiration:
      process.env.RESET_PASSWORD_TOKEN_EXPIRATION_TIME || '30m',
  },

  auth: {
    maxLoginAttempts: Number(process.env.MAX_LOGIN_ATTEMPTS) || 5,
    lockTime: Number(process.env.LOCK_TIME) || 1,
  },

  otp: {
    otpExpiration: Number(process.env.VERIFY_EMAIL_OTP_EXPIRATION_TIME) || 30,
    maxOtpAttempts: Number(process.env.MAX_OTP_ATTEMPTS) || 5,
    attemptWindowMinutes: Number(process.env.ATTEMPT_WINDOW_MINUTES) || 3,
  },

  bcrypt: {
    saltRounds: Number(process.env.BCRYPT_SALT_ROUNDS) || 12,
  },

  smtp: {
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT) || 587,
    secure: false, // 587 uses STARTTLS
    username: process.env.SMTP_USERNAME || '',
    password: process.env.SMTP_PASSWORD || '',
    emailFrom: process.env.EMAIL_FROM || '',
  },

  client: {
    url: process.env.CLIENT_URL || 'http://localhost:3000',
  },

  backend: {
    ip: process.env.BACKEND_IP || '127.0.0.1',
  },

  aws: {
    accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
    secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
    region: process.env.AWS_REGION || 'us-east-1',
    bucketName: process.env.AWS_S3_BUCKET_NAME || '',
  },

  cors: {
    allowedOrigins: parseOrigins(process.env.ALLOWED_ORIGINS),
    developmentOrigins: parseOrigins(process.env.DEV_ALLOWED_ORIGINS),
  },

  socket: {
    allowedOrigins: parseOrigins(process.env.SOCKET_ALLOWED_ORIGINS),
    pingTimeout: Number(process.env.SOCKET_PING_TIMEOUT) || 60000,
    pingInterval: Number(process.env.SOCKET_PING_INTERVAL) || 25000,
  },

  googleMaps: {
    apiKey: process.env.GOOGLE_MAPS_API_KEY || '',
  },
};
