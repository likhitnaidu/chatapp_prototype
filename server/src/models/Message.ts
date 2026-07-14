import { db } from "../db/index.js";
import { v4 as uuid } from "uuid";

export type MessageStatus = "sent" | "delivered" | "read";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  status: MessageStatus;
}

export interface MessageWithSender extends Message {
  sender_username: string;
}

const insertStmt = db.prepare(`
  INSERT INTO messages (id, conversation_id, sender_id, body)
  VALUES (?, ?, ?, ?)
`);

const findByIdStmt = db.prepare("SELECT * FROM messages WHERE id = ?");

const listByConversationStmt = db.prepare(`
  SELECT m.*, u.username AS sender_username
  FROM messages m
  JOIN users u ON u.id = m.sender_id
  WHERE m.conversation_id = ?
  ORDER BY m.created_at ASC
  LIMIT ?
`);

const markReadStmt = db.prepare(`
  UPDATE messages
  SET status = 'read'
  WHERE conversation_id = ? AND sender_id != ? AND status != 'read'
`);

const searchStmt = db.prepare(`
  SELECT m.*, u.username AS sender_username
  FROM messages m
  JOIN users u ON u.id = m.sender_id
  JOIN conversation_members cm ON cm.conversation_id = m.conversation_id
  WHERE cm.user_id = ? AND m.body LIKE ?
  ORDER BY m.created_at DESC
  LIMIT 50
`);

export const MessageModel = {
  create(conversationId: string, senderId: string, body: string): Message {
    const id = uuid();
    insertStmt.run(id, conversationId, senderId, body);
    return findByIdStmt.get(id) as unknown as Message;
  },

  listByConversation(conversationId: string, limit = 200): MessageWithSender[] {
    return listByConversationStmt.all(conversationId, limit) as unknown as MessageWithSender[];
  },

  /** Marks every message NOT sent by `readerId` in this conversation as read. */
  markRead(conversationId: string, readerId: string): void {
    markReadStmt.run(conversationId, readerId);
  },

  /** Simple substring search across all conversations the user belongs to. */
  search(userId: string, query: string): MessageWithSender[] {
    return searchStmt.all(userId, `%${query}%`) as unknown as MessageWithSender[];
  },
};
