import type { Server, Socket } from "socket.io";
import { UserModel } from "../models/User.js";
import { ChatService } from "../services/ChatService.js";

/**
 * Socket event catalog
 * --------------------
 * Client -> Server:
 *   joinConversation   { conversationId }            join the room for a thread
 *   leaveConversation   { conversationId }
 *   sendMessage         { conversationId, body }      persist + broadcast a message
 *   typingStart          { conversationId }
 *   typingStop           { conversationId }
 *   messageRead          { conversationId }           mark all peer messages read
 *
 * Server -> Client:
 *   presenceUpdate       { userId, status }            'online' | 'offline', broadcast to everyone
 *   newMessage           Message                       broadcast to the conversation room
 *   userTyping           { conversationId, userId, isTyping }
 *   messagesRead         { conversationId, readerId }
 *   errorEvent           { error: string }
 *
 * Why rooms: Socket.io rooms let us broadcast "newMessage" only to
 * sockets that joined that conversation's room, instead of every
 * connected client globally. This is the mechanism that makes group
 * chats (Future Scalability) a non-event later — joining a room works
 * identically whether 2 or 50 people are in it.
 */

// userId -> set of socket ids, since one user may have multiple tabs open.
const onlineUsers = new Map<string, Set<string>>();

function roomFor(conversationId: string) {
  return `conversation:${conversationId}`;
}

export function registerChatSocket(io: Server) {
  io.on("connection", (socket: Socket) => {
    const userId = socket.handshake.query.userId as string | undefined;
    const user = userId ? UserModel.findById(userId) : undefined;

    if (!user) {
      socket.emit("errorEvent", { error: "Invalid or missing userId on connection." });
      socket.disconnect(true);
      return;
    }

    // --- Presence: track this socket, broadcast online if it's their first tab ---
    const wasOffline = !onlineUsers.has(user.id);
    if (wasOffline) onlineUsers.set(user.id, new Set());
    onlineUsers.get(user.id)!.add(socket.id);

    if (wasOffline) {
      io.emit("presenceUpdate", { userId: user.id, status: "online" });
    }

    socket.on("joinConversation", ({ conversationId }: { conversationId: string }) => {
      try {
        ChatService.assertMember(user.id, conversationId);
        socket.join(roomFor(conversationId));
      } catch {
        socket.emit("errorEvent", { error: "Cannot join that conversation." });
      }
    });

    socket.on("leaveConversation", ({ conversationId }: { conversationId: string }) => {
      socket.leave(roomFor(conversationId));
    });

    socket.on(
      "sendMessage",
      ({ conversationId, body }: { conversationId: string; body: string }) => {
        try {
          const message = ChatService.sendMessage(user.id, conversationId, body);
          // Broadcast to everyone in the room, including the sender, so
          // every tab/client renders from the single server-confirmed copy
          // rather than the sender optimistically rendering its own draft.
          io.to(roomFor(conversationId)).emit("newMessage", {
            ...message,
            sender_username: user.username,
          });
        } catch (err) {
          socket.emit("errorEvent", {
            error: err instanceof Error ? err.message : "Failed to send message.",
          });
        }
      }
    );

    socket.on("typingStart", ({ conversationId }: { conversationId: string }) => {
      socket.to(roomFor(conversationId)).emit("userTyping", {
        conversationId,
        userId: user.id,
        isTyping: true,
      });
    });

    socket.on("typingStop", ({ conversationId }: { conversationId: string }) => {
      socket.to(roomFor(conversationId)).emit("userTyping", {
        conversationId,
        userId: user.id,
        isTyping: false,
      });
    });

    socket.on("messageRead", ({ conversationId }: { conversationId: string }) => {
      try {
        ChatService.markRead(user.id, conversationId);
        io.to(roomFor(conversationId)).emit("messagesRead", {
          conversationId,
          readerId: user.id,
        });
      } catch {
        socket.emit("errorEvent", { error: "Cannot mark as read." });
      }
    });

    socket.on("disconnect", () => {
      const sockets = onlineUsers.get(user.id);
      if (!sockets) return;
      sockets.delete(socket.id);
      if (sockets.size === 0) {
        onlineUsers.delete(user.id);
        UserModel.touchLastSeen(user.id);
        io.emit("presenceUpdate", { userId: user.id, status: "offline" });
      }
    });
  });
}

export function isUserOnline(userId: string): boolean {
  return onlineUsers.has(userId);
}
