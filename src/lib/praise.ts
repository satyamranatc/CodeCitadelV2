export const PRAISE_DURATION_MS = 24 * 60 * 60 * 1000;
export const PRAISE_COMMENT_MAX = 240;
export const PRAISE_CHEER_MAX = 140;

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
  /** Teacher-assigned manual rank (0, 1, 2...). Null means auto-ranked by exam scorecard. */
  manualOrder: number | null;
  /** Average graded exam score % for this student (class exams preferred, else overall scorecard). */
  examAvgPercent: number | null;
  examBestPercent: number | null;
  examCount: number;
  examScope: "class" | "overall" | null;
  likeCount: number;
  likedByMe: boolean;
  cheers: PraiseCheerItem[];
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

/**
 * Ranks active shoutouts:
 * 1. If the teacher manually ordered items (`manualOrder !== null`), manually ordered items come first in ascending order.
 * 2. Otherwise (automatic default), ranks highest exam scorecard average first, then best exam score, then exam count, then newest.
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
