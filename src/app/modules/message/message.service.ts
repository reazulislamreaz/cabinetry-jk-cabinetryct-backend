import { StatusCodes } from 'http-status-codes';
import Chat from '../chat/chat.model';
import { IChat } from '../chat/chat.interface';
import { IMessage } from './message.interface';
import Message from './message.model';
import { Types } from 'mongoose';
import { ChatService } from '../chat/chat.service';
import {
  IPaginationOptions,
  IPaginationResult,
} from '../../../types/pagination';
import AppError from '../../errors/AppError';
import User from '../user/user.model';
import { SOCKET_EVENTS } from '../../socket/constants/events';

/**
 * Get all messages between two users (aligned with GET /:receiverId)
 */
const getAllMessagesByReceiverId = async (
  filter: Record<string, any>,
  options: IPaginationOptions,
): Promise<IPaginationResult<IMessage>> => {
  const query = {
    $or: [
      { senderId: filter.senderId, receiverId: filter.receiverId },
      { senderId: filter.receiverId, receiverId: filter.senderId },
    ],
    isDeleted: false,
  };

  // Update messages to mark them as seen by the receiver
  await Message.updateMany(
    {
      senderId: new Types.ObjectId(filter.receiverId),
      receiverId: new Types.ObjectId(filter.senderId),
      'seenBy.userId': { $ne: new Types.ObjectId(filter.senderId) },
      deliveryStatus: { $ne: 'seen' },
      isDeleted: false,
    },
    {
      $addToSet: {
        seenBy: {
          userId: new Types.ObjectId(filter.senderId),
          seenAt: new Date(),
        },
      },
      $set: { deliveryStatus: 'seen' },
    },
  );

  options.populate = [
    {
      path: 'senderId',
      select: 'firstName lastName profileImage email role status',
    },
    {
      path: 'receiverId',
      select: 'firstName lastName profileImage email role status',
    },
    {
      path: 'replyTo',
      select: 'content senderId createdAt',
      populate: {
        path: 'senderId',
        select: 'firstName lastName profileImage',
      },
    },
    {
      path: 'forwardedFrom',
      select: 'content senderId createdAt',
    },
  ];
  options.sortBy = options.sortBy || 'createdAt';
  const result = await Message.paginate(query, options);
  return result;
};

/**
 * View all messages in a chat (mark as seen)
 */
const viewAllMessages = async (chatId: string, userId: string) => {
  const result = await Message.updateMany(
    {
      chatId: new Types.ObjectId(chatId),
      receiverId: new Types.ObjectId(userId),
      deliveryStatus: { $ne: 'seen' },
      isDeleted: false,
    },
    {
      $addToSet: {
        seenBy: {
          userId: new Types.ObjectId(userId),
          seenAt: new Date(),
        },
      },
      $set: { deliveryStatus: 'seen' },
    },
  );

  return result;
};

/**
 * Count unviewed messages for a user
 */
const unviewedMessagesCount = async (
  userId: string,
  chatId?: string,
): Promise<number> => {
  const query: Record<string, any> = {
    receiverId: new Types.ObjectId(userId),
    isDeleted: false,
    deliveryStatus: { $ne: 'seen' },
  };

  if (chatId) {
    query.chatId = new Types.ObjectId(chatId);
  }

  return Message.countDocuments(query);
};

/**
 * Send a message - Core function without socket emissions
 * Socket emissions are handled by the socket handler
 */
