import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";

export function LoginPage() {
  const { login, loading, error } = useAuth();
  const [username, setUsername] = useState("");

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!username.trim()) return;
    try {
      await login(username.trim());
    } catch {
      // error state is already surfaced via useAuth().error
    }
  }

  return (
    <div className="flex h-full items-center justify-center bg-base px-4">
      <div className="w-full max-w-sm animate-fadeIn">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-xl font-semibold text-white shadow-soft">
            ⌁
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            Pick a username to start chatting. No password needed for this version.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-chat border border-base-border bg-base-surface p-6 shadow-soft"
        >
          <label htmlFor="username" className="mb-2 block text-xs font-medium text-ink-muted">
            Username
          </label>
          <input
            id="username"
            autoFocus
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. alice_dev"
            maxLength={20}
            className="w-full rounded-lg border border-base-border bg-base px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none"
          />
          <p className="mt-2 text-xs text-ink-faint">3–20 characters: letters, numbers, underscore.</p>

          {error && (
            <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-xs text-red-400">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading || !username.trim()}
            className="mt-4 w-full rounded-lg bg-accent py-2.5 text-sm font-medium text-white transition-colors hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Continue"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-ink-faint">
          New here? Just type a username — your account is created automatically.
        </p>
      </div>
    </div>
  );
}
