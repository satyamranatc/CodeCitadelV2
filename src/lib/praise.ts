export const PRAISE_DURATION_MS = 24 * 60 * 60 * 1000;
export const PRAISE_COMMENT_MAX = 240;

export const PRAISE_QUICK_NOTES = [
  "Brilliant answer in class!",
  "Awesome debugging today!",
  "Super consistent effort!",
  "Clean, thoughtful code!",
  "Helped classmates out!",
] as const;

export interface ActivePraiseItem {
  id: string;
  batchId: string;
  batchName: string;
  studentId: string;
  studentName: string;
  studentPhoto?: string;
  teacherId: string;
  teacherName: string;
  teacherPhoto?: string;
  comment: string;
  createdAt: string;
  expiresAt: string;
}

/** Computes the exact 24-hour expiry timestamp for a classroom praise. */
export function praiseExpiresAt(from: Date = new Date()): Date {
  return new Date(from.getTime() + PRAISE_DURATION_MS);
}

/** Whether a praise is still within its 24-hour spotlight window. */
export function isPraiseActive(expiresAt: Date | string, now: Date = new Date()): boolean {
  const ts = typeof expiresAt === "string" ? Date.parse(expiresAt) : +expiresAt;
  return Number.isFinite(ts) && ts > +now;
}

/** Short human label for how much time remains in the 24-hour spotlight. */
export function praiseTimeLeft(expiresAt: Date | string, now: Date = new Date()): string {
  const ts = typeof expiresAt === "string" ? Date.parse(expiresAt) : +expiresAt;
  const diff = ts - +now;
  if (!Number.isFinite(diff) || diff <= 0) return "Ending soon";
  const mins = Math.ceil(diff / 60_000);
  if (mins < 60) return `${mins}m left`;
  const hrs = Math.ceil(diff / 3_600_000);
  return `${Math.min(24, hrs)}h left`;
}

/** First name for Aethria's friendly cheering message. */
export function praiseFirstName(fullName: string): string {
  const clean = fullName.trim().split(/\s+/)[0];
  return clean || "champ";
}

const CHEERS_FOR_ME = [
  (n: string) => `So proud of you, ${n}!`,
  (n: string) => `You earned this spotlight, ${n}!`,
  (n: string) => `Way to shine today, ${n}!`,
] as const;

const CHEERS_FOR_OTHERS = [
  (n: string) => `Yay for ${n}!`,
  (n: string) => `${n} crushed it in class!`,
  (n: string) => `Big cheers for ${n}!`,
  (n: string) => `Look at ${n} shining!`,
] as const;

/** Deterministic cheerful Aethria line for a praised student (avoids SSR/hydration mismatch). */
export function aethriaCheerLine(studentName: string, isMe: boolean, seed = 0): string {
  const first = praiseFirstName(studentName);
  const pool = isMe ? CHEERS_FOR_ME : CHEERS_FOR_OTHERS;
  const idx = Math.abs(Math.trunc(seed)) % pool.length;
  return pool[idx]!(first);
}

/** Filters expired praises and deduplicates repeated active praises for the same student in the same class, newest first. */
export function prepareActivePraises<T extends { batchId: string; studentId: string; createdAt: string; expiresAt: string }>(
  items: readonly T[],
  now: Date = new Date(),
): T[] {
  const sorted = [...items]
    .filter((item) => isPraiseActive(item.expiresAt, now))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const seen = new Set<string>();
  const out: T[] = [];
  for (const item of sorted) {
    const key = `${item.batchId}:${item.studentId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(item);
  }
  return out;
}
