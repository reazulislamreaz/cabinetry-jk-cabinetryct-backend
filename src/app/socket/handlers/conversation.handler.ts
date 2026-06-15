import { Server } from 'socket.io';
import { ChatService } from '../../modules/chat/chat.service';
import { StatusCodes } from 'http-status-codes';
import * as colors from 'colors';
import { logger } from '../../../logger';
import sendSocketResponse from '../utils/sendSocketResponse';
import { CustomSocket } from '../socket.interface';

/**
 * Get conversation list handler
 */
export const getConversationList = async (
  io: Server,
  socket: CustomSocket,
  data: any,
  callback?: (response: any) => void,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { page = 1, limit = 50, searchTerm } = data;

    const filters = {
      senderId: userId,
      searchTerm,
    };
    const options = {
      page,
      limit,
      sortBy: 'updatedAt:desc',
    };

    const chats = await ChatService.getAllChatsByUserId(filters, options);

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.OK,
        success: true,
        message: 'Conversation list fetched successfully',
        data: chats,
      }
    );

    logger.info(
      colors.green(`✅ Conversation list fetched for user ${userId}`),
    );
  } catch (error: any) {
    logger.error(
      colors.red(`❌ Error fetching conversation list: ${error?.message}`),
    );

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        success: false,
        message: error?.message || 'Failed to fetch conversation list',
      }
    );
  }
};

/**
 * Create or get single chat handler
 */
export const getOrCreateChat = async (
  io: Server,
  socket: CustomSocket,
  data: any,
  callback?: (response: any) => void,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { receiverId } = data;

    if (!receiverId) {
      return sendSocketResponse(
        callback,
        {
          statusCode: StatusCodes.BAD_REQUEST,
          success: false,
          message: 'Receiver ID required',
        }
      );
    }

    // Create or get single chat
    const chat = await ChatService.createSingleChat(userId, receiverId);

    if (!chat) {
      return sendSocketResponse(
        callback,
        {
          statusCode: StatusCodes.NOT_FOUND,
          success: false,
          message: 'Failed to create or get chat',
        }
      );
    }

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.OK,
        success: true,
        message: 'Chat retrieved successfully',
        data: chat,
      }
    );

    logger.info(
      colors.green(`✅ Chat retrieved for users ${userId} and ${receiverId}`),
    );
  } catch (error: any) {
    logger.error(
      colors.red(`❌ Error getting/creating chat: ${error?.message}`),
    );

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        success: false,
        message: error?.message || 'Failed to get or create chat',
      }
    );
  }
};

/**
 * Delete conversation handler
 */
export const deleteConversation = async (
  io: Server,
  socket: CustomSocket,
  data: any,
  callback?: (response: any) => void,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { conversationId } = data;

    if (!conversationId) {
      return sendSocketResponse(
        callback,
        {
          statusCode: StatusCodes.BAD_REQUEST,
          success: false,
          message: 'Conversation ID required',
        }
      );
    }

    // Delete conversation
    const deletedChat = await ChatService.deleteChat(conversationId);

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.OK,
        success: true,
        message: 'Conversation deleted successfully',
        data: deletedChat,
      }
    );

    logger.info(
      colors.yellow(`🗑️ Conversation ${conversationId} deleted by ${userId}`),
    );
  } catch (error: any) {
    logger.error(
      colors.red(`❌ Error deleting conversation: ${error?.message}`),
    );

    sendSocketResponse(
      callback,
      {
        statusCode: StatusCodes.INTERNAL_SERVER_ERROR,
        success: false,
        message: error?.message || 'Failed to delete conversation',
      }
    );
  }
};
