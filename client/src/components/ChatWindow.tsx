import { useEffect, useRef } from "react";
import type { ConversationListItem, Message } from "../types";
import { MessageBubble } from "./MessageBubble";
import { TypingIndicator } from "./TypingIndicator";
import { Composer } from "./Composer";
import { isWithin } from "../utils/time";

interface ChatWindowProps {
  conversation: ConversationListItem | null;
  messages: Message[];
  currentUserId: string;
  isPeerOnline: boolean;
  isPeerTyping: boolean;
  loading: boolean;
  onSend: (body: string) => void;
  onTypingStart: () => void;
  onTypingStop: () => void;
}

// Messages from the same sender within this window are visually grouped
// (no repeated avatar/name, tighter spacing) — mirrors how Telegram/Discord
// treat rapid consecutive messages as one "turn" rather than separate blocks.
const GROUP_WINDOW_MS = 5 * 60 * 1000;

export function ChatWindow({
  conversation,
  messages,
  currentUserId,
  isPeerOnline,
  isPeerTyping,
  loading,
  onSend,
  onTypingStart,
  onTypingStop,
}: ChatWindowProps) {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages.length, isPeerTyping]);

  if (!conversation) {
    return (
      <div className="flex h-full flex-1 flex-col items-center justify-center bg-base text-center">
        <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-base-surface text-2xl">
          💬
        </div>
        <h2 className="text-base font-medium text-ink">Select a conversation</h2>
        <p className="mt-1 max-w-xs text-sm text-ink-muted">
          Choose someone from the sidebar, or start a new conversation to begin chatting.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-1 flex-col bg-base">
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-base-border px-5 py-3.5">
        <div className="relative">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-base-border text-sm font-medium text-ink">
            {conversation.peer_username.charAt(0).toUpperCase()}
          </div>
          {isPeerOnline && (
            <span className="absolute -bottom-0.5 -right-0.5 h-2.5 w-2.5 rounded-full border-2 border-base bg-online" />
          )}
        </div>
        <div>
          <h2 className="text-sm font-medium text-ink">{conversation.peer_username}</h2>
          <p className="text-xs text-ink-faint">{isPeerOnline ? "Online" : "Offline"}</p>
        </div>
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-5 py-4">
        {loading && (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-ink-faint">Loading messages…</p>
          </div>
        )}

        {!loading && messages.length === 0 && (
          <div className="flex h-full items-center justify-center text-center">
            <p className="text-sm text-ink-faint">
              No messages yet. Say hi to {conversation.peer_username} 👋
            </p>
          </div>
        )}

        <div className="flex flex-col gap-1">
          {messages.map((message, i) => {
            const prev = messages[i - 1];
            const next = messages[i + 1];
            const isOwn = message.sender_id === currentUserId;

            const startsGroup =
              !prev ||
              prev.sender_id !== message.sender_id ||
              !isWithin(prev.created_at, message.created_at, GROUP_WINDOW_MS);

            const endsGroup =
              !next ||
              next.sender_id !== message.sender_id ||
              !isWithin(message.created_at, next.created_at, GROUP_WINDOW_MS);

            return (
              <MessageBubble
                key={message.id}
                message={message}
                isOwn={isOwn}
                showSenderName={startsGroup}
                showTimestamp={endsGroup}
                isLastInGroup={endsGroup}
              />
            );
          })}
        </div>

        {isPeerTyping && (
          <div className="mt-2">
            <TypingIndicator username={conversation.peer_username} />
          </div>
        )}
      </div>

      <Composer onSend={onSend} onTypingStart={onTypingStart} onTypingStop={onTypingStop} />
    </div>
  );
}
