import { useCallback, useEffect } from "react";

export function useNotifications(enabled: boolean) {
  useEffect(() => {
    if (enabled && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, [enabled]);

  const notify = useCallback(
    (title: string, body: string) => {
      if (!enabled) return;
      if (Notification.permission !== "granted") return;
      // Browsers also suppress notifications while the tab is focused on
      // most platforms, but we additionally check document.hidden so we
      // don't double-notify for messages the user is actively looking at.
      if (!document.hidden) return;
      new Notification(title, { body, silent: false });
    },
    [enabled]
  );

  return { notify };
}
