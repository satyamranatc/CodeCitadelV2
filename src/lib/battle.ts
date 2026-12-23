/** Two people, the same questions, one clock. Everything here is plain sums, so it can be tested without a database. */
export const KINDS = {
  logic: { name: "Questions", about: "Small programs, in the language you like", one: "question", sizes: [{ count: 3, minutes: 10, name: "Quick" }, { count: 5, minutes: 20, name: "Long" }] },
  design: { name: "Web design", about: "Copy a design with HTML and CSS", one: "design", sizes: [{ count: 1, minutes: 10, name: "Quick" }, { count: 2, minutes: 20, name: "Long" }] },
  data: { name: "Data", about: "SQL first, then pandas and charts", one: "question", sizes: [{ count: 3, minutes: 12, name: "Quick" }, { count: 5, minutes: 20, name: "Long" }] },
} as const;
export type BattleKind = keyof typeof KINDS;
export const KIND_IDS = Object.keys(KINDS) as [BattleKind, ...BattleKind[]];
/** "3 questions, 10 minutes". Battles from before there were kinds are all questions. */
export const sizeLine = (b: { kind: BattleKind; count: number; minutes: number }) => `${b.count} ${KINDS[b.kind].one}${b.count === 1 ? "" : "s"}, ${b.minutes} minutes`;
/** How long a challenge waits for an answer. Every open page asks for news within 20 seconds, so nobody misses one. */
export const ASK_SECONDS = 90;
/** Long enough for both screens to arrive before the questions do. */
export const COUNTDOWN_SECONDS = 7;
/** An answer sent on the last second still has to travel. */
export const GRACE_MS = 6000;
/** A page says it is there every few seconds, or every 20 outside Battle. */
export const ONLINE_MS = 60_000;

export interface Tally { passed: number; total: number; tries: number; /** Milliseconds from the start until it was solved. */ at: number | null }
export type Side = "a" | "b";
export const solvedIn = (m: Tally[]) => m.filter((x) => x.at !== null).length;
const tests = (m: Tally[]) => m.reduce((n, x) => n + x.passed, 0), lastAt = (m: Tally[]) => Math.max(0, ...m.map((x) => x.at ?? 0));
/** More questions solved wins. Then whoever solved their last one first. If nobody solved any, more tests passed. */
export function winnerOf(a: Tally[], b: Tally[]): Side | null {
  const by = solvedIn(b) - solvedIn(a) || (solvedIn(a) ? lastAt(a) - lastAt(b) : tests(b) - tests(a));
  return by < 0 ? "a" : by > 0 ? "b" : null;
}
/** How far along the road someone is, out of 100. Tests that pass count a little, so the race moves before the first solve. */
export const along = (m: Tally[]) => (m.length ? (m.reduce((n, x) => n + (x.at !== null ? 1 : x.total ? (x.passed / x.total) * 0.6 : 0), 0) / m.length) * 100 : 0);
export const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

export interface Fighter { id: string; name: string; photo?: string }
/** Topics to choose from, each with its questions. */
export interface BattleTopic { id: string; name: string; items: { id: string; title: string }[] }
export type BattleMenu = Record<BattleKind, BattleTopic[]>;
/** What was chosen: a topic, or one question by name. */
export interface About { name: string; one: boolean }
export const aboutLine = (a: About) => `${a.one ? "Question" : "Topic"}: ${a.name}`;
export interface AskView { id: string; who: Fighter; kind: BattleKind; /** Null when the questions are a surprise. */ about: About | null; /** Asked to everyone who is online. The first yes gets it. */ open: boolean; count: number; minutes: number; /** Milliseconds left to answer. */ left: number }
export interface Lobby { online: (Fighter & { busy: boolean })[]; asked: AskView[]; sent: AskView | null; live: string | null; visible: boolean }
export interface PastBattle { id: string; who: Fighter; kind: BattleKind; about: About | null; mine: number; theirs: number; count: number; result: "won" | "lost" | "draw"; at: string }
export interface BattleView {
  id: string; kind: BattleKind; v: number; state: "on" | "over"; me: Fighter; rival: Fighter; mine: Tally[]; theirs: Tally[];
  /** Counted from now, because the clock on a phone can be minutes off. */
  startsIn: number; endsIn: number; minutes: number; result: "won" | "lost" | "draw" | null; /** Who gave up, when somebody did. */ quit: "me" | "rival" | null; items: { id: string; title: string; /** Where it lives in Practice. */ href: string }[];
}