const sendMessage = async (payload: Partial<IMessage>) => {
  if (!payload?.senderId || !payload?.receiverId || !payload?.content) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      'Sender ID, receiver ID, and content are required.',
    );
  }

  // Validate content has either text or files
  const hasText = payload.content.text && payload.content.text.trim().length > 0;
  const hasFiles = payload.content.fileUrls && payload.content.fileUrls.length > 0;

  if (!hasText && !hasFiles) {
    throw new AppError(
      StatusCodes.BAD_REQUEST,
      'Message must have either text content or file attachments.',
    );
  }

  let chatId: string = '';

  // Check if an existing chat exists
  const existingChat = await ChatService.checkSenderIdExistInChat(
    payload.senderId.toString(),
    payload.receiverId.toString(),
  );

  if (existingChat) {
    chatId = existingChat._id;
  } else {
    // Create a new chat if none exists
    const newChat = await ChatService.createSingleChat(
      payload.senderId.toString(),
      payload.receiverId.toString(),
    );
    if (!newChat) {
      throw new AppError(StatusCodes.BAD_REQUEST, 'Failed to create chat');
    }
    chatId = newChat._id as string;
  }

  // Set chatId in payload
  payload.chatId = new Types.ObjectId(chatId);
  payload.deliveryStatus = 'sent';

  const newMessage = await Message.create(payload);

  // Update last message in chat
  await Chat.findByIdAndUpdate(
    payload.chatId,
    {
      lastMessage: newMessage._id,
      updatedAt: new Date(),
    },
    { new: true },
  );

  // Populate message with user data
  const message = await Message.findById(newMessage._id)
    .populate('senderId', 'firstName lastName profileImage email role status')
    .populate('receiverId', 'firstName lastName profileImage email role status');

  return {
    message,
    chatId,
    isNewChat: !existingChat,
  };
};

/**
 * Emit message events via socket
 * Call this from socket handler after sendMessage
 */
const emitMessageEvents = (
  io: any,
  senderId: string,
  receiverId: string,
  chatId: string,
  message: any,
) => {
  if (!io) return;

  const messageData = {
    _id: message._id,
    chatId: chatId,
    senderId: message.senderId,
    receiverId: message.receiverId,
    content: message.content,
    createdAt: message.createdAt,
    deliveryStatus: message.deliveryStatus,
    seenBy: message.seenBy,
    reactions: message.reactions,
  };

  // Emit new message to receiver
  io.to(receiverId).emit(SOCKET_EVENTS.NEW_MESSAGE, messageData);

  // Update conversation list for both users
  const conversationUpdate = {
    lastMessage: messageData,
    chatId: chatId,
    timestamp: new Date(),
  };

  io.to(senderId).emit(SOCKET_EVENTS.CONVERSATION_UPDATED, conversationUpdate);
  io.to(receiverId).emit(SOCKET_EVENTS.CONVERSATION_UPDATED, conversationUpdate);

  // Emit unviewed count update to receiver
  unviewedMessagesCount(receiverId).then(count => {
    io.to(receiverId).emit(SOCKET_EVENTS.UNVIEWED_COUNT_UPDATED, {
      unviewedCount: count,
      userId: receiverId,
    });
  });
};

/**
 * Update message
 */
const updateMessage = async (
  userId: string,
  messageId: string,
  text: string,
): Promise<IMessage | null> => {
  const message = await Message.findOne({
    _id: messageId,
    isDeleted: false,
  });

  if (!message) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Message not found');
  }

  // Authorization check - only sender can edit
  if (message.senderId.toString() !== userId) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      'You can only edit your own messages',
    );
  }

  // Check if message is too old to edit (e.g., 15 minutes)
  const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
  if (message.createdAt && message.createdAt < fifteenMinutesAgo) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      'Messages can only be edited within 15 minutes of sending',
    );
  }

  // Add to edit history before updating
  if (!message.editHistory) {
    message.editHistory = [];
  }
  message.editHistory.push({
    originalContent: message.content.text || '',
    editedAt: new Date(),
    editedBy: message.senderId,
  });

  message.content.text = text;
  await message.save();

  return message;
};

/**
 * Delete message
 */
const deleteMessage = async (
  userId: string,
  messageId: string,
): Promise<IMessage | null> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError(StatusCodes.NOT_FOUND, 'User not found');
  }

  const message = await Message.findById(messageId);
  if (!message) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Message not found');
  }

  if (message.senderId.toString() !== userId) {
    throw new AppError(
      StatusCodes.FORBIDDEN,
      'You can only delete your own messages',
    );
  }

  // Soft delete
  const deletedByEntry = {
    userId: new Types.ObjectId(userId),
    deletedAt: new Date(),
    deleteType: 'soft' as const,
  };

  message.deletedBy = message.deletedBy || [];
  message.deletedBy.push(deletedByEntry);
  message.isDeleted = true;
  await message.save();

  return message;
};

