import { useEffect, useRef, useState, useCallback } from "react";
import { io, type Socket } from "socket.io-client";
import type { Message, PresenceUpdate, TypingUpdate, ReadUpdate } from "../types";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:4000";

interface UseChatSocketOptions {
  userId: string | undefined;
  onNewMessage: (message: Message) => void;
  onPresenceUpdate: (update: PresenceUpdate) => void;
  onTyping: (update: TypingUpdate) => void;
  onMessagesRead: (update: ReadUpdate) => void;
}

/**
 * Owns the single Socket.io connection for the whole app. Components
 * don't create their own sockets — they call the emit* functions this
 * hook returns and receive updates via the callbacks they passed in.
 * This keeps "one connection per logged-in user" true even though many
 * components (sidebar, chat window, composer) all need socket access.
 */
export function useChatSocket({
  userId,
  onNewMessage,
  onPresenceUpdate,
  onTyping,
  onMessagesRead,
}: UseChatSocketOptions) {
  const socketRef = useRef<Socket | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!userId) return;

    const socket = io(API_BASE, { query: { userId } });
    socketRef.current = socket;

    socket.on("connect", () => setConnected(true));
    socket.on("disconnect", () => setConnected(false));
    socket.on("newMessage", onNewMessage);
    socket.on("presenceUpdate", onPresenceUpdate);
    socket.on("userTyping", onTyping);
    socket.on("messagesRead", onMessagesRead);
    socket.on("errorEvent", ({ error }: { error: string }) => {
      console.error("Socket error:", error);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // Re-running on every callback identity change would reconnect the
    // socket constantly; callers are expected to pass stable callbacks
    // (e.g. via useCallback) and userId is the only value that should
    // actually trigger a reconnect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

  const joinConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit("joinConversation", { conversationId });
  }, []);

  const leaveConversation = useCallback((conversationId: string) => {
    socketRef.current?.emit("leaveConversation", { conversationId });
  }, []);

  const sendMessage = useCallback((conversationId: string, body: string) => {
    socketRef.current?.emit("sendMessage", { conversationId, body });
  }, []);

  const startTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit("typingStart", { conversationId });
  }, []);

  const stopTyping = useCallback((conversationId: string) => {
    socketRef.current?.emit("typingStop", { conversationId });
  }, []);

  const markRead = useCallback((conversationId: string) => {
    socketRef.current?.emit("messageRead", { conversationId });
  }, []);

  return {
    connected,
    joinConversation,
    leaveConversation,
    sendMessage,
    startTyping,
    stopTyping,
    markRead,
  };
}
