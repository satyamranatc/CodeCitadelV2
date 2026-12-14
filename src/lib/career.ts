/** Rules for resumes and practice interviews that need no server: what can be counted is counted here, and only judgement is left to the AI. */

export const FOCUS = {
  mixed: { name: "Full interview", about: "Your projects, technical questions and a few about you" },
  technical: { name: "Technical", about: "Concepts, problem solving and how you would build things" },
  resume: { name: "My resume", about: "Deep questions on the projects and skills you listed" },
  people: { name: "HR round", about: "Motivation, teamwork and how you handle situations" },
} as const;
export type Focus = keyof typeof FOCUS;
export const LEVELS = {
  easy: { name: "Easy", about: "The basics, one idea at a time" },
  medium: { name: "Medium", about: "How and why, with examples" },
  hard: { name: "Hard", about: "Trade-offs, edge cases and pressure" },
} as const;
export type Level = keyof typeof LEVELS;
/** Interviews from before there were levels asked for years of experience instead. */
export const levelOf = (l: string): Level => (Object.hasOwn(LEVELS, l) ? (l as Level) : l === "mid" ? "hard" : l === "junior" ? "medium" : "easy");
export const LANGS = { english: { name: "English", about: "Simple, clear English" }, hinglish: { name: "Hinglish", about: "Hindi with English tech words" } } as const;
export type Lang = keyof typeof LANGS;
export const LENGTHS = [5, 8, 12] as const;
export const JOBS = ["Frontend developer", "Backend developer", "Full stack developer", "MERN stack developer", "Python developer", "Java developer", "Data analyst", "Data scientist", "Machine learning engineer", "DevOps engineer", "Software tester", "Software engineer"];
/** Who asks the questions aloud. The ids are Cartesia voices. */
export const VOICES = {
  skylar: { name: "Skylar", about: "American accent", hindi: false, she: true, id: "db6b0ed5-d5d3-463d-ae85-518a07d3c2b4", language: "en" },
  kavita: { name: "Kavita", about: "Indian accent", hindi: true, she: true, id: "56e35e2d-6eb6-4226-ab8b-9776515a7094", language: "hi" },
  krishna: { name: "Krishna", about: "Indian accent", hindi: true, she: false, id: "c63361f8-d142-4c62-8da7-8f8149d973d6", language: "en" },
} as const;
export type Voice = keyof typeof VOICES;

export const FILE_MB = 4, ANSWER_CHARS = 6000, SPEAK_SECONDS = 180;

export interface Check { label: string; ok: boolean; fix: string; worth: number }
export interface Need { skill: string; must: boolean; found: boolean }
export type ScoreKey = "ats" | "skills" | "projects" | "impact" | "writing" | "match";
export interface ResumeReport {
  overall: number; scores: Record<Exclude<ScoreKey, "match">, number> & { match: number | null }; notes: Partial<Record<ScoreKey, string>>; checks: Check[]; summary: string;
  skills: { shown: string[]; add: string[] }; projects: { name: string; score: number; good: string; improve: string }[];
  grammar: { before: string; after: string; why: string }[]; rewrites: { before: string; after: string }[];
  strengths: string[]; weaknesses: string[]; steps: { title: string; how: string }[]; needs: Need[]; matchAdvice: string;
}
export interface InterviewReport {
  overall: number; scores: { knowledge: number; communication: number; focus: number }; summary: string;
  strengths: string[]; improve: { title: string; how: string }[]; practise: { topic: string; why: string }[];
}

