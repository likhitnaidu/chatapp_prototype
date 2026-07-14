import { useEffect, useState } from "react";
import type { User } from "../types";
import { api, ApiError } from "../api/client";

interface NewConversationModalProps {
  onClose: () => void;
  onStart: (username: string) => Promise<void>;
}

export function NewConversationModal({ onClose, onStart }: NewConversationModalProps) {
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  useEffect(() => {
    api
      .listUsers()
      .then(({ users }) => setUsers(users))
      .catch(() => setError("Could not load users."));
  }, []);

  const filtered = users.filter((u) => u.username.toLowerCase().includes(query.toLowerCase()));

  async function handlePick(username: string) {
    setStarting(true);
    setError(null);
    try {
      await onStart(username);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not start conversation.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-chat border border-base-border bg-base-surface p-5 shadow-soft"
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">New conversation</h2>
          <button onClick={onClose} className="text-ink-faint hover:text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by username"
          className="mb-3 w-full rounded-lg border border-base-border bg-base px-3 py-2 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
        />

        {error && <p className="mb-2 text-xs text-red-400">{error}</p>}

        <div className="max-h-64 overflow-y-auto">
          {filtered.length === 0 && (
            <p className="py-6 text-center text-sm text-ink-faint">No users found.</p>
          )}
          {filtered.map((u) => (
            <button
              key={u.id}
              disabled={starting}
              onClick={() => handlePick(u.username)}
              className="flex w-full items-center gap-3 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-base-raised disabled:opacity-50"
            >
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-base-border text-sm font-medium text-ink">
                {u.username.charAt(0).toUpperCase()}
              </div>
              <span className="text-sm text-ink">{u.username}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
