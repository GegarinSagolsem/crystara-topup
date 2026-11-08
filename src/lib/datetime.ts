/** Format a Date as an IST value for <input type="datetime-local">. */
export function toISTInput(d: Date | null | undefined): string {
  if (!d) return "";
  return new Date(d.getTime() + 5.5 * 3600_000).toISOString().slice(0, 16);
}

export function formatIST(d: Date | null | undefined): string {
  if (!d) return "—";
  return d.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });
}

/** True when "now" is inside the optional [start, end) window. */
export function isLiveWindow(start: Date | null, end: Date | null, now = Date.now()): boolean {
  return (!start || start.getTime() <= now) && (!end || end.getTime() > now);
}

export const isFuture = (d: Date | null) => Boolean(d && d.getTime() > Date.now());
