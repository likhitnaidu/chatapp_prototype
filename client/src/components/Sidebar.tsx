import { useMemo, useState } from "react";
import type { ConversationListItem } from "../types";
import { formatTime } from "../utils/time";

interface SidebarProps {
  conversations: ConversationListItem[];
  activeConversationId: string | null;
  onlineUserIds: Set<string>;
  onSelectConversation: (conversation: ConversationListItem) => void;
  onOpenNewConversation: () => void;
  onOpenSettings: () => void;
  currentUsername: string;
}

export function Sidebar({
  conversations,
  activeConversationId,
  onlineUserIds,
  onSelectConversation,
  onOpenNewConversation,
  onOpenSettings,
  currentUsername,
}: SidebarProps) {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    if (!query.trim()) return conversations;
    const q = query.toLowerCase();
    return conversations.filter((c) => c.peer_username.toLowerCase().includes(q));
  }, [conversations, query]);

  return (
    <aside className="flex h-full w-[320px] flex-shrink-0 flex-col border-r border-base-border bg-base-surface">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent text-sm font-semibold text-white">
            {currentUsername.charAt(0).toUpperCase()}
          </div>
          <span className="text-sm font-medium text-ink">{currentUsername}</span>
        </div>
        <button
          onClick={onOpenSettings}
          aria-label="Settings"
          className="rounded-md p-1.5 text-ink-muted transition-colors hover:bg-base-raised hover:text-ink"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
            <path d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
            <path d="M19.4 13a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V19a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H4a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h0A1.65 1.65 0 0011 4.09V4a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v0a1.65 1.65 0 001.51 1H20a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
          </svg>
        </button>
      </div>

      {/* Search */}
      <div className="px-3 pb-3">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-faint"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="w-full rounded-lg border border-base-border bg-base py-2 pl-9 pr-3 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
        </div>
      </div>

      {/* New conversation */}
      <div className="px-3 pb-2">
        <button
          onClick={onOpenNewConversation}
          className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm text-ink-muted transition-colors hover:bg-base-raised hover:text-ink"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M12 5v14M5 12h14" />
          </svg>
          New conversation
        </button>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto px-2">
        {filtered.length === 0 && (
          <p className="px-3 py-6 text-center text-sm text-ink-faint">
            {conversations.length === 0
              ? "No conversations yet. Start one above."
              : "No matches."}
          </p>
        )}
        {filtered.map((c) => {
          const isActive = c.id === activeConversationId;
          const isOnline = onlineUserIds.has(c.peer_id);
          return (
            <button
              key={c.id}
              onClick={() => onSelectConversation(c)}
              className={`group mb-0.5 flex w-full items-center gap-3 rounded-lg px-2.5 py-2.5 text-left transition-colors ${
                isActive ? "bg-base-raised" : "hover:bg-base-raised/60"
              }`}
            >
              <div className="relative flex-shrink-0">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-base-border text-sm font-medium text-ink">
                  {c.peer_username.charAt(0).toUpperCase()}
                </div>
                {isOnline && (
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-base-surface bg-online" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-medium text-ink">{c.peer_username}</span>
                  {c.last_message_at && (
                    <span className="flex-shrink-0 text-[11px] text-ink-faint">
                      {formatTime(c.last_message_at)}
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-ink-muted">
                  {c.last_message_body || "No messages yet"}
                </p>
              </div>

              {c.unread_count > 0 && (
                <span className="flex h-5 min-w-5 flex-shrink-0 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-medium text-white">
                  {c.unread_count > 9 ? "9+" : c.unread_count}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </aside>
  );
}
