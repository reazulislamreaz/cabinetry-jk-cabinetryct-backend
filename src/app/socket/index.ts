import colors from 'colors';
import { Server, Socket } from 'socket.io';

// Import handlers
import {
  initializeConnectionMaps,
  handleConnection,
  handleDisconnection,
} from './managers/connection.manager';
import { setUserOnline, setUserOffline } from './managers/onlineStatus.manager';
import {
  getMessages,
  sendMessage,
  markSeen,
  deleteMessage,
  updateMessage,
  addReaction,
  removeReaction,
  searchMessages,
  getUnviewedMessageCount,
} from './handlers/message.handler';
import {
  handleTypingStart,
  handleTypingStop,
  handleTypingDisconnect,
} from './handlers/typing.handler';
import { getConversationList } from './handlers/conversation.handler';

// Import middlewares
import {
  rateLimiterMiddleware,
  clearUserRateLimits,
} from './middlewares/rateLimiter.middleware';

// Import utilities
import { TokenService } from '../modules/token/token.services';
import { config } from '../config';
import { TokenType } from '../modules/token/token.interface';
import User from '../modules/user/user.model';
import { UserStatus } from '../modules/user/user.interface';
import { logger } from '../../logger';
import { SOCKET_EVENTS } from './constants/events';

// =====================================================
// TYPE DEFINITIONS
// =====================================================
declare module 'socket.io' {
  interface Socket {
    userId?: string;
    userEmail?: string;
    userRole?: string;
    isAuthenticated?: boolean;
    lastSeen?: Date;
  }

  interface Server {
    onlineUsers: Set<string>;
    userSocketMap: Map<string, string>;
    socketUserMap: Map<string, string>;
    getOnlineUsers(): string[];
    isUserOnline?(userId: string): boolean;
  }
}

// =====================================================
// AUTHENTICATION MIDDLEWARE
// =====================================================
const setupAuthentication = (io: Server) => {
  io.use(async (socket: Socket, next) => {
    try {
      const token =
        socket.handshake.auth.token ||
        socket.handshake.headers?.authorization?.replace('Bearer ', '') ||
        socket.handshake.query?.token;

      if (!token) {
        logger.warn(colors.yellow(`⚠️ Socket connection attempt without token`));
        return next(new Error('Authentication token required'));
      }

      const verifiedUser = await TokenService.verifyToken(
        token as string,
        config.jwt.accessSecret,
        TokenType.ACCESS,
      );

      if (!verifiedUser) {
        logger.warn(colors.yellow(`⚠️ Invalid token provided for socket connection`));
        return next(new Error('Invalid authentication token'));
      }

      // Check user status
      const user = await User.findById(verifiedUser.userId);
      if (!user) {
        return next(new Error('User not found'));
      }

      if (user.status !== UserStatus.Verified) {
        return next(new Error('User account is not verified'));
      }

      // Attach user info to socket
      socket.userId = verifiedUser.userId;
      socket.userEmail = verifiedUser.email;
      socket.userRole = verifiedUser.role;
      socket.isAuthenticated = true;
      socket.data = {
        ...socket.data,
        user,
        userProfile: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          profileImage: user.profileImage,
          role: user.role,
        },
      };

      next();
    } catch (error) {
      const err = error as Error;
      logger.error(colors.red(`❌ Socket auth error: ${err?.message}`));
      next(new Error(err?.message || 'Authentication failed'));
    }
  });
};

// =====================================================
// RATE LIMITED EVENT HANDLER WRAPPER
// =====================================================
type SocketCallback = (response: any) => void;

const withRateLimit = (
  socket: Socket,
  eventName: string,
  handler: (data: any, callback?: SocketCallback) => void,
) => {
  return (data: any, callback?: SocketCallback) => {
    if (!rateLimiterMiddleware(socket, eventName, callback)) {
      return; // Rate limited
    }
    handler(data, callback);
  };
};

