/** Exam rules with no database or framework in them, so every one can be unit tested. */
import type { AnswerVisibility, MonitoringLevel } from "./types";

/** Covers network delay on the final save, not extra working time. */
export const SUBMIT_GRACE_MS = 15_000;
/** How often an exam checks in when nothing is being answered, and how long before a student counts as gone. */
export const HEARTBEAT_MS = 30_000, FINAL_HEARTBEAT_MS = 10_000, GONE_AFTER_MS = 75_000;
/** Published exams and quizzes close by themselves after 36 hours. Nothing is ever deleted by itself: results belong to the students. */
export const AUTO_CLOSE_HOURS = 36;
export const AUTO_CLOSE_MS = AUTO_CLOSE_HOURS * 3600_000;

interface Window { startDate: Date | string; endDate?: Date | string | null; status: string; selfPractice?: boolean }
export type ExamPhase = "draft" | "upcoming" | "open" | "closed";

/** When an exam or quiz closes: either the teacher's earlier end time or 36 hours after opening. Self-practice levels stay permanently open. */
export function effectiveCloseAt(exam: Window): number | null {
  if (exam.status === "draft" || exam.selfPractice) return null;
  const autoClose = +new Date(exam.startDate) + AUTO_CLOSE_MS;
  if (!exam.endDate) return autoClose;
  return Math.min(+new Date(exam.endDate), autoClose);
}

export function examPhase(exam: Window, now = Date.now()): ExamPhase {
  if (exam.status === "draft") return "draft";
  if (exam.status === "expired") return "closed";
  if (now < +new Date(exam.startDate)) return "upcoming";
  const closeAt = effectiveCloseAt(exam);
  if (closeAt !== null && now >= closeAt) return "closed";
  return "open";
}

export function deadlineOf(attempt: { startedAt: Date | string; extraMinutes?: number }, durationMin: number) {
  return +new Date(attempt.startedAt) + (durationMin + (attempt.extraMinutes ?? 0)) * 60_000;
}
export const isOverdue = (deadline: number, now = Date.now()) => now > deadline + SUBMIT_GRACE_MS;

/** Exams from the original site have no limit set and allowed unlimited retakes, so that is kept. */
export const attemptsAllowed = (exam: { maxAttempts?: number }) => exam.maxAttempts || Infinity;

/**
 * Backend access rule for whether a student can view/attempt an exam:
 * - Drafts are never visible to students.
 * - Platform self-practice progressive levels are open to all learners.
 * - "classroom" (Classroom Only): student must be enrolled in one of `exam.batches`.
 * - "open" (Every Student): student must either follow `exam.teacherId` on Community
 *   OR be enrolled in at least one classroom managed by `exam.teacherId`.
 */
export function canStudentAccessExam(
  exam: { status: string; examType: "classroom" | "open"; teacherId: unknown; batches?: unknown[]; selfPractice?: boolean },
  access: { batchIds: Iterable<string>; followingIds: Iterable<string>; teacherIdsOfBatches: Iterable<string> },
): boolean {
  if (exam.status === "draft") return false;
  if (exam.selfPractice) return true;
  if (exam.examType === "classroom") {
    const mine = new Set(access.batchIds);
    return (exam.batches ?? []).some((b) => mine.has(String(b)));
  }
  const teacherId = String(exam.teacherId);
  const following = new Set(access.followingIds);
  if (following.has(teacherId)) return true;
  const teachers = new Set(access.teacherIdsOfBatches);
  return teachers.has(teacherId);
}

/** `writing` is worked out just before asking: a classmate is still inside their own time. `answersOpen` means the teacher opened the results anyway. */
export type Shown = Window & { answerVisibility?: AnswerVisibility; answersOpen?: boolean; writing?: boolean };
export function canSeeAnswers(
  exam: Shown, attemptStatus: string, retakesLeft: boolean, now = Date.now(),
) {
  if (attemptStatus === "in-progress") return false;
  const rule = exam.answerVisibility ?? "after-submit";
  if (rule === "never") return false;
  // Someone who starts just before the closing time gets every minute, so the answers wait for them too.
  if (rule === "after-close") return examPhase(exam, now) === "closed" && (!exam.writing || Boolean(exam.answersOpen));
  if (exam.selfPractice) return true;
  // Showing the key before a retake would hand over the answers to the next attempt.
  return !retakesLeft || examPhase(exam, now) === "closed";
}

/** How long nobody new has to arrive before an exam that everyone has finished may close by itself. */
export const QUIET_MS = 10 * 60_000;
/**
 * Whether an exam that shows its answers "after it closes" can close now: everyone who started has submitted. Closing also stops new
 * attempts, because the answers are out. So one early student can't end it for the class: either the whole class has finished, or at
 * least half has, nobody started in the last ten minutes, and the teacher didn't set a closing time of their own.
 */
export function allDone(x: { started: (Date | string)[]; writing: number; roster: number; minutes: number; endDate?: Date | string | null | undefined }, now = Date.now()) {
  if (x.writing || !x.started.length || !x.roster) return false;
  if (x.started.length >= x.roster) return true;
  return !x.endDate && x.started.length * 2 >= x.roster && now - Math.max(...x.started.map((d) => +new Date(d))) >= Math.min(QUIET_MS, x.minutes * 60_000);
}

