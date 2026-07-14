/** Formats an SQLite UTC-ish timestamp string into a short relative or clock label. */
export function formatTime(isoLike: string): string {
  // SQLite's datetime('now') returns "YYYY-MM-DD HH:MM:SS" (UTC, no 'Z').
  // Normalize so the Date parser treats it as UTC, not local time.
  const date = new Date(isoLike.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "";

  const now = new Date();
  const sameDay = date.toDateString() === now.toDateString();

  if (sameDay) {
    return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  }

  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";

  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

export function formatClock(isoLike: string): string {
  const date = new Date(isoLike.replace(" ", "T") + "Z");
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

/** True if two timestamps are within `withinMs` of each other, for message grouping. */
export function isWithin(aIso: string, bIso: string, withinMs: number): boolean {
  const a = new Date(aIso.replace(" ", "T") + "Z").getTime();
  const b = new Date(bIso.replace(" ", "T") + "Z").getTime();
  return Math.abs(a - b) <= withinMs;
}
