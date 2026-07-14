import { useAuth } from "../context/AuthContext";
import { useSettings } from "../context/SettingsContext";

interface SettingsPanelProps {
  onClose: () => void;
}

export function SettingsPanel({ onClose }: SettingsPanelProps) {
  const { user, logout } = useAuth();
  const { theme, setTheme, notificationsEnabled, setNotificationsEnabled } = useSettings();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-chat border border-base-border bg-base-surface p-5 shadow-soft"
      >
        <div className="mb-5 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-ink">Settings</h2>
          <button onClick={onClose} className="text-ink-faint hover:text-ink">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        <div className="space-y-5">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Username</label>
            <div className="rounded-lg border border-base-border bg-base px-3 py-2 text-sm text-ink-faint">
              {user?.username}
              <span className="ml-2 text-[11px] text-ink-faint">(usernames can't be changed in v1)</span>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-ink-muted">Theme</label>
            <div className="flex gap-2">
              {(["dark", "light"] as const).map((t) => (
                <button
                  key={t}
                  onClick={() => setTheme(t)}
                  className={`flex-1 rounded-lg border px-3 py-2 text-sm capitalize transition-colors ${
                    theme === t
                      ? "border-accent bg-accent/10 text-ink"
                      : "border-base-border text-ink-muted hover:bg-base-raised"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
            {theme === "light" && (
              <p className="mt-1.5 text-[11px] text-ink-faint">
                Light theme is saved but not yet styled in this build — dark mode is the
                designed experience for v1.
              </p>
            )}
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-ink">Desktop notifications</p>
              <p className="text-[11px] text-ink-faint">Notify me about new messages</p>
            </div>
            <button
              onClick={() => setNotificationsEnabled(!notificationsEnabled)}
              role="switch"
              aria-checked={notificationsEnabled}
              className={`relative h-6 w-11 flex-shrink-0 rounded-full transition-colors ${
                notificationsEnabled ? "bg-accent" : "bg-base-border"
              }`}
            >
              <span
                className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                  notificationsEnabled ? "translate-x-5" : "translate-x-0.5"
                }`}
              />
            </button>
          </div>

          <button
            onClick={logout}
            className="w-full rounded-lg border border-base-border py-2 text-sm text-red-400 transition-colors hover:bg-red-500/10"
          >
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
}
