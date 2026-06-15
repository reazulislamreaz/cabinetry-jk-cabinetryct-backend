
export const SOCKET_EVENTS = {
  // =====================================================
  // CONNECTION EVENTS
  // =====================================================
  CONNECTION: 'connection',
  DISCONNECT: 'disconnect',
  ERROR: 'error',
  USER_CONNECTED: 'user:connected',
  USER_DISCONNECTED: 'user:disconnected',

  // =====================================================
  // MESSAGE EVENTS (Client -> Server)
  // =====================================================
  SEND_MESSAGE: 'send-message',
  GET_MESSAGES: 'get-messages',
  DELETE_MESSAGE: 'delete-message',
  UPDATE_MESSAGE: 'update-message',
  MARK_SEEN: 'mark-seen',
  ADD_REACTION: 'add-reaction',
  REMOVE_REACTION: 'remove-reaction',
  SEARCH_MESSAGES: 'search-messages',
  GET_UNVIEWED_COUNT: 'get-unviewed-message-count',

  // =====================================================
  // MESSAGE EVENTS (Server -> Client)
  // =====================================================
  NEW_MESSAGE: 'new-message',
  MESSAGE_SENT: 'message-sent',
  MESSAGE_DELIVERED: 'message-delivered',
  MESSAGE_SEEN: 'message-seen',
  MESSAGE_UPDATED: 'message-updated',
  MESSAGE_DELETED: 'message-deleted',
  MESSAGES_FETCHED: 'messages-fetched',
  REACTION_ADDED: 'reaction-added',
  REACTION_REMOVED: 'reaction-removed',
  UNVIEWED_COUNT_UPDATED: 'unviewed-count-updated',

  // =====================================================
  // CONVERSATION EVENTS (Client -> Server)
  // =====================================================
  GET_CONVERSATIONS: 'conversation-list',
  CREATE_CONVERSATION: 'create-conversation',
  DELETE_CONVERSATION: 'delete-conversation',

  // =====================================================
  // CONVERSATION EVENTS (Server -> Client)
  // =====================================================
  CONVERSATION_LIST: 'conversation-list-response',
  CONVERSATION_UPDATED: 'conversation-updated',
  CONVERSATION_CREATED: 'conversation-created',
  CONVERSATION_DELETED: 'conversation-deleted',

  // =====================================================
  // TYPING EVENTS
  // =====================================================
  TYPING_START: 'typing-start',
  TYPING_STOP: 'typing-stop',
  USER_TYPING: 'user-typing',

  // =====================================================
  // ONLINE STATUS EVENTS
  // =====================================================
  USER_ONLINE: 'user:online',
  USER_OFFLINE: 'user:offline',
  GET_ONLINE_USERS: 'get-online-users',
  ONLINE_USERS_LIST: 'online-users-list',

  // =====================================================
  // ERROR EVENTS
  // =====================================================
  MESSAGE_ERROR: 'message-error',
  CONVERSATION_ERROR: 'conversation-error',
  AUTH_ERROR: 'auth-error',
} as const;

// Type for socket events
export type SocketEvent = (typeof SOCKET_EVENTS)[keyof typeof SOCKET_EVENTS];
