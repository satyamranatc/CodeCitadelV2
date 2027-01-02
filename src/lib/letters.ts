import type { LetterDoc } from "./types";
import type { Tone } from "@/components/ui";

/**
 * Complaints, suggestions and feedback. A student writes, and only The Architect and management read it. In the code one of them is
 * called a letter. Everything here is pure, so the page, the server and the tests say the same.
 */
export const LETTER_KINDS = { complaint: "Complaint", suggestion: "Suggestion", feedback: "Feedback" } as const;
export type LetterKind = keyof typeof LETTER_KINDS;
export const LETTER_KIND_IDS = Object.keys(LETTER_KINDS) as [LetterKind, ...LetterKind[]];

export const LETTER_TOPICS = { teaching: "Teaching", classes: "Classes and timings", exams: "Exams and marks", fees: "Fees and office", labs: "Labs and computers", website: "CodeCitadel website", placement: "Placements", safety: "Behaviour and safety", other: "Something else" } as const;
export type LetterTopic = keyof typeof LETTER_TOPICS;
export const LETTER_TOPIC_IDS = Object.keys(LETTER_TOPICS) as [LetterTopic, ...LetterTopic[]];

/** `sent` until the office opens it. `closed` is for what can't be done, and always comes with the reason. */
export const LETTER_STATES = ["sent", "seen", "working", "solved", "closed"] as const;
export type LetterState = (typeof LETTER_STATES)[number];
/** What the student reads, and what the office reads. */
export const STATE_WORDS: Record<LetterState, string> = { sent: "Sent", seen: "Seen", working: "In progress", solved: "Solved", closed: "Closed" };
export const OFFICE_WORDS: Record<LetterState, string> = { ...STATE_WORDS, sent: "New", seen: "Opened" };
export const STATE_TONE: Record<LetterState, Tone> = { sent: "warn", seen: "neutral", working: "gold", solved: "brand", closed: "neutral" };
export const isOpen = (s: LetterState) => s !== "solved" && s !== "closed";
export const OPEN_STATES = LETTER_STATES.filter(isOpen);

export const LETTER_TITLE = 120, LETTER_TEXT = 3000, ANSWER_TEXT = 2000, NOTE_TEXT = 1000, LETTERS_A_DAY = 10;
/** Something about a person's safety can't wait behind a broken fan. */
export const isUrgent = (l: { topic: LetterTopic; state: LetterState }) => l.topic === "safety" && isOpen(l.state);
/** The office has to do something: it is new, or the student wrote again after the last answer. */
export const waitsForOffice = (l: { state: LetterState; waits: boolean }) => l.state === "sent" || (l.waits && isOpen(l.state));

/** One step in the life of a letter: words, a new state, or both. */
export interface StepView { office: boolean; name: string; text: string; to: LetterState | null; at: string }
export interface LetterView { id: string; kind: LetterKind; topic: LetterTopic; title: string; text: string; state: LetterState; steps: StepView[]; at: string; /** Answered since the student last opened it. */ news: boolean }
export interface OfficeLetter extends LetterView { note: string; waits: boolean; by: { id: string; name: string; photo?: string; classes: string[] } }

const DAY = 86_400_000;
const middle = (l: number[]) => { const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length ? (s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2) : null; };
type Counted = Pick<LetterDoc, "kind" | "topic" | "state" | "waits" | "createdAt" | "answeredAt" | "doneAt">;
/** The numbers on the overview. What came in and what was solved are counted in the last `days`, and what is open now is counted whatever its age. */
export function lettersReport(all: Counted[], days: number, now = Date.now()) {
  const since = now - days * DAY, came = all.filter((l) => +l.createdAt >= since), open = all.filter((l) => isOpen(l.state));
  const weeks = Math.max(1, Math.ceil(days / 7)), bars = Array.from({ length: weeks }, (_, i) => { const end = now - (weeks - 1 - i) * 7 * DAY; return { start: end - 7 * DAY, n: all.filter((l) => +l.createdAt > end - 7 * DAY && +l.createdAt <= end).length }; });
  const most = <K extends string>(ids: readonly K[], of: (l: Counted) => K) => ids.map((id) => ({ id, n: came.filter((l) => of(l) === id).length, open: open.filter((l) => of(l) === id).length })).filter((x) => x.n || x.open).sort((a, b) => b.n - a.n || b.open - a.open);
  return {
    fresh: all.filter((l) => l.state === "sent").length, waiting: all.filter(waitsForOffice).length, open: open.length, urgent: open.filter(isUrgent).length, came: came.length,
    solved: all.filter((l) => l.state === "solved" && l.doneAt && +l.doneAt >= since).length,
    /** Middle of the hours until the first answer, so one forgotten letter doesn't hide that the rest went fast. */
    hours: middle(came.flatMap((l) => (l.answeredAt ? [(+l.answeredAt - +l.createdAt) / 3_600_000] : []))),
    topics: most(LETTER_TOPIC_IDS, (l) => l.topic), kinds: most(LETTER_KIND_IDS, (l) => l.kind), bars,
  };
}
/** "40 min", "6 hours", "3 days". */
export const hoursInWords = (h: number) => { const say = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`; return h < 1 ? `${Math.max(1, Math.round(h * 60))} min` : h < 48 ? say(Math.round(h), "hour") : say(Math.round(h / 24), "day"); };

/** What the writing help can do. Nothing of it is ever sent by itself. */
export const HELP = { write: "Write it for me", fix: "Fix spelling and grammar", short: "Make it short and clear" } as const;
export type Help = keyof typeof HELP;
export const HELP_IDS = Object.keys(HELP) as [Help, ...Help[]];
/** Less than this is not yet something to work with. */
export const HELP_FROM = 12;
