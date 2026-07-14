import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";
import { useChatSocket } from "../hooks/useChatSocket";
import { useNotifications } from "../hooks/useNotifications";
import { api } from "../api/client";
import type { ConversationListItem, Message, PresenceUpdate, TypingUpdate, ReadUpdate } from "../types";
import { Sidebar } from "../components/Sidebar";
import { ChatWindow } from "../components/ChatWindow";
import { NewConversationModal } from "../components/NewConversationModal";
import { SettingsPanel } from "../components/SettingsPanel";
import { SearchOverlay } from "../components/SearchOverlay";

export function ChatPage() {
  const { user } = useAuth();
  const { notificationsEnabled } = useSettings();
  const { notify } = useNotifications(notificationsEnabled);

  const [conversations, setConversations] = useState<ConversationListItem[]>([]);
  const [activeConversation, setActiveConversation] = useState<ConversationListItem | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [typingPeerId, setTypingPeerId] = useState<string | null>(null);

  const [showNewConvo, setShowNewConvo] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  // Holds the conversation id currently joined as a socket room, so we
  // can leave it cleanly when switching conversations.
  const joinedRoomRef = useRef<string | null>(null);
  const typingClearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const refreshConversations = useCallback(() => {
    api.listConversations().then(({ conversations }) => setConversations(conversations));
  }, []);

  useEffect(() => {
    refreshConversations();
  }, [refreshConversations]);

  const handleNewMessage = useCallback(
    (message: Message) => {
      setMessages((prev) => {
        if (activeConversation && message.conversation_id === activeConversation.id) {
          return [...prev, message];
        }
        return prev;
      });

      // Sidebar previews/unread counts always refresh, even for
      // conversations the user isn't currently looking at.
      refreshConversations();

      if (user && message.sender_id !== user.id) {
        notify(message.sender_username, message.body);
      }
    },
    [activeConversation, refreshConversations, user, notify]
  );

  const handlePresenceUpdate = useCallback((update: PresenceUpdate) => {
    setOnlineUserIds((prev) => {
      const next = new Set(prev);
      if (update.status === "online") next.add(update.userId);
      else next.delete(update.userId);
      return next;
    });
  }, []);

  const handleTyping = useCallback(
    (update: TypingUpdate) => {
      if (!activeConversation || update.conversationId !== activeConversation.id) return;
      if (typingClearTimer.current) clearTimeout(typingClearTimer.current);

      if (update.isTyping) {
        setTypingPeerId(update.userId);
        // Safety net: clear the indicator if a "stop" event is ever lost
        // (e.g. peer's tab crashes mid-type) so it doesn't stick forever.
        typingClearTimer.current = setTimeout(() => setTypingPeerId(null), 4000);
      } else {
        setTypingPeerId(null);
      }
    },
    [activeConversation]
  );

  const handleMessagesRead = useCallback((update: ReadUpdate) => {
    setMessages((prev) =>
      prev.map((m) =>
        m.conversation_id === update.conversationId && m.sender_id === update.readerId
          ? m
          : m.conversation_id === update.conversationId
          ? { ...m, status: "read" as const }
          : m
      )
    );
  }, []);

  const socket = useChatSocket({
    userId: user?.id,
    onNewMessage: handleNewMessage,
    onPresenceUpdate: handlePresenceUpdate,
    onTyping: handleTyping,
    onMessagesRead: handleMessagesRead,
  });

  const selectConversation = useCallback(
    (conversation: ConversationListItem) => {
      if (joinedRoomRef.current) socket.leaveConversation(joinedRoomRef.current);

      setActiveConversation(conversation);
      setTypingPeerId(null);
      setMessagesLoading(true);

      socket.joinConversation(conversation.id);
      joinedRoomRef.current = conversation.id;

      api
        .getMessages(conversation.id)
        .then(({ messages }) => setMessages(messages))
        .finally(() => setMessagesLoading(false));

      socket.markRead(conversation.id);
      // Optimistically zero the unread badge locally; the server-confirmed
      // count will arrive on the next refreshConversations() anyway.
      setConversations((prev) =>
        prev.map((c) => (c.id === conversation.id ? { ...c, unread_count: 0 } : c))
      );
    },
    [socket]
  );

  async function startNewConversation(username: string) {
    const { conversationId, peer } = await api.startConversation(username);
    refreshConversations();
    selectConversation({
      id: conversationId,
      is_group: 0,
      title: null,
      created_at: new Date().toISOString(),
      peer_id: peer.id,
      peer_username: peer.username,
      last_message_body: null,
      last_message_at: null,
      unread_count: 0,
    });
  }

  async function jumpToConversation(conversationId: string) {
    const existing = conversations.find((c) => c.id === conversationId);
    if (existing) {
      selectConversation(existing);
      return;
    }
    // Fallback: refresh list (covers a conversation created elsewhere
    // that search found before the sidebar had it).
    const { conversations: fresh } = await api.listConversations();
    setConversations(fresh);
    const found = fresh.find((c) => c.id === conversationId);
    if (found) selectConversation(found);
  }

  // Esc closes whichever overlay is open.
  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setShowNewConvo(false);
        setShowSettings(false);
        setShowSearch(false);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowSearch(true);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  if (!user) return null;

  return (
    <div className="flex h-full w-full overflow-hidden">
      <Sidebar
        conversations={conversations}
        activeConversationId={activeConversation?.id ?? null}
        onlineUserIds={onlineUserIds}
        onSelectConversation={selectConversation}
        onOpenNewConversation={() => setShowNewConvo(true)}
        onOpenSettings={() => setShowSettings(true)}
        currentUsername={user.username}
      />

      <ChatWindow
        conversation={activeConversation}
        messages={messages}
        currentUserId={user.id}
        isPeerOnline={!!activeConversation && onlineUserIds.has(activeConversation.peer_id)}
        isPeerTyping={!!activeConversation && typingPeerId === activeConversation.peer_id}
        loading={messagesLoading}
        onSend={(body) => activeConversation && socket.sendMessage(activeConversation.id, body)}
        onTypingStart={() => activeConversation && socket.startTyping(activeConversation.id)}
        onTypingStop={() => activeConversation && socket.stopTyping(activeConversation.id)}
      />

      {showNewConvo && (
        <NewConversationModal onClose={() => setShowNewConvo(false)} onStart={startNewConversation} />
      )}
      {showSettings && <SettingsPanel onClose={() => setShowSettings(false)} />}
      {showSearch && (
        <SearchOverlay onClose={() => setShowSearch(false)} onJumpToConversation={jumpToConversation} />
      )}
    </div>
  );
}
