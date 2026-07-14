import { ConversationModel } from "../models/Conversation.js";
import { MessageModel, type Message } from "../models/Message.js";
import { UserModel } from "../models/User.js";

export class NotFoundError extends Error {}
export class ForbiddenError extends Error {}
export class ValidationError extends Error {}

const MAX_MESSAGE_LENGTH = 4000;

export const ChatService = {
  listConversations(userId: string) {
    return ConversationModel.listForUser(userId);
  },

  /** Starts (or resumes) a 1:1 conversation with a peer by username. */
  startDirectConversation(userId: string, peerUsername: string) {
    const peer = UserModel.findByUsername(peerUsername.trim());
    if (!peer) throw new NotFoundError(`No user named "${peerUsername}"`);
    if (peer.id === userId) {
      throw new ValidationError("You can't start a conversation with yourself.");
    }
    const conversationId = ConversationModel.findOrCreateDirect(userId, peer.id);
    return { conversationId, peer };
  },

  getMessages(userId: string, conversationId: string) {
    this.assertMember(userId, conversationId);
    return MessageModel.listByConversation(conversationId);
  },

  sendMessage(userId: string, conversationId: string, body: string): Message {
    this.assertMember(userId, conversationId);

    const trimmed = body.trim();
    if (trimmed.length === 0) {
      throw new ValidationError("Message cannot be empty.");
    }
    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      throw new ValidationError(`Message exceeds ${MAX_MESSAGE_LENGTH} characters.`);
    }

    return MessageModel.create(conversationId, userId, trimmed);
  },

  markRead(userId: string, conversationId: string): void {
    this.assertMember(userId, conversationId);
    MessageModel.markRead(conversationId, userId);
  },

  search(userId: string, query: string) {
    const trimmed = query.trim();
    if (trimmed.length === 0) return [];
    return MessageModel.search(userId, trimmed);
  },

  assertMember(userId: string, conversationId: string): void {
    if (!ConversationModel.isMember(conversationId, userId)) {
      throw new ForbiddenError("You are not a member of this conversation.");
    }
  },
};
