export interface User {
  id: string;
  username: string;
  created_at: string;
  last_seen_at: string | null;
}

export type MessageStatus = "sent" | "delivered" | "read";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  status: MessageStatus;
  sender_username: string;
}

export interface ConversationListItem {
  id: string;
  is_group: number;
  title: string | null;
  created_at: string;
  peer_id: string;
  peer_username: string;
  last_message_body: string | null;
  last_message_at: string | null;
  unread_count: number;
}

export interface PresenceUpdate {
  userId: string;
  status: "online" | "offline";
}

export interface TypingUpdate {
  conversationId: string;
  userId: string;
  isTyping: boolean;
}

export interface ReadUpdate {
  conversationId: string;
  readerId: string;
}

export type Theme = "dark" | "light";

export interface Settings {
  theme: Theme;
  notificationsEnabled: boolean;
}