/**
 * Mark message as seen
 */
const markMessageSeen = async (
  userId: string,
  messageId: string,
): Promise<IMessage | null> => {
  // Use findOneAndUpdate with $addToSet to prevent race conditions
  const message = await Message.findOneAndUpdate(
    {
      _id: messageId,
      isDeleted: false,
      receiverId: new Types.ObjectId(userId), // Only receiver can mark as seen
      'seenBy.userId': { $ne: new Types.ObjectId(userId) }, // Not already seen
    },
    {
      $addToSet: {
        seenBy: {
          userId: new Types.ObjectId(userId),
          seenAt: new Date(),
        },
      },
      $set: { deliveryStatus: 'seen' },
    },
    { new: true },
  );

  return message;
};

/**
 * Mark multiple messages as seen
 */
const markMessagesSeen = async (
  userId: string,
  receiverId: string,
): Promise<number> => {
  const result = await Message.updateMany(
    {
      senderId: new Types.ObjectId(receiverId),
      receiverId: new Types.ObjectId(userId),
      deliveryStatus: { $ne: 'seen' },
      isDeleted: false,
    },
    {
      $addToSet: {
        seenBy: {
          userId: new Types.ObjectId(userId),
          seenAt: new Date(),
        },
      },
      $set: { deliveryStatus: 'seen' },
    },
  );

  return result.modifiedCount;
};

/**
 * Update delivery status
 */
const updateDeliveryStatus = async (
  messageId: string,
  status: 'delivered' | 'seen',
): Promise<IMessage | null> => {
  const message = await Message.findByIdAndUpdate(
    messageId,
    { deliveryStatus: status },
    { new: true },
  );

  return message;
};

/**
 * Add reaction to message
 */
const addReaction = async (
  messageId: string,
  userId: string,
  emoji: string,
): Promise<IMessage | null> => {
  // First remove any existing reaction from this user, then add new one
  const message = await Message.findByIdAndUpdate(
    messageId,
    {
      $pull: { reactions: { userId: new Types.ObjectId(userId) } },
    },
    { new: true },
  );

  if (!message) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Message not found');
  }

  // Add new reaction
  const updatedMessage = await Message.findByIdAndUpdate(
    messageId,
    {
      $push: {
        reactions: {
          userId: new Types.ObjectId(userId),
          emoji,
          reactedAt: new Date(),
        },
      },
    },
    { new: true },
  );

  return updatedMessage;
};

/**
 * Remove reaction from message
 */
const removeReaction = async (
  messageId: string,
  userId: string,
): Promise<IMessage | null> => {
  const message = await Message.findByIdAndUpdate(
    messageId,
    {
      $pull: {
        reactions: { userId: new Types.ObjectId(userId) },
      },
    },
    { new: true },
  );

  return message;
};

/**
 * Reply to a message
 */
const replyToMessage = async (
  payload: IMessage,
  replyToId: string,
): Promise<IMessage> => {
  const replyToMessage = await Message.findById(replyToId);
  if (!replyToMessage) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Message to reply to not found');
  }

  const newMessage = await Message.create({
    ...payload,
    replyTo: new Types.ObjectId(replyToId),
    deliveryStatus: 'sent',
  });

  if (payload.chatId) {
    await Chat.findByIdAndUpdate(payload.chatId, {
      lastMessage: newMessage._id,
      updatedAt: new Date(),
    });
  }

  const populatedMessage = await Message.findById(newMessage._id)
    .populate('senderId', 'firstName lastName profileImage email role status')
    .populate('receiverId', 'firstName lastName profileImage email role status')
    .populate({
      path: 'replyTo',
      select: 'content senderId createdAt',
      populate: {
        path: 'senderId',
        select: 'firstName lastName profileImage',
      },
    });

  return populatedMessage as IMessage;
};

/**
 * Forward a message to multiple chats
 */
