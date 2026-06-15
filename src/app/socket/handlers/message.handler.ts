import { Server } from 'socket.io';
import { StatusCodes } from 'http-status-codes';
import { Types } from 'mongoose';
import * as colors from 'colors';
import { MessageService } from '../../modules/message/message.service';
import { ChatService } from '../../modules/chat/chat.service';
import { IContent, MessageType } from '../../modules/message/message.interface';
import { logger } from '../../../logger';
import { emitToUser } from '../utils/eventEmmiter';
import sendSocketResponse from '../utils/sendSocketResponse';
import { CustomSocket } from '../socket.interface';
import { SOCKET_EVENTS } from '../constants/events';

// =====================================================
// TYPE DEFINITIONS
// =====================================================
interface SendMessageData {
  message: string;
  receiverId: string;
  messageType?: MessageType;
  fileUrls?: string[];
  fileMetadata?: Array<{
    originalName?: string;
    size?: number;
    mimeType?: string;
  }>;
}

interface GetMessagesData {
  receiverId: string;
  page?: number;
  limit?: number;
}

interface MarkSeenData {
  messageId?: string;
  receiverId?: string; // For marking all messages from a user as seen
}

interface DeleteMessageData {
  messageId: string;
}

interface UpdateMessageData {
  messageId: string;
  message: string;
}

interface ReactionData {
  messageId: string;
  emoji: string;
}

interface SearchData {
  receiverId: string;
  searchTerm: string;
  page?: number;
  limit?: number;
}

type SocketCallback = (response: any) => void;

// =====================================================
// HELPER FUNCTIONS
// =====================================================
const handleError = (
  callback: SocketCallback | undefined,
  message: string,
  statusCode: number = StatusCodes.INTERNAL_SERVER_ERROR,
) => {
  if (callback && typeof callback === 'function') {
    callback({
      success: false,
      statusCode,
      message,
      timestamp: new Date().toISOString(),
    });
  }
};

const handleSuccess = (
  callback: SocketCallback | undefined,
  message: string,
  data?: any,
  statusCode: number = StatusCodes.OK,
) => {
  if (callback && typeof callback === 'function') {
    callback({
      success: true,
      statusCode,
      message,
      data,
      timestamp: new Date().toISOString(),
    });
  }
};