// =====================================================
// MAIN SOCKET SETUP
// =====================================================
const socket = (io: Server) => {
  // Initialize connection maps
  const connectionData = initializeConnectionMaps(io);

  // Add helper method to check if user is online
  io.isUserOnline = (userId: string) => connectionData.onlineUsers.has(userId);

  // Setup authentication middleware
  setupAuthentication(io);

  // Handle new connections
  io.on(SOCKET_EVENTS.CONNECTION, async (socket: Socket) => {
    if (!socket.userId) {
      logger.error(colors.red(`❌ Connection rejected: No user ID found`));
      socket.emit(SOCKET_EVENTS.AUTH_ERROR, {
        message: 'Authentication failed',
      });
      socket.disconnect();
      return;
    }

    const userId = socket.userId;

    logger.info(
      colors.blue(`🔌🟢 User connected: ${userId} (socket: ${socket.id})`),
    );

    try {
      // Handle connection setup
      await handleConnection(io, socket, connectionData);
      await setUserOnline(io, userId, socket);

      // =====================================================
      // CONVERSATION EVENTS
      // =====================================================
      socket.on(
        SOCKET_EVENTS.GET_CONVERSATIONS,
        withRateLimit(socket, SOCKET_EVENTS.GET_CONVERSATIONS, (data: any, callback?: SocketCallback) => {
          getConversationList(io, socket, data, callback);
        }),
      );

      // =====================================================
      // MESSAGE EVENTS
      // =====================================================
      socket.on(
        SOCKET_EVENTS.GET_MESSAGES,
        withRateLimit(socket, SOCKET_EVENTS.GET_MESSAGES, (data: any, callback?: SocketCallback) => {
          getMessages(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.SEND_MESSAGE,
        withRateLimit(socket, SOCKET_EVENTS.SEND_MESSAGE, (data: any, callback?: SocketCallback) => {
          sendMessage(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.MARK_SEEN,
        withRateLimit(socket, SOCKET_EVENTS.MARK_SEEN, (data: any, callback?: SocketCallback) => {
          markSeen(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.DELETE_MESSAGE,
        withRateLimit(socket, SOCKET_EVENTS.DELETE_MESSAGE, (data: any, callback?: SocketCallback) => {
          deleteMessage(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.UPDATE_MESSAGE,
        withRateLimit(socket, SOCKET_EVENTS.UPDATE_MESSAGE, (data: any, callback?: SocketCallback) => {
          updateMessage(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.ADD_REACTION,
        withRateLimit(socket, SOCKET_EVENTS.ADD_REACTION, (data: any, callback?: SocketCallback) => {
          addReaction(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.REMOVE_REACTION,
        withRateLimit(socket, SOCKET_EVENTS.REMOVE_REACTION, (data: any, callback?: SocketCallback) => {
          removeReaction(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.SEARCH_MESSAGES,
        withRateLimit(socket, SOCKET_EVENTS.SEARCH_MESSAGES, (data: any, callback?: SocketCallback) => {
          searchMessages(io, socket, data, callback);
        }),
      );

      socket.on(
        SOCKET_EVENTS.GET_UNVIEWED_COUNT,
        withRateLimit(socket, SOCKET_EVENTS.GET_UNVIEWED_COUNT, (data: any, callback?: SocketCallback) => {
          getUnviewedMessageCount(io, socket, data, callback);
        }),
      );

      // =====================================================
      // TYPING EVENTS
      // =====================================================
      socket.on(
        SOCKET_EVENTS.TYPING_START,
        withRateLimit(socket, SOCKET_EVENTS.TYPING_START, (data: any) => {
          handleTypingStart(io, socket, data);
        }),
      );

      socket.on(
        SOCKET_EVENTS.TYPING_STOP,
        withRateLimit(socket, SOCKET_EVENTS.TYPING_STOP, (data: any) => {
          handleTypingStop(io, socket, data);
        }),
      );

      // =====================================================
      // ONLINE STATUS EVENTS
      // =====================================================
      socket.on(SOCKET_EVENTS.GET_ONLINE_USERS, (callback: Function) => {
        if (callback && typeof callback === 'function') {
          callback({
            success: true,
            data: {
              onlineUsers: Array.from(connectionData.onlineUsers),
              count: connectionData.onlineUsers.size,
            },
          });
        }
      });

      // =====================================================
      // DISCONNECT HANDLER
      // =====================================================
      socket.on(SOCKET_EVENTS.DISCONNECT, async () => {
        logger.info(colors.yellow(`🔌🔴 User disconnected: ${userId}`));

        try {
          // Clean up typing indicators
          handleTypingDisconnect(io, socket);

          // Clean up rate limits
          clearUserRateLimits(userId);

          // Handle disconnection
          await handleDisconnection(io, socket, connectionData);
          await setUserOffline(io, userId, socket);
        } catch (error: any) {
          logger.error(colors.red(`❌ Disconnect cleanup error: ${error?.message}`));
        }
      });

      // =====================================================
      // ERROR HANDLER
      // =====================================================
      socket.on(SOCKET_EVENTS.ERROR, (err) => {
        const error = err as Error;
        logger.error(colors.red(`❌ Socket error for ${userId}: ${error?.message}`));
      });

    } catch (err) {
      const error = err as Error;
      logger.error(colors.red(`❌ Connection setup error: ${error?.message}`));
      socket.emit(SOCKET_EVENTS.ERROR, {
        message: 'Connection setup failed',
      });
      socket.disconnect();
    }
  });

  // =====================================================
  // SERVER ERROR HANDLER
  // =====================================================
  io.on(SOCKET_EVENTS.ERROR, (err) => {
    const error = err as Error;
    logger.error(colors.red(`❌ Socket.IO server error: ${error?.message}`));
  });

  logger.info(colors.green(`✅ Socket.IO server initialized`));

  return {
    io,
    getOnlineUsers: () => Array.from(connectionData.onlineUsers),
    isUserOnline: (userId: string) => connectionData.onlineUsers.has(userId),
    getUserSocketId: (userId: string) => connectionData.userSocketMap.get(userId),
  };
};

export const socketHelper = { socket };
