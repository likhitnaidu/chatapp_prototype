import { useEffect, useState } from "react";
import type { Message } from "../types";
import { api } from "../api/client";
import { formatTime } from "../utils/time";

interface SearchOverlayProps {
  onClose: () => void;
  onJumpToConversation: (conversationId: string) => void;
}

export function SearchOverlay({ onClose, onJumpToConversation }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Message[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }
    setLoading(true);
    const handle = setTimeout(() => {
      api
        .search(query.trim())
        .then(({ results }) => setResults(results))
        .finally(() => setLoading(false));
    }, 250); // debounce so we don't fire a request per keystroke
    return () => clearTimeout(handle);
  }, [query]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-24 animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg rounded-chat border border-base-border bg-base-surface shadow-soft"
      >
        <div className="flex items-center gap-2 border-b border-base-border px-4 py-3">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-ink-faint">
            <circle cx="11" cy="11" r="8" />
            <path d="M21 21l-4.35-4.35" />
          </svg>
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search all messages…"
            className="flex-1 bg-transparent text-sm text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <kbd className="rounded border border-base-border px-1.5 py-0.5 text-[10px] text-ink-faint">esc</kbd>
        </div>

        <div className="max-h-80 overflow-y-auto p-2">
          {loading && <p className="py-6 text-center text-sm text-ink-faint">Searching…</p>}
          {!loading && query.trim() && results.length === 0 && (
            <p className="py-6 text-center text-sm text-ink-faint">No messages found.</p>
          )}
          {results.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                onJumpToConversation(m.conversation_id);
                onClose();
              }}
              className="flex w-full flex-col gap-0.5 rounded-lg px-3 py-2 text-left transition-colors hover:bg-base-raised"
            >
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-sm font-medium text-ink">{m.sender_username}</span>
                <span className="text-[11px] text-ink-faint">{formatTime(m.created_at)}</span>
              </div>
              <p className="truncate text-xs text-ink-muted">{m.body}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