// =====================================================
// GET MESSAGES HANDLER
// =====================================================
export const getMessages = async (
  io: Server,
  socket: CustomSocket,
  data: GetMessagesData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { receiverId, page = 1, limit = 50 } = data;

    if (!receiverId) {
      return handleError(callback, 'Receiver ID is required', StatusCodes.BAD_REQUEST);
    }

    // Validate receiverId is a valid ObjectId
    if (!Types.ObjectId.isValid(receiverId)) {
      return handleError(callback, 'Invalid receiver ID format', StatusCodes.BAD_REQUEST);
    }

    const options = { page, limit, sortBy: 'createdAt:asc' };
    const messages = await MessageService.getAllMessagesByReceiverId(
      { senderId: userId, receiverId },
      options,
    );

    // Emit seen status to sender of messages
    io.to(receiverId).emit(SOCKET_EVENTS.MESSAGE_SEEN, {
      seenBy: userId,
      receiverId,
      timestamp: new Date(),
    });

    handleSuccess(callback, 'Messages fetched successfully', messages);
    logger.info(colors.green(`✅ Messages fetched for user ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error fetching messages: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to fetch messages');
  }
};

// =====================================================
// SEND MESSAGE HANDLER
// =====================================================
export const sendMessage = async (
  io: Server,
  socket: CustomSocket,
  data: SendMessageData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { message, receiverId, messageType, fileUrls, fileMetadata } = data;

    // Validate required fields
    if (!receiverId) {
      return handleError(callback, 'Receiver ID is required', StatusCodes.BAD_REQUEST);
    }

    // Validate receiverId format
    if (!Types.ObjectId.isValid(receiverId)) {
      return handleError(callback, 'Invalid receiver ID format', StatusCodes.BAD_REQUEST);
    }

    // Validate content - must have either message text or files
    const hasText = message && message.trim().length > 0;
    const hasFiles = fileUrls && fileUrls.length > 0;

    if (!hasText && !hasFiles) {
      return handleError(
        callback,
        'Message must have either text content or file attachments',
        StatusCodes.BAD_REQUEST,
      );
    }

    // Prevent sending message to self
    if (userId === receiverId) {
      return handleError(callback, 'Cannot send message to yourself', StatusCodes.BAD_REQUEST);
    }

    // Determine message type
    let finalMessageType = messageType || MessageType.TEXT;
    if (hasFiles && hasText) {
      finalMessageType = MessageType.MIXED;
    } else if (hasFiles && !hasText) {
      // Detect type from file
      if (fileMetadata && fileMetadata.length > 0) {
        const mimeType = fileMetadata[0].mimeType || '';
        if (mimeType.startsWith('image/')) finalMessageType = MessageType.IMAGE;
        else if (mimeType.startsWith('video/')) finalMessageType = MessageType.VIDEO;
        else if (mimeType.startsWith('audio/')) finalMessageType = MessageType.AUDIO;
        else finalMessageType = MessageType.DOCUMENT;
      }
    }

    // Create message content
    const content: IContent = {
      messageType: finalMessageType,
      text: message || '',
      fileUrls: fileUrls || [],
      fileMetadata: fileMetadata || [],
    };

    const payload = {
      senderId: new Types.ObjectId(userId),
      receiverId: new Types.ObjectId(receiverId),
      content,
    };

    // Send message via service
    const result = await MessageService.sendMessage(payload);

    // Emit socket events
    MessageService.emitMessageEvents(
      io,
      userId,
      receiverId,
      result.chatId,
      result.message,
    );

    // Send acknowledgment to sender
    handleSuccess(callback, 'Message sent successfully', {
      _id: result.message?._id,
      chatId: result.chatId,
      senderId: result.message?.senderId,
      receiverId: result.message?.receiverId,
      content: result.message?.content,
      createdAt: result.message?.createdAt,
      deliveryStatus: result.message?.deliveryStatus,
      isNewChat: result.isNewChat,
    });

    logger.info(colors.green(`✅ Message sent from ${userId} to ${receiverId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error sending message: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to send message');
  }
};

// =====================================================
// MARK MESSAGE AS SEEN HANDLER
// =====================================================
export const markSeen = async (
  io: Server,
  socket: CustomSocket,
  data: MarkSeenData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { messageId, receiverId } = data;

    // If receiverId is provided, mark all messages from that user as seen
    if (receiverId) {
      if (!Types.ObjectId.isValid(receiverId)) {
        return handleError(callback, 'Invalid receiver ID format', StatusCodes.BAD_REQUEST);
      }

      const modifiedCount = await MessageService.markMessagesSeen(userId, receiverId);

      // Notify the sender that their messages were seen
      io.to(receiverId).emit(SOCKET_EVENTS.MESSAGE_SEEN, {
        seenBy: userId,
        allMessagesSeen: true,
        modifiedCount,
        timestamp: new Date(),
      });

      handleSuccess(callback, `${modifiedCount} messages marked as seen`);
      logger.info(colors.cyan(`👁️ ${modifiedCount} messages marked seen by ${userId}`));
      return;
    }

    // Mark single message as seen
    if (!messageId) {
      return handleError(
        callback,
        'Message ID or Receiver ID is required',
        StatusCodes.BAD_REQUEST,
      );
    }

    if (!Types.ObjectId.isValid(messageId)) {
      return handleError(callback, 'Invalid message ID format', StatusCodes.BAD_REQUEST);
    }

    const message = await MessageService.markMessageSeen(userId, messageId);

    if (!message) {
      return handleError(callback, 'Message not found or already seen', StatusCodes.NOT_FOUND);
    }

    handleSuccess(callback, 'Message marked as seen', { messageId, seenAt: new Date() });

    // Notify sender that message was seen
    emitToUser(io, message.senderId.toString(), SOCKET_EVENTS.MESSAGE_SEEN, {
      messageId,
      seenBy: userId,
      timestamp: new Date(),
    });

    logger.info(colors.cyan(`👁️ Message ${messageId} seen by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error marking message seen: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to mark message as seen');
  }
};

// =====================================================
// DELETE MESSAGE HANDLER
// =====================================================
export const deleteMessage = async (
  io: Server,
  socket: CustomSocket,
  data: DeleteMessageData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { messageId } = data;

    if (!messageId) {
      return handleError(callback, 'Message ID is required', StatusCodes.BAD_REQUEST);
    }

    if (!Types.ObjectId.isValid(messageId)) {
      return handleError(callback, 'Invalid message ID format', StatusCodes.BAD_REQUEST);
    }

    const message = await MessageService.deleteMessage(userId, messageId);

    handleSuccess(callback, 'Message deleted successfully', { messageId });

    // Notify receiver about deletion
    if (message?.receiverId) {
      emitToUser(io, message.receiverId.toString(), SOCKET_EVENTS.MESSAGE_DELETED, {
        messageId,
        deletedBy: userId,
        chatId: message.chatId?.toString(),
        timestamp: new Date(),
      });
    }

    logger.info(colors.yellow(`🗑️ Message ${messageId} deleted by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error deleting message: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to delete message');
  }
};

// =====================================================
// UPDATE MESSAGE HANDLER
// =====================================================
export const updateMessage = async (
  io: Server,
  socket: CustomSocket,
  data: UpdateMessageData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { messageId, message } = data;

    if (!messageId) {
      return handleError(callback, 'Message ID is required', StatusCodes.BAD_REQUEST);
    }

    if (!message || !message.trim()) {
      return handleError(callback, 'Message content is required', StatusCodes.BAD_REQUEST);
    }

    if (!Types.ObjectId.isValid(messageId)) {
      return handleError(callback, 'Invalid message ID format', StatusCodes.BAD_REQUEST);
    }

    const updatedMessage = await MessageService.updateMessage(userId, messageId, message);

    handleSuccess(callback, 'Message updated successfully', updatedMessage);

    // Notify receiver about update
    if (updatedMessage?.receiverId) {
      emitToUser(io, updatedMessage.receiverId.toString(), SOCKET_EVENTS.MESSAGE_UPDATED, {
        message: updatedMessage,
        updatedBy: userId,
        timestamp: new Date(),
      });
    }

    logger.info(colors.cyan(`✏️ Message ${messageId} updated by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error updating message: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to update message');
  }
};

// =====================================================
// ADD REACTION HANDLER
// =====================================================
export const addReaction = async (
  io: Server,
  socket: CustomSocket,
  data: ReactionData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { messageId, emoji } = data;

    if (!messageId || !emoji) {
      return handleError(
        callback,
        'Message ID and emoji are required',
        StatusCodes.BAD_REQUEST,
      );
    }

    if (!Types.ObjectId.isValid(messageId)) {
      return handleError(callback, 'Invalid message ID format', StatusCodes.BAD_REQUEST);
    }

    const message = await MessageService.addReaction(messageId, userId, emoji);

    handleSuccess(callback, 'Reaction added successfully', {
      messageId,
      reactions: message?.reactions,
    });

    // Notify both parties about the reaction
    if (message) {
      const reactionData = {
        messageId,
        userId,
        emoji,
        reactions: message.reactions,
        timestamp: new Date(),
      };

      const receiverId = message.receiverId?.toString();
      const senderId = message.senderId?.toString();

      if (receiverId && receiverId !== userId) {
        emitToUser(io, receiverId, SOCKET_EVENTS.REACTION_ADDED, reactionData);
      }
      if (senderId && senderId !== userId) {
        emitToUser(io, senderId, SOCKET_EVENTS.REACTION_ADDED, reactionData);
      }
    }

    logger.info(colors.cyan(`😊 Reaction ${emoji} added to ${messageId} by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error adding reaction: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to add reaction');
  }
};

// =====================================================
// REMOVE REACTION HANDLER
// =====================================================
export const removeReaction = async (
  io: Server,
  socket: CustomSocket,
  data: { messageId: string },
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { messageId } = data;

    if (!messageId) {
      return handleError(callback, 'Message ID is required', StatusCodes.BAD_REQUEST);
    }

    if (!Types.ObjectId.isValid(messageId)) {
      return handleError(callback, 'Invalid message ID format', StatusCodes.BAD_REQUEST);
    }

    const message = await MessageService.removeReaction(messageId, userId);

    handleSuccess(callback, 'Reaction removed successfully', {
      messageId,
      reactions: message?.reactions,
    });

    // Notify both parties
    if (message) {
      const reactionData = {
        messageId,
        userId,
        reactions: message.reactions,
        timestamp: new Date(),
      };

      const receiverId = message.receiverId?.toString();
      const senderId = message.senderId?.toString();

      if (receiverId && receiverId !== userId) {
        emitToUser(io, receiverId, SOCKET_EVENTS.REACTION_REMOVED, reactionData);
      }
      if (senderId && senderId !== userId) {
        emitToUser(io, senderId, SOCKET_EVENTS.REACTION_REMOVED, reactionData);
      }
    }

    logger.info(colors.cyan(`🚫 Reaction removed from ${messageId} by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error removing reaction: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to remove reaction');
  }
};

// =====================================================
// GET UNVIEWED MESSAGE COUNT HANDLER
// =====================================================
export const getUnviewedMessageCount = async (
  io: Server,
  socket: CustomSocket,
  data: { chatId?: string },
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { chatId } = data || {};

    const unviewedCount = await MessageService.unviewedMessagesCount(
      userId,
      chatId,
    );

    handleSuccess(callback, 'Unviewed message count fetched successfully', {
      unviewedCount,
      userId,
      chatId,
    });

    logger.info(colors.cyan(`📊 Unviewed count (${unviewedCount}) for ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error fetching unviewed count: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to fetch unviewed message count');
  }
};

// =====================================================
// SEARCH MESSAGES HANDLER
// =====================================================
export const searchMessages = async (
  io: Server,
  socket: CustomSocket,
  data: SearchData,
  callback?: SocketCallback,
): Promise<void> => {
  try {
    const userId = socket.userId!;
    const { receiverId, searchTerm, page = 1, limit = 20 } = data;

    if (!receiverId) {
      return handleError(callback, 'Receiver ID is required', StatusCodes.BAD_REQUEST);
    }

    if (!searchTerm || searchTerm.trim().length < 2) {
      return handleError(
        callback,
        'Search term must be at least 2 characters',
        StatusCodes.BAD_REQUEST,
      );
    }

    if (!Types.ObjectId.isValid(receiverId)) {
      return handleError(callback, 'Invalid receiver ID format', StatusCodes.BAD_REQUEST);
    }

    // Get or create chat
    const chat = await ChatService.checkSenderIdExistInChat(userId, receiverId);

    if (!chat) {
      return handleSuccess(callback, 'No messages found', {
        results: [],
        pagination: { page, limit, totalResult: 0, totalPages: 0 },
      });
    }

    const options = { page, limit, sortBy: 'createdAt:desc' };
    const messages = await MessageService.searchMessages(
      chat._id as string,
      searchTerm,
      options,
    );

    handleSuccess(callback, 'Messages searched successfully', messages);
    logger.info(colors.cyan(`🔍 Search: "${searchTerm}" by ${userId}`));
  } catch (error: any) {
    logger.error(colors.red(`❌ Error searching messages: ${error?.message}`));
    handleError(callback, error?.message || 'Failed to search messages');
  }
};
