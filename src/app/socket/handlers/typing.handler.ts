import { Server } from 'socket.io';
import * as colors from 'colors';
import { logger } from '../../../logger';
import { CustomSocket } from '../socket.interface';
import { SOCKET_EVENTS } from '../constants/events';

// =====================================================
// TYPE DEFINITIONS
// =====================================================
interface TypingData {
  receiverId: string;
  chatId?: string;
}

// Store for typing timeouts to prevent memory leaks
const typingTimeouts = new Map<string, NodeJS.Timeout>();

/**
 * Generate a unique key for typing timeout
 */
const getTypingKey = (userId: string, receiverId: string): string => {
  return `typing_${userId}_${receiverId}`;
};

/**
 * Clear typing timeout
 */
const clearTypingTimeout = (key: string): void => {
  const timeout = typingTimeouts.get(key);
  if (timeout) {
    clearTimeout(timeout);
    typingTimeouts.delete(key);
  }
};

/**
 * Clear all typing timeouts for a user (call on disconnect)
 */
export const clearUserTypingTimeouts = (userId: string): void => {
  const keysToDelete: string[] = [];

  for (const key of typingTimeouts.keys()) {
    if (key.startsWith(`typing_${userId}_`)) {
      keysToDelete.push(key);
    }
  }

  keysToDelete.forEach(key => {
    clearTypingTimeout(key);
  });

  logger.info(colors.cyan(`🧹 Cleared ${keysToDelete.length} typing timeouts for user ${userId}`));
};

/**
 * Handle typing start event
 */
export const handleTypingStart = (
  io: Server,
  socket: CustomSocket,
  data: TypingData,
): void => {
  const userId = socket.userId;

  if (!userId || !data?.receiverId) {
    return;
  }

  const { receiverId, chatId } = data;

  // Emit typing indicator to receiver
  io.to(receiverId).emit(SOCKET_EVENTS.USER_TYPING, {
    userId,
    receiverId,
    chatId,
    isTyping: true,
    timestamp: new Date(),
  });

  logger.info(
    colors.cyan(`⌨️ User ${userId} started typing to ${receiverId}`),
  );
};

/**
 * Handle typing stop event
 */
export const handleTypingStop = (
  io: Server,
  socket: CustomSocket,
  data: TypingData,
): void => {
  const userId = socket.userId;

  if (!userId || !data?.receiverId) {
    return;
  }

  const { receiverId, chatId } = data;
  const typingKey = getTypingKey(userId, receiverId);

  // Clear any existing timeout
  clearTypingTimeout(typingKey);

  // Emit typing stop to receiver
  io.to(receiverId).emit(SOCKET_EVENTS.USER_TYPING, {
    userId,
    receiverId,
    chatId,
    isTyping: false,
    timestamp: new Date(),
  });

  logger.info(
    colors.cyan(`⌨️ User ${userId} stopped typing to ${receiverId}`),
  );
};

/**
 * Handle typing with auto-stop (debounced)
 * Automatically stops typing indicator after timeout if no new typing event
 */
export const handleTypingWithDebounce = (
  io: Server,
  socket: CustomSocket,
  data: TypingData,
): void => {
  const userId = socket.userId;

  if (!userId || !data?.receiverId) {
    return;
  }

  const { receiverId, chatId } = data;
  const typingKey = getTypingKey(userId, receiverId);

  // Clear any existing timeout
  clearTypingTimeout(typingKey);

  // Emit typing start
  io.to(receiverId).emit(SOCKET_EVENTS.USER_TYPING, {
    userId,
    receiverId,
    chatId,
    isTyping: true,
    timestamp: new Date(),
  });

  // Set timeout to automatically stop typing after 3 seconds
  const timeout = setTimeout(() => {
    io.to(receiverId).emit(SOCKET_EVENTS.USER_TYPING, {
      userId,
      receiverId,
      chatId,
      isTyping: false,
      timestamp: new Date(),
    });

    typingTimeouts.delete(typingKey);

    logger.info(
      colors.cyan(`⌨️ User ${userId} typing auto-stopped to ${receiverId}`),
    );
  }, 3000);

  typingTimeouts.set(typingKey, timeout);

  logger.info(
    colors.cyan(`⌨️ User ${userId} typing (debounced) to ${receiverId}`),
  );
};

/**
 * Handle user disconnect - clean up all typing indicators
 */
export const handleTypingDisconnect = (
  io: Server,
  socket: CustomSocket,
): void => {
  const userId = socket.userId;

  if (!userId) {
    return;
  }

  // Clear all typing timeouts for this user
  clearUserTypingTimeouts(userId);

  // Note: We don't broadcast typing stop to all users on disconnect
  // because we don't know who the user was typing to
  // The frontend should handle this based on user:offline event
};

/**
 * Get typing status for debugging
 */
export const getTypingStatus = (): { activeTypingCount: number; keys: string[] } => {
  return {
    activeTypingCount: typingTimeouts.size,
    keys: Array.from(typingTimeouts.keys()),
  };
};