export const clamp = (n: number, max = 100) => Math.min(max, Math.max(0, Math.round(Number.isFinite(n) ? n : 0)));
export const band = (score: number) => (score >= 80 ? "Strong" : score >= 65 ? "Good" : score >= 45 ? "Needs work" : "Weak");
/** Case, spacing and punctuation ignored, so a quote matches even when the PDF broke a line inside it. "C++", "C#" and ".NET" keep what makes them different. */
export const plainText = (s: string) => ` ${s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim()} `;
export const says = (text: string, phrase: string) => { const p = plainText(phrase); return p.trim() !== "" && plainText(text).includes(p); };

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g;
/** Ten digits with or without a country code, however they are spaced. A pair of years followed by marks is not one. */
const PHONE = /(?<!\d)(?!(?:19|20)\d\d ?[-.] ?(?:19|20)?\d\d\b)(?:\+?\(?\d{1,3}\)?[ .-]{0,2})?\(?\d(?:[ ().-]{0,2}\d){9}(?!\d)/g;
/** Contact details are never needed to judge a resume, so they are taken out before it leaves the server. */
export const withoutContacts = (text: string) => text.replace(EMAIL, "[email]").replace(PHONE, "[phone]");

const NUMBER = /\d+(?:[.,]\d+)*|\b(?:two|three|four|five|six|seven|eight|nine|ten|twelve|twenty|fifty|hundreds?|thousands?)\b/gi;
/** True when a rewritten line has a number the resume never gave. Placeholders like [number of users] are fine. */
export const addsNumbers = (after: string, resume: string) => { const had = new Set((resume.match(NUMBER) ?? []).map((n) => n.toLowerCase())); return (after.replace(/\[[^\]]*\]/g, "").match(NUMBER) ?? []).some((n) => !had.has(n.toLowerCase())); };

const heading = (text: string, words: string) => new RegExp(String.raw`(?:^|\n)\W*(?:[\p{L}&]+[ \t]+){0,2}(?:${words})\b[^\n]{0,30}(?:\n|$)`, "iu").test(text);
/** What the software that sorts applications needs, looked for directly rather than guessed. */
export function atsChecks(text: string, pages: number | null): Check[] {
  const words = text.split(/\s+/).filter(Boolean).length, bad = (text.match(/[�-]/g) ?? []).length;
  const has = (re: RegExp) => new RegExp(re.source, "i").test(text), phone = text.match(PHONE) !== null;
  return [
    { label: "Text can be read", worth: 20, ok: words >= 80 && bad / Math.max(1, text.length) < 0.01, fix: "Export the resume from Word or Google Docs instead of a design tool, so the letters aren’t drawn as shapes." },
    { label: "Email address", worth: 12, ok: has(EMAIL), fix: "Add your email at the top, outside any header or text box." },
    { label: "Phone number", worth: 10, ok: phone, fix: "Add a phone number near your email." },
    { label: "Education section", worth: 10, ok: heading(text, "education|academics?|qualifications?"), fix: "Give your studies a line of their own titled Education." },
    { label: "Skills section", worth: 10, ok: heading(text, "skills?|technologies|tech stack|expertise|proficienc(?:y|ies)"), fix: "List your tools under a plain heading: Skills." },
    { label: "Projects or experience section", worth: 12, ok: heading(text, "projects?|experience|employment|internships?|work history"), fix: "Use the heading Projects or Experience. Creative names are skipped by the software." },
    { label: "Link to your work", worth: 8, ok: has(/github|linkedin|gitlab|leetcode|https?:\/\/|www\.|portfolio/), fix: "Add your GitHub or LinkedIn address, written out in full." },
    { label: "Right length", worth: 10, ok: words >= 180 && words <= 1000 && (pages ?? 1) <= 2, fix: words < 180 ? "This is very short. Say what each project does and what you did in it." : "Keep it to one page, two at most." },
    { label: "Dates", worth: 8, ok: has(/\b(?:19|20)\d\d\b/), fix: "Give each course, job and project a month and year." },
  ];
}
export const atsScore = (checks: Check[]) => clamp((checks.reduce((n, c) => n + (c.ok ? c.worth : 0), 0) / checks.reduce((n, c) => n + c.worth, 0)) * 100);
/** Required skills count twice as much as the nice-to-have ones. */
export function matchScore(needs: Need[]) {
  const worth = (n: Need) => (n.must ? 2 : 1), total = needs.reduce((s, n) => s + worth(n), 0);
  return total ? clamp((needs.reduce((s, n) => s + (n.found ? worth(n) : 0), 0) / total) * 100) : null;
}
export function overallScore(s: ResumeReport["scores"]) {
  const base = s.ats * 0.25 + s.skills * 0.2 + s.projects * 0.2 + s.impact * 0.2 + s.writing * 0.15;
  return clamp(s.match === null ? base : base * 0.75 + s.match * 0.25);
}

