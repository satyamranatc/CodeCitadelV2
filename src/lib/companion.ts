/** Aethria in person: what it can do, what it can say back, and the small games. Shared by the page and the server, so nothing here is secret. */
import type { ActName } from "./aethria-acts";
import type { Beat } from "./board";
import type { Lang } from "./career";
import { warmFor, type Quiz } from "./warm-up";

export type CompanionMode = "talk" | "teach" | "viva";
export const COMPANION_MODES: Record<CompanionMode, { name: string; about: string; topic: boolean }> = {
  talk: { name: "Just talk", about: "Ask a doubt, or tell Aethria about your day.", topic: false },
  teach: { name: "Teach me", about: "One topic in small steps, with a question now and then.", topic: true },
  viva: { name: "Quiz me", about: "Aethria asks, you answer out loud, and you hear what was missing.", topic: true },
};
export const COMPANION_TOPICS = ["Python loops", "SQL joins", "What an API is", "HTML forms", "Java classes and objects", "How a neural network learns", "Git commits", "The box model in CSS"];

/** What Aethria may do with its body while it answers. */
export const GESTURES = ["none", "wave", "jump", "spin", "hug", "dance", "star", "wink", "curious"] as const satisfies readonly (ActName | "none")[];
export type Gesture = (typeof GESTURES)[number];

export interface Board { title: string; points: string[]; code: string }
/** A question with up to four answers, given with one to four fingers. */
export interface FingerCheck { question: string; code?: string; options: string[]; right: number; why: string }
export interface CompanionTurn { who: "you" | "aethria"; text: string }
export interface CompanionReply {
  /** What the student said, as it was understood. */ heard: string; /** What is in a picture they showed, so that the talk can go on about it. */ saw: string;
  reply: string; /** The same for the voice, with Hindi in its own letters. */ say: string;
  act: Gesture; board: Board | null; /** What goes on the large board, beat by beat. */ lesson: { title: string; beats: Beat[] } | null; check: FingerCheck | null; /** Chapters in Notes about this. */ read: { path: string; title: string; subject: string }[];
}
/** As much of the talk as Aethria needs to follow it. The server takes no more than this. */
export const RECALL = 12, TURN_CHARS = 700, ASK_CHARS = 1500, SCENE_CHARS = 900;
export const recentTurns = (turns: CompanionTurn[]) => turns.slice(-RECALL).map((t) => ({ who: t.who, text: t.text.slice(0, TURN_CHARS) }));

/** Tells Whisper what it is about to hear, so that names and terms are written the way they are here. */
export const sceneOf = (topic: string) => `A student talks with Aethria about ${topic || "programming and studies"}.`;

/** In Hinglish the voice needs Hindi in its own letters. Aethria never calls itself he or she. */
const HELLO: Record<Lang, Record<CompanionMode, [show: string, say: string]>> = {
  english: {
    talk: ["Hi NAME! I made it. Ask me anything, or just tell me about your day.", ""],
    teach: ["Hi NAME! Today’s topic is TOPIC. What do you know about it already?", ""],
    viva: ["Hi NAME! I’ll ask, you answer out loud. We start with TOPIC. Ready?", ""],
  },
  hinglish: {
    talk: ["Hi NAME! Aa gaye hum. Kuch bhi poochhiye, ya apna din bataiye.", "Hi NAME! आ गए हम। कुछ भी पूछिए, या अपना दिन बताइए।"],
    teach: ["Hi NAME! Aaj ka topic hai TOPIC. Iske baare mein aapko kya pata hai?", "Hi NAME! आज का topic है TOPIC। इसके बारे में आपको क्या पता है?"],
    viva: ["Hi NAME! Sawaal mere, jawaab aapke. TOPIC se shuru karte hain. Ready?", "Hi NAME! सवाल मेरे, जवाब आपके। TOPIC से शुरू करते हैं। Ready?"],
  },
};
/** The first words. They are ready-made, so the talk begins at once and costs nothing. */
export function helloFor(mode: CompanionMode, lang: Lang, name: string, topic: string) {
  const fill = (s: string) => s.replace("NAME", name).replace("TOPIC", topic), [show, say] = HELLO[lang][mode];
  return { show: fill(show), say: fill(say || show) };
}