/** Stable shuffle: the same attempt always gets the same order, with nothing extra to store. */
export function seededShuffle<T>(items: readonly T[], seed: string): T[] {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  const next = () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/* ---- Scoring ---- */
interface ScoredAnswer {
  questionId: unknown; selectedAnswer?: string | null; submittedCode?: string | null;
  isCorrect?: boolean; marksEarned?: number; needsReview?: boolean; gradedBy?: string;
}
interface ScoredQuestion {
  _id: unknown; questionType: string; correctAnswer?: string; marks: number; negativeMark?: number;
}

export interface Tally { score: number; percentage: number; correctCount: number; wrongCount: number; skippedCount: number; pending: number }

/** Marks MCQs in place; coding answers are flagged for review until they have been graded. */
export function gradeAnswers<A extends ScoredAnswer>(answers: A[], questions: ScoredQuestion[]): (A & ScoredAnswer)[] {
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  return answers.map((a) => {
    const q = byId.get(String(a.questionId));
    if (!q || a.gradedBy === "teacher") return a;
    if (q.questionType === "practical") {
      const written = Boolean(a.submittedCode?.trim());
      return { ...a, isCorrect: false, marksEarned: 0, needsReview: written };
    }
    const isCorrect = Boolean(a.selectedAnswer) && a.selectedAnswer === q.correctAnswer;
    return { ...a, isCorrect, marksEarned: isCorrect ? q.marks : 0, needsReview: false, gradedBy: "auto" };
  });
}

export function tally(answers: ScoredAnswer[], questions: ScoredQuestion[], negativeMarking = 0): Tally {
  const byId = new Map(questions.map((q) => [String(q._id), q]));
  let raw = 0, total = 0, correctCount = 0, wrongCount = 0, skippedCount = 0, pending = 0;
  for (const a of answers) {
    const q = byId.get(String(a.questionId));
    if (!q) continue;
    total += q.marks;
    const answered = q.questionType === "practical" ? Boolean(a.submittedCode?.trim()) : Boolean(a.selectedAnswer);
    if (!answered) { skippedCount++; continue; }
    if (a.needsReview) { pending++; continue; }
    raw += a.marksEarned ?? 0;
    if (a.isCorrect) correctCount++;
    else {
      wrongCount++;
      // Partly correct code keeps its marks; only a zero-mark answer is penalised.
      if (!a.marksEarned) raw -= q.negativeMark || negativeMarking || 0;
    }
  }
  const score = Math.max(0, round2(raw));
  return { score, percentage: total ? round2((score / total) * 100) : 0, correctCount, wrongCount, skippedCount, pending };
}
const round2 = (n: number) => Math.round(n * 100) / 100;

/* ---- Monitoring ---- */
export const SIGNALS = {
  tab_hidden: { label: "Left the exam tab", weight: 12 },
  window_blur: { label: "Clicked outside the exam", weight: 6 },
  fullscreen_exit: { label: "Left full screen", weight: 8 },
  paste: { label: "Pasted text", weight: 10 },
  copy: { label: "Copied text", weight: 6 },
  shortcut: { label: "Used a blocked shortcut", weight: 5 },
  second_device: { label: "Opened on another device or tab", weight: 25 },
  returned: { label: "Came back to the exam", weight: 0 },
  offline: { label: "Lost connection", weight: 0 },
  large_insert: { label: "Large block of code appeared at once", weight: 14 },
} as const;
export type Signal = keyof typeof SIGNALS;
export const isSignal = (s: string): s is Signal => s in SIGNALS;

/** Copy and shortcuts matter less, and a dropped connection is nobody's fault. */
export const countsAsViolation = (s: Signal) => SIGNALS[s].weight >= 6;

/**
 * Leaving the exam. The student is warned each time, and the one after the last warning ends the exam with the answers saved so far.
 * Switching tab in full screen reports two things at once, so whatever comes within a few seconds is the same leaving.
 */
export const MAX_LEAVES = 4, SAME_LEAVE_MS = 4000;
export const isLeaving = (s: string) => s === "tab_hidden" || s === "window_blur" || s === "fullscreen_exit";
export function countLeaves(events: { type: string; at: Date | string | number }[]) {
  let n = 0, last = -Infinity;
  for (const at of events.filter((e) => isLeaving(e.type)).map((e) => +new Date(e.at)).sort((a, b) => a - b)) if (at - last > SAME_LEAVE_MS) { n++; last = at; }
  return n;
}

export interface RiskEvent { type: string; durationMs?: number }
/** 0–100. Repeats add less each time, and long absences add more than brief ones. */
export function riskScore(events: RiskEvent[]) {
  const seen: Record<string, number> = {};
  let score = 0;
  for (const e of events) {
    if (!isSignal(e.type)) continue;
    const n = (seen[e.type] = (seen[e.type] ?? 0) + 1);
    const away = Math.min(2, 1 + (e.durationMs ?? 0) / 60_000);
    score += (SIGNALS[e.type].weight * away) / Math.sqrt(n);
    // Leaving is reported at once; how long it lasted is only known on return.
    if (e.type === "returned") score += Math.min(15, (e.durationMs ?? 0) / 8_000);
  }
  return Math.min(100, Math.round(score));
}
export const riskBand = (score: number): "high" | "medium" | "low" => (score >= 50 ? "high" : score >= 20 ? "medium" : "low");

export function defaultMonitoring(exam: { monitoring?: MonitoringLevel; kind?: string }): MonitoringLevel {
  return exam.monitoring ?? (exam.kind === "quiz" ? "off" : "standard");
}