export type AskKind = "opening" | "resume" | "technical" | "people";
/** The shape of an interview is fixed here, so each one is balanced. What is asked, and how hard, follows from the answers. */
export function kindOf(n: number, focus: Focus, hasResume: boolean): AskKind {
  if (n === 0) return "opening";
  const order: AskKind[] = focus === "technical" ? ["technical"] : focus === "people" ? ["people"] : focus === "resume" ? ["resume"] : ["resume", "technical", "technical", "people"];
  const kind = order[(n - 1) % order.length]!;
  return kind === "resume" && !hasResume ? "technical" : kind;
}

/** How someone sat through one question: how often and how long they left the page, and the share of the time their face was in view and their eyes were on the screen. No picture is kept. */
export interface Watch { left: number; away: number; seen: number | null; eyes: number | null; /** Times it stopped because they looked away, left the picture or weren't alone. */ warned?: number }
/** Leaving the page this many times ends an interview. */
export const MOST_LEFT = 3;
export interface Turn { question: string; /** The same question spelled for a Hindi voice. */ say?: string; watch?: Watch | null; topic: string; kind: AskKind; followUp: boolean; answer: string | null; spoken: boolean; seconds: number; score: number | null; good: string; missing: string; better: string }
export const knowledge = (turns: Pick<Turn, "score">[]) => { const s = turns.filter((t) => t.score !== null); return s.length ? clamp((s.reduce((n, t) => n + t.score!, 0) / s.length) * 10) : 0; };
export const interviewScore = (s: InterviewReport["scores"]) => clamp(s.knowledge * 0.6 + s.communication * 0.25 + s.focus * 0.15);
/** Speed and filler words, from spoken answers long enough to mean something. */
export function speaking(turns: Pick<Turn, "answer" | "spoken" | "seconds">[]) {
  const said = turns.filter((t) => t.spoken && t.answer && t.seconds >= 5), seconds = said.reduce((n, t) => n + t.seconds, 0), text = said.map((t) => t.answer).join(" ");
  if (seconds < 15) return null;
  return { perMinute: Math.round(text.split(/\s+/).filter(Boolean).length / (seconds / 60)), fillers: (text.match(/\b(?:u+m+|u+h+|hmm+|basically|actually|you know|i mean|matlab)\b/gi) ?? []).length };
}

/** The whole interview from its questions. Null where the camera was off. */
export function presence(turns: Pick<Turn, "watch">[]) {
  const all = turns.flatMap((t) => t.watch ?? []), mean = (k: "seen" | "eyes") => { const l = all.flatMap((w) => w[k] ?? []); return l.length ? clamp(l.reduce((a, b) => a + b, 0) / l.length) : null; };
  return { left: all.reduce((n, w) => n + w.left, 0), away: Math.round(all.reduce((n, w) => n + w.away, 0)), seen: mean("seen"), eyes: mean("eyes"), warned: all.reduce((n, w) => n + (w.warned ?? 0), 0), known: all.length > 0 };
}

/** A .docx is a zip, and a tiny one can unpack to gigabytes. This reads the sizes it declares without unpacking anything. */
export function unzippedSize(bytes: Uint8Array) {
  const v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength); let total = 0, files = 0;
  for (let i = 0; i + 46 <= bytes.length; i++) if (v.getUint32(i, true) === 0x02014b50) { total += v.getUint32(i + 24, true); files++; i += 45; }
  return files ? total : null;
}