/** What is said, in two pieces: a first sentence to begin with, and the rest. Short words stay whole. */
export function inPieces(text: string): string[] {
  const t = text.trim().slice(0, 1200); if (t.length < 90) return t ? [t] : [];
  const end = /^[\s\S]{24,}?[.!?।](?=\s)/.exec(t)?.[0]; return end && t.length - end.length > 20 ? [end, t.slice(end.length).trim().slice(0, 690)] : [t.slice(0, 690)];
}

/* ---- Games. None of them needs AI, so they always work. ---- */
export function mixed<T>(list: readonly T[], luck: () => number = Math.random): T[] {
  const l = [...list]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(luck() * (i + 1)); [l[i], l[j]] = [l[j]!, l[i]!]; } return l;
}
export const QUIZ_SUBJECTS = [["python", "Python"], ["java", "Java"], ["web", "Web"], ["sql", "SQL"], ["data analysis", "Data"], ["computers", "Computers"]] as const;
/** Five questions from the ones that already keep a waiting class busy, with the answers in a new order. */
export const quizFor = (subject: string, luck: () => number = Math.random): FingerCheck[] => mixed(warmFor(subject).quizzes, luck).slice(0, 5).map((q: Quiz) => {
  // "All of them can" only makes sense at the end, so those keep their order.
  const order = q.options.some((o) => /^(all|none|any)\b/i.test(o)) ? q.options.map((_, i) => i) : mixed(q.options.map((_, i) => i), luck);
  return { question: q.q, code: q.code, options: order.map((i) => q.options[i]!), right: order.indexOf(q.right), why: q.why };
});

export interface CatchRound { ask: string; right: string[]; wrong: string[]; why: string }
export const CATCH: CatchRound[] = [
  { ask: "Catch the Python keywords", right: ["for", "while", "if", "def", "return", "class", "import"], wrong: ["loop", "repeat", "function", "print", "input", "then"], why: "print and input are functions, not keywords." },
  { ask: "Catch what can’t change in Python", right: ["int", "str", "tuple", "float", "bool"], wrong: ["list", "dict", "set"], why: "A list, a dict and a set can change after they are made." },
  { ask: "Catch the real HTML tags", right: ["<a>", "<p>", "<ul>", "<img>", "<form>", "<nav>"], wrong: ["<link-to>", "<text>", "<box>", "<picture-of>", "<page>"], why: "A link is <a>, and a box is usually a <div>." },
  { ask: "Catch the even binary numbers", right: ["10", "100", "110", "1000", "1010"], wrong: ["1", "11", "101", "111", "1001"], why: "An even binary number ends in 0." },
  { ask: "Catch the SQL that reads or sorts", right: ["SELECT", "WHERE", "ORDER BY", "FROM", "GROUP BY"], wrong: ["DELETE", "DROP", "UPDATE", "INSERT"], why: "The others change the data or remove it." },
  { ask: "Catch what JavaScript treats as false", right: ["0", '""', "null", "undefined", "NaN"], wrong: ['"0"', "[]", "{}", '"false"', "-1"], why: "Any text with something in it counts as true, even \"false\"." },
];

/** What Aethria may see in one look, already worked out. */
export interface Look { hands: number; gestures: string[]; smile: number; handsUp: boolean; oneUp: boolean; wide: boolean; lean: boolean }
export const COPY: { name: string; tip: string; act: ActName; ok: (s: Look) => boolean }[] = [
  { name: "Both hands up", tip: "Higher than your head", act: "stretch", ok: (s) => s.handsUp },
  { name: "Thumbs up", tip: "Show it to the camera", act: "star", ok: (s) => s.gestures.includes("Thumb_Up") },
  { name: "Arms out wide", tip: "Like an aeroplane", act: "spin", ok: (s) => s.wide },
  { name: "Big smile", tip: "A real one", act: "wink", ok: (s) => s.smile > 0.5 },
  { name: "One hand up", tip: "You know the answer", act: "wave", ok: (s) => s.oneUp },
  { name: "Peace sign", tip: "Two fingers", act: "wink", ok: (s) => s.gestures.includes("Victory") },
  { name: "Lean to one side", tip: "Stretch it out", act: "curious", ok: (s) => s.lean },
];
