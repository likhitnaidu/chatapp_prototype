import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import type { Settings } from "../types";

interface SettingsContextValue extends Settings {
  setTheme: (theme: Settings["theme"]) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
}

const SettingsContext = createContext<SettingsContextValue | undefined>(undefined);

const DEFAULTS: Settings = { theme: "dark", notificationsEnabled: false };

function loadSettings(): Settings {
  const raw = localStorage.getItem("chat:settings");
  if (!raw) return DEFAULTS;
  try {
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return DEFAULTS;
  }
}

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<Settings>(loadSettings);

  useEffect(() => {
    localStorage.setItem("chat:settings", JSON.stringify(settings));
    // Only "dark" is fully designed in v1; "light" is wired up as a toggle
    // so Settings isn't a dead end, applied via a class on <html> so Tailwind's
    // darkMode:"class" strategy can react to it in the future.
    document.documentElement.classList.toggle("light", settings.theme === "light");
  }, [settings]);

  const setTheme = useCallback((theme: Settings["theme"]) => {
    setSettings((s) => ({ ...s, theme }));
  }, []);

  const setNotificationsEnabled = useCallback((enabled: boolean) => {
    setSettings((s) => ({ ...s, notificationsEnabled: enabled }));
  }, []);

  return (
    <SettingsContext.Provider value={{ ...settings, setTheme, setNotificationsEnabled }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
