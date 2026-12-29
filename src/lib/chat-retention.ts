/** Private chat history is automatically deleted after 6 hours. */
export const CHAT_TTL_HOURS = 6;
export const CHAT_TTL_SECONDS = CHAT_TTL_HOURS * 3600;
export const CHAT_TTL_MS = CHAT_TTL_SECONDS * 1000;

/** Anything created at or before this cutoff has expired and is no longer visible or kept. */
export function chatCutoff(now = Date.now()): Date {
  return new Date(now - CHAT_TTL_MS);
}

/** True when a chat timestamp is still within the 6-hour window (and newer than any manual clear). */
export function isChatActive(at: Date | string | number | null | undefined, clearedAt = 0, now = Date.now()): boolean {
  if (at == null) return false;
  const ts = typeof at === "number" ? at : +new Date(at);
  if (!Number.isFinite(ts)) return false;
  return ts > Math.max(clearedAt, now - CHAT_TTL_MS);
}