const forwardMessage = async (
  messageId: string,
  senderId: string,
  receiverIds: string[],
): Promise<IMessage[]> => {
  const originalMessage = await Message.findById(messageId);
  if (!originalMessage) {
    throw new AppError(StatusCodes.NOT_FOUND, 'Message not found');
  }

  const forwardedMessages: IMessage[] = [];

  for (const receiverId of receiverIds) {
    // Get or create chat with receiver
    let chat: IChat | null = await ChatService.checkSenderIdExistInChat(senderId, receiverId);

    if (!chat) {
      chat = await ChatService.createSingleChat(senderId, receiverId);
    }

    if (!chat) continue;

    const newMessage = await Message.create({
      chatId: new Types.ObjectId(chat._id),
      senderId: new Types.ObjectId(senderId),
      receiverId: new Types.ObjectId(receiverId),
      content: originalMessage.content,
      forwardedFrom: new Types.ObjectId(messageId),
      deliveryStatus: 'sent',
    });

    await Chat.findByIdAndUpdate(chat._id, {
      lastMessage: newMessage._id,
      updatedAt: new Date(),
    });

    const populatedMessage = await Message.findById(newMessage._id)
      .populate('senderId', 'firstName lastName profileImage email role status')
      .populate('receiverId', 'firstName lastName profileImage email role status');

    if (populatedMessage) {
      forwardedMessages.push(populatedMessage);
    }
  }

  return forwardedMessages;
};

/**
 * Pin a message
 */
const pinMessage = async (
  messageId: string,
  chatId: string,
): Promise<IMessage | null> => {
  const message = await Message.findByIdAndUpdate(
    messageId,
    { isPinned: true },
    { new: true },
  );

  if (message) {
    await Chat.findByIdAndUpdate(chatId, {
      $addToSet: { pinnedMessages: new Types.ObjectId(messageId) },
    });
  }

  return message;
};

/**
 * Unpin a message
 */
const unpinMessage = async (
  messageId: string,
  chatId: string,
): Promise<IMessage | null> => {
  const message = await Message.findByIdAndUpdate(
    messageId,
    { isPinned: false },
    { new: true },
  );

  if (message) {
    await Chat.findByIdAndUpdate(chatId, {
      $pull: { pinnedMessages: new Types.ObjectId(messageId) },
    });
  }

  return message;
};

/**
 * Search messages in a chat
 */
const searchMessages = async (
  chatId: string,
  searchTerm: string,
  options: IPaginationOptions,
): Promise<IPaginationResult<IMessage>> => {
  // Escape special regex characters
  const escapedSearchTerm = searchTerm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  const query = {
    chatId: new Types.ObjectId(chatId),
    isDeleted: false,
    'content.text': { $regex: escapedSearchTerm, $options: 'i' },
  };

  options.populate = [
    {
      path: 'senderId',
      select: 'firstName lastName profileImage email role status',
    },
    {
      path: 'receiverId',
      select: 'firstName lastName profileImage email role status',
    },
  ];
  options.sortBy = options.sortBy || 'createdAt:desc';

  return Message.paginate(query, options);
};

/**
 * Get messages with media only
 */
const getMediaMessages = async (
  chatId: string,
  options: IPaginationOptions,
): Promise<IPaginationResult<IMessage>> => {
  const query = {
    chatId: new Types.ObjectId(chatId),
    isDeleted: false,
    'content.fileUrls.0': { $exists: true },
  };

  options.populate = [
    {
      path: 'senderId',
      select: 'firstName lastName profileImage',
    },
  ];
  options.sortBy = options.sortBy || 'createdAt:desc';

  return Message.paginate(query, options);
};

export const MessageService = {
  getAllMessagesByReceiverId,
  viewAllMessages,
  unviewedMessagesCount,
  sendMessage,
  emitMessageEvents,
  updateMessage,
  deleteMessage,
  markMessageSeen,
  markMessagesSeen,
  updateDeliveryStatus,
  addReaction,
  removeReaction,
  replyToMessage,
  forwardMessage,
  pinMessage,
  unpinMessage,
  searchMessages,
  getMediaMessages,
};
