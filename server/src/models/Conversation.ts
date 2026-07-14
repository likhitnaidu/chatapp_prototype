import { db } from "../db/index.js";
import { v4 as uuid } from "uuid";

export interface Conversation {
  id: string;
  is_group: number;
  title: string | null;
  created_at: string;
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

const insertConversationStmt = db.prepare(
  "INSERT INTO conversations (id, is_group, title) VALUES (?, ?, ?)"
);
const addMemberStmt = db.prepare(
  "INSERT INTO conversation_members (conversation_id, user_id) VALUES (?, ?)"
);

// Finds a 1:1 (non-group) conversation that contains exactly these two users.
const findDirectConversationStmt = db.prepare(`
  SELECT c.id FROM conversations c
  WHERE c.is_group = 0
    AND EXISTS (SELECT 1 FROM conversation_members m WHERE m.conversation_id = c.id AND m.user_id = ?)
    AND EXISTS (SELECT 1 FROM conversation_members m WHERE m.conversation_id = c.id AND m.user_id = ?)
    AND (SELECT COUNT(*) FROM conversation_members m WHERE m.conversation_id = c.id) = 2
`);

// All conversations for a user, with the "other" participant's info
// and the most recent message for the sidebar preview.
const listForUserStmt = db.prepare(`
  SELECT
    c.id, c.is_group, c.title, c.created_at,
    peer.id   AS peer_id,
    peer.username AS peer_username,
    lm.body   AS last_message_body,
    lm.created_at AS last_message_at,
    (
      SELECT COUNT(*) FROM messages m
      WHERE m.conversation_id = c.id
        AND m.sender_id != ?
        AND m.status != 'read'
    ) AS unread_count
  FROM conversations c
  JOIN conversation_members me ON me.conversation_id = c.id AND me.user_id = ?
  JOIN conversation_members peer_m ON peer_m.conversation_id = c.id AND peer_m.user_id != ?
  JOIN users peer ON peer.id = peer_m.user_id
  LEFT JOIN messages lm ON lm.id = (
    SELECT id FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1
  )
  ORDER BY lm.created_at DESC NULLS LAST
`);

const isMemberStmt = db.prepare(
  "SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?"
);

export const ConversationModel = {
  /** Gets an existing 1:1 conversation between two users, or creates one. */
  findOrCreateDirect(userA: string, userB: string): string {
    const existing = findDirectConversationStmt.get(userA, userB) as
      | { id: string }
      | undefined;
    if (existing) return existing.id;

    const id = uuid();
    insertConversationStmt.run(id, 0, null);
    addMemberStmt.run(id, userA);
    addMemberStmt.run(id, userB);
    return id;
  },

  listForUser(userId: string): ConversationListItem[] {
    return listForUserStmt.all(userId, userId, userId) as unknown as ConversationListItem[];
  },

  isMember(conversationId: string, userId: string): boolean {
    return !!isMemberStmt.get(conversationId, userId);
  },
};
