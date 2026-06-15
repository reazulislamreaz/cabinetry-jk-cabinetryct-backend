import { Socket } from 'socket.io';
import * as colors from 'colors';
import { logger } from '../../../logger';

/**
 * Rate Limiter Configuration
 */
interface RateLimitConfig {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Max requests per window
}

// Rate limit configurations for different events
const RATE_LIMITS: Record<string, RateLimitConfig> = {
  'send-message': { windowMs: 1000, maxRequests: 100 }, // 100 messages per second (20x)
  'typing-start': { windowMs: 1000, maxRequests: 60 }, // 60 typing events per second (20x)
  'typing-stop': { windowMs: 1000, maxRequests: 60 },
  'add-reaction': { windowMs: 1000, maxRequests: 200 }, // 200 reactions per second (20x)
  'mark-seen': { windowMs: 1000, maxRequests: 400 }, // 400 mark seen per second (20x)
  default: { windowMs: 1000, maxRequests: 600 }, // Default: 600 requests per second (20x)
};

// Store for rate limiting data
const rateLimitStore = new Map<string, Map<string, number[]>>();

/**
 * Clean up old timestamps for a user
 */
const cleanupOldTimestamps = (
  timestamps: number[],
  windowMs: number,
): number[] => {
  const now = Date.now();
  return timestamps.filter((timestamp) => now - timestamp < windowMs);
};

/**
 * Check if request is rate limited
 */
export const isRateLimited = (
  userId: string,
  event: string,
): { limited: boolean; retryAfter?: number } => {
  const config = RATE_LIMITS[event] || RATE_LIMITS.default;
  const { windowMs, maxRequests } = config;

  // Get or create user's rate limit map
  if (!rateLimitStore.has(userId)) {
    rateLimitStore.set(userId, new Map());
  }

  const userLimits = rateLimitStore.get(userId)!;

  // Get or create timestamps for this event
  if (!userLimits.has(event)) {
    userLimits.set(event, []);
  }

  const timestamps = userLimits.get(event)!;
  const now = Date.now();

  // Clean up old timestamps
  const recentTimestamps = cleanupOldTimestamps(timestamps, windowMs);

  // Check if rate limited
  if (recentTimestamps.length >= maxRequests) {
    const oldestTimestamp = recentTimestamps[0];
    const retryAfter = Math.ceil((oldestTimestamp + windowMs - now) / 1000);

    logger.warn(
      colors.yellow(
        `⚠️ Rate limited: User ${userId} exceeded ${maxRequests} ${event} requests per ${windowMs}ms`,
      ),
    );

    return { limited: true, retryAfter };
  }

  // Add current timestamp
  recentTimestamps.push(now);
  userLimits.set(event, recentTimestamps);

  return { limited: false };
};

/**
 * Rate limiter middleware for socket events
 */
export const rateLimiterMiddleware = (
  socket: Socket,
  event: string,
  callback?: Function,
): boolean => {
  const userId = socket.userId;

  if (!userId) {
    return true; // Allow if no userId (will fail authentication anyway)
  }

  const { limited, retryAfter } = isRateLimited(userId, event);

  if (limited) {
    if (callback && typeof callback === 'function') {
      callback({
        success: false,
        statusCode: 429,
        message: `Too many requests. Please try again in ${retryAfter} seconds.`,
        retryAfter,
      });
    } else {
      socket.emit('rate-limited', {
        event,
        message: `Too many requests. Please try again in ${retryAfter} seconds.`,
        retryAfter,
      });
    }
    return false;
  }

  return true;
};

/**
 * Clear rate limit data for a user (call on disconnect)
 */
export const clearUserRateLimits = (userId: string): void => {
  rateLimitStore.delete(userId);
};

/**
 * Get current rate limit status for a user
 */
export const getRateLimitStatus = (
  userId: string,
  event: string,
): { remaining: number; resetIn: number } => {
  const config = RATE_LIMITS[event] || RATE_LIMITS.default;
  const { windowMs, maxRequests } = config;

  const userLimits = rateLimitStore.get(userId);
  if (!userLimits) {
    return { remaining: maxRequests, resetIn: 0 };
  }

  const timestamps = userLimits.get(event);
  if (!timestamps) {
    return { remaining: maxRequests, resetIn: 0 };
  }

  const recentTimestamps = cleanupOldTimestamps(timestamps, windowMs);
  const remaining = Math.max(0, maxRequests - recentTimestamps.length);

  let resetIn = 0;
  if (recentTimestamps.length > 0) {
    const oldestTimestamp = recentTimestamps[0];
    resetIn = Math.ceil((oldestTimestamp + windowMs - Date.now()) / 1000);
  }

  return { remaining, resetIn: Math.max(0, resetIn) };
};

/**
 * Periodic cleanup of stale rate limit data (call this every few minutes)
 */
export const cleanupStaleRateLimits = (): void => {
  const now = Date.now();
  const maxAge = 60000; // 1 minute

  for (const [userId, userLimits] of rateLimitStore.entries()) {
    let hasValidData = false;

    for (const [event, timestamps] of userLimits.entries()) {
      const config = RATE_LIMITS[event] || RATE_LIMITS.default;
      const recentTimestamps = timestamps.filter(
        (ts) => now - ts < Math.max(config.windowMs, maxAge),
      );

      if (recentTimestamps.length > 0) {
        userLimits.set(event, recentTimestamps);
        hasValidData = true;
      } else {
        userLimits.delete(event);
      }
    }

    if (!hasValidData) {
      rateLimitStore.delete(userId);
    }
  }
};

// Run cleanup every 5 minutes
setInterval(cleanupStaleRateLimits, 5 * 60 * 1000);
