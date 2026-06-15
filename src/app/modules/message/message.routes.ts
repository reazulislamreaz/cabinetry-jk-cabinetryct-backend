import { Router } from 'express';
import auth from '../../middlewares/auth';
import convertHeicToPngMiddleware from '../../middlewares/convertHeicToPngMiddleware';
import fileUploadHandler from '../../middlewares/fileUploadHandler';
import validateRequest from '../../middlewares/validateRequest';
import { MESSAGE_UPLOADS_FOLDER } from './message.constant';
import { MessageController } from './message.controller';
import { messageValidations } from './message.validations';
const upload = fileUploadHandler(MESSAGE_UPLOADS_FOLDER);

const router = Router();

// unviewed message count
router.get(
  '/unviewed-count',
  auth('common'),
  MessageController.unviewedMessagesCount,
);

// send message
router
  .route('/send-message')
  .post(
    auth('common'),
    upload.array('files', 10),
    convertHeicToPngMiddleware(MESSAGE_UPLOADS_FOLDER),
    validateRequest(messageValidations.sendMessage),
    MessageController.sendMessage,
  );

// get all messages by receiverId
router.get(
  '/get-all-messages/:receiverId',
  auth('common'),
  validateRequest(messageValidations.getAllMessagesByReceiverId),
  MessageController.getAllMessagesByReceiverId,
);

// get single message
router
  .route('/:messageId')
  .put(
    auth('common'),
    validateRequest(messageValidations.updateMessage),
    MessageController.updateMessage,
  )
  .patch(
    auth('common'),
    validateRequest(messageValidations.markMessageSeen),
    MessageController.markMessageSeen,
  )
  .delete(
    auth('common'),
    validateRequest(messageValidations.deleteMessage),
    MessageController.deleteMessage,
  );

// Additional routes for new features
router.patch(
  '/view-all-messages/:chatId',
  auth('common'),
  validateRequest(messageValidations.viewAllMessages),
  MessageController.viewAllMessages,
);
router.post(
  '/reaction/:messageId',
  auth('common'),
  validateRequest(messageValidations.addReaction),
  MessageController.addReaction,
);
router.delete(
  '/reaction/:messageId',
  auth('common'),
  validateRequest(messageValidations.removeReaction),
  MessageController.removeReaction,
);
router.post(
  '/reply',
  auth('common'),
  upload.array('files', 10),
  convertHeicToPngMiddleware(MESSAGE_UPLOADS_FOLDER),
  validateRequest(messageValidations.replyToMessage),
  MessageController.replyToMessage,
);

router.post(
  '/:messageId/forward',
  auth('common'),
  validateRequest(messageValidations.forwardMessage),
  MessageController.forwardMessage,
);
router.post(
  '/:messageId/pin/:chatId',
  auth('common'),
  validateRequest(messageValidations.pinMessage),
  MessageController.pinMessage,
);
router.post(
  '/:messageId/unpin/:chatId',
  auth('common'),
  validateRequest(messageValidations.unpinMessage),
  MessageController.unpinMessage,
);

router.get(
  '/:chatId/search',
  auth('common'),
  validateRequest(messageValidations.searchMessages),
  MessageController.searchMessages,
);

// Note: Typing indicators are handled via Socket.IO for real-time experience
// Use socket events: 'typing-start' and 'typing-stop' instead of REST API

export const messageRoutes = router;
