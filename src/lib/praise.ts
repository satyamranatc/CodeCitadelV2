export const PRAISE_DURATION_MS = 24 * 60 * 60 * 1000;
export const PRAISE_COMMENT_MAX = 240;
export const PRAISE_CHEER_MAX = 140;
/** How many cheers one shoutout keeps, and how many of them travel to the page. The count shows them all. */
export const CHEERS_KEPT = 200, CHEERS_SHOWN = 12;

export const PRAISE_QUICK_NOTES = [
  "Brilliant answer in class!",
  "Awesome debugging today!",
  "Super consistent effort!",
  "Clean, thoughtful code!",
  "Helped classmates out!",
] as const;

export const PEER_CHEER_NOTES = [
  "Well deserved! 🎉",
  "So proud of you!",
  "Awesome work!",
  "Keep shining! ✨",
  "Inspiring effort!",
] as const;

export interface PraiseCheerItem {
  fromId: string;
  fromName: string;
  fromPhoto?: string;
  text: string;
  at: string;
}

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
  /** The teacher's own order (0, 1, 2...). Null means by exam average. */
  manualOrder: number | null;
  /** Their exam average, from this class's exams when it has any. Only teachers get it: a classmate's marks don't belong beside a kind word. */
  examAvgPercent: number | null;
  examBestPercent: number | null;
  examCount: number;
  likeCount: number;
  likedByMe: boolean;
  /** Only the newest. `cheerCount` counts them all. */
  cheers: PraiseCheerItem[];
  cheerCount: number;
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

/** How long a shoutout still stays, in the words the rest of the app uses for time. */
export function praiseTimeLeft(expiresAt: Date | string, now: Date = new Date()): string {
  const ts = typeof expiresAt === "string" ? Date.parse(expiresAt) : +expiresAt;
  const diff = ts - +now;
  if (!Number.isFinite(diff) || diff <= 0) return "Ending soon";
  const mins = Math.ceil(diff / 60_000);
  if (mins < 60) return `${mins} min left`;
  const hrs = Math.ceil(diff / 3_600_000);
  return `${Math.min(24, hrs)} h left`;
}

/** First name for Aethria's friendly cheering message. */
export function praiseFirstName(fullName: string): string {
  const clean = fullName.trim().split(/\s+/)[0];
  return clean || "champ";
}

const CHEERS_FOR_ME = [
  (n: string) => `So proud of you, ${n}!`,
  (n: string) => `You earned this, ${n}!`,
  (n: string) => `You did great, ${n}!`,
] as const;

const CHEERS_FOR_OTHERS = [
  (n: string) => `Yay for ${n}!`,
  (n: string) => `Well done, ${n}!`,
  (n: string) => `Big cheers for ${n}!`,
  (n: string) => `Go ${n}, go!`,
] as const;

/** Deterministic cheerful Aethria line for a praised student (avoids SSR/hydration mismatch). */
export function aethriaCheerLine(studentName: string, isMe: boolean, seed = 0): string {
  const first = praiseFirstName(studentName);
  const pool = isMe ? CHEERS_FOR_ME : CHEERS_FOR_OTHERS;
  const idx = Math.abs(Math.trunc(seed)) % pool.length;
  return pool[idx]!(first);
}

/**
 * Ranks active shoutouts:
 * 1. If the teacher manually ordered items (`manualOrder !== null`), manually ordered items come first in ascending order.
 * 2. Otherwise (automatic default), ranks the highest exam average first, then best exam score, then exam count, then newest.
 */
export function rankActivePraises<
  T extends {
    manualOrder?: number | null;
    examAvgPercent?: number | null;
    examBestPercent?: number | null;
    examCount?: number;
    createdAt: string;
  },
>(items: readonly T[]): T[] {
  return [...items].sort((a, b) => {
    const aManual = a.manualOrder !== null && a.manualOrder !== undefined;
    const bManual = b.manualOrder !== null && b.manualOrder !== undefined;
    if (aManual && bManual && a.manualOrder !== b.manualOrder) {
      return a.manualOrder! - b.manualOrder!;
    }
    if (aManual !== bManual) return aManual ? -1 : 1;

    const aAvg = a.examAvgPercent ?? -1;
    const bAvg = b.examAvgPercent ?? -1;
    if (aAvg !== bAvg) return bAvg - aAvg;

    const aBest = a.examBestPercent ?? -1;
    const bBest = b.examBestPercent ?? -1;
    if (aBest !== bBest) return bBest - aBest;

    const aCnt = a.examCount ?? 0;
    const bCnt = b.examCount ?? 0;
    if (aCnt !== bCnt) return bCnt - aCnt;

    return Date.parse(b.createdAt) - Date.parse(a.createdAt);
  });
}

/** Filters expired praises, deduplicates repeated active praises for the same student in the same class, and ranks them. */
export function prepareActivePraises<
  T extends {
    batchId: string;
    studentId: string;
    createdAt: string;
    expiresAt: string;
    manualOrder?: number | null;
    examAvgPercent?: number | null;
    examBestPercent?: number | null;
    examCount?: number;
  },
>(items: readonly T[], now: Date = new Date()): T[] {
  const newestFirst = [...items]
    .filter((item) => isPraiseActive(item.expiresAt, now))
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt));

  const seen = new Set<string>();
  const deduped: T[] = [];
  for (const item of newestFirst) {
    const key = `${item.batchId}:${item.studentId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    deduped.push(item);
  }
  return rankActivePraises(deduped);
}

/** On Home your own shoutout comes first, and the others keep their order. */
export const minePraiseFirst = <T extends { studentId: string }>(items: readonly T[], me: string): T[] => [...items.filter((p) => p.studentId === me), ...items.filter((p) => p.studentId !== me)];
