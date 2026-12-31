/** When Aethria may come out and walk about the site, and what it is in the mood for. The drawing and the walking are in aethria-roams.tsx. */

/** Only pages people browse. Never where somebody writes, reads something long, takes an exam, is in a class or is talking to someone. */
const OPEN = [
  /^\/$/, /^\/(dashboard|classes|exams|community|news|practice|problems|roadmap|notes|learn|projects|leaderboard|results|timetable|career|communication|lectures|data-lab|javascript|react|settings|certificates|labs)$/,
  /^\/classes\/[a-f\d]{24}(\/(classwork|people|grades|syllabus|lectures))?$/, /^\/notes\/[\w-]+$/, /^\/(learn|course)\/[\w-]+$/, /^\/community\/(groups|activity)$/,
  // Management's lists. Never one student's page or one exam's report: those are about somebody's marks.
  /^\/(attendance|share|meetings)$/, /^\/share\/(notes|courses|codes)$/, /^\/management\/(students|teachers|classrooms|exams|performance|reports)$/,
];
export const mayRoam = (path: string) => OPEN.some((r) => r.test(path));

export type Scene = "peek" | "stroll" | "hopper" | "inspect" | "nap" | "seek" | "show" | "knock" | "dash" | "vanish" | "surf" | "wave" | "tickle" | "shove" | "movie" | "hang" | "side" | "catch" | "dance" | "smash" | "munch" | "heist" | "care" | "joke" | "quote" | "greet";
/** The wild ones: it runs, vanishes, plays with the cards and buttons themselves, tries to break, eat or steal one, hangs from the top of the screen or wants to be caught. */
export const WILD: Scene[] = ["dash", "vanish", "surf", "wave", "tickle", "shove", "movie", "hang", "side", "catch", "dance", "smash", "munch", "heist"];
/** These work with a single place to stand on. */
export const ALONE: Scene[] = ["surf", "dash", "movie", "hang", "side", "dance", "smash", "munch", "heist"];
export const SCENES: Scene[] = ["peek", "stroll", "hopper", "inspect", "nap", "seek", "show", "knock", "care", "joke", "quote", ...WILD];
const NEEDS_TWO: Scene[] = ["hopper", "seek", "vanish", "wave", "shove", "catch"];
/** How far a thing may tilt, in degrees, so that its corners never move more than `most` pixels, however wide it is. */
export const tilt = (width: number, most = 5) => Math.min(3, (Math.asin(Math.min(1, (most * 2) / Math.max(1, width))) * 180) / Math.PI);
/** Kept in this browser only. `away` is the days it was sent home. */
export interface Memory { last: number; day: string; count: number; scenes: Scene[]; /** The quotes she said lately, by their place in the list. */ quotes: number[]; away: string[] }
export const FRESH: Memory = { last: 0, day: "", count: 0, scenes: [], quotes: [], away: [] };
const MINUTE = 60_000, MOST_A_DAY = 30;

/** How long until the next visit, or null for not today. Each visit in a day makes the next one a little rarer, up to five minutes. `luck` is from 0 to 1. */
export function nextVisit(m: Memory, now: number, today: string, luck: number): number | null {
  // Sent home on three days: it understands, and stays home for a month.
  if (m.away.includes(today) || (m.away.length >= 3 && now - Date.parse(m.away.at(-1)!) < 30 * 24 * 60 * MINUTE)) return null;
  const count = m.day === today ? m.count : 0;
  if (count >= MOST_A_DAY) return null;
  return Math.max(0, m.last + Math.min(5, 0.75 + count * 0.25) * MINUTE - now) + (8 + luck * 20) * 1000;
}
/** Something it hasn't done lately. */
export function pickScene(m: Memory, luck: number, places: number): Scene {
  const able = SCENES.filter((s) => places > 1 || !NEEDS_TWO.includes(s)), fresh = able.filter((s) => !m.scenes.slice(-4).includes(s)), from = fresh.length ? fresh : able;
  return from[Math.min(from.length - 1, Math.floor(luck * from.length))]!;
}
export const visited = (m: Memory, now: number, today: string, scene: Scene): Memory => ({ ...m, last: now, day: today, count: (m.day === today ? m.count : 0) + 1, scenes: [...m.scenes, scene].slice(-6) });
/** Half of the list has to pass before a quote may come back. */
export const quoted = (m: Memory, at: number, all: number): Memory => ({ ...m, quotes: [...m.quotes.filter((q) => q !== at), at].slice(-Math.floor(all / 2)) });
export const sentHome = (m: Memory, today: string): Memory => ({ ...m, away: [...m.away.filter((d) => d !== today), today].slice(-3) });

/** Always the same number from 0 up to 1 for the same words, spread evenly. */
export function luckOf(words: string) { let h = 2166136261; for (const c of words) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
/** She brings up a teacher's recommendation on about one day in this many, a different day for everybody. */
export const REMIND_ONE_IN = 3;
export const HEY = ["Hey, did you see this?", "Psst. Did you see this one?", "A teacher left this for you."];

const SAID: [RegExp, string[]][] = [
  [/^\/dashboard/, ["Home sweet home, {you}.", "I tidied up while you were away.", "Everything important is on this page. And me."]],
  [/^\/management\/students/, ["Every name here is somebody’s whole world.", "One kind call can turn a week around.", "So many bright faces, {you}."]],
  [/^\/management\/teachers/, ["Behind every class, a teacher and cold chai.", "Tell one of them well done today.", "Teachers debug people. Much harder than code."]],
  [/^\/management\/(exams|performance|reports)/, ["Behind each bar, somebody is trying.", "Numbers look better with a smile, {you}.", "I polished this chart with my ribbon."]],
  [/^\/management\/classrooms/, ["So many classes. So many good questions.", "I sat in the last row of each one."]],
  [/^\/attendance/, ["Present! I’m always present.", "Did you count me, {you}? I was here."]],
  [/^\/share/, ["Good notes travel fast.", "Send one, {you}. Make somebody’s evening.", "One link, one happier student."]],
  [/^\/$/, ["Psst. The good part is inside.", "I live here. Rent is one semicolon a month."]],
  [/^\/(practice|problems|data-lab|javascript|react|labs|projects)/, ["Pick the one that scares you a little.", "I'll hold the brackets. You write the logic.", "Read it twice, code it once."]],
  [/^\/(notes|learn|lectures|roadmap|communication)/, ["One chapter. Then chai.", "I dusted this shelf myself.", "This one is good. I read it in 0.2 seconds."]],
  [/^\/(exams|results|leaderboard)/, ["Marks are a photo, not the film.", "Deep breath. You've got this.", "I'm not looking at your marks. Okay, one look."]],
  [/^\/(community|news)/, ["Say something nice to someone today.", "So many people! I only have two arms.", "I came for the gossip. There is only code."]],
  [/^\/classes/, ["Is the class starting? I saved a seat.", "First bench or last bench? I sit on buttons."]],
  [/^\/timetable/, ["I made time. You made a timetable. Respect."]],
];
const ANYWHERE = ["Don't mind me, just checking the pixels.", "This button is very comfortable.", "Is this card load-bearing?", "I was never here.", "Drink some water, champion.", "Shh. I'm testing gravity."];
export const linesFor = (path: string) => [...(SAID.find(([r]) => r.test(path))?.[1] ?? []), ...ANYWHERE];

/** A jump from one place to another as a thrown ball flies: even steps in time, a curve in height. */
export function arc(from: { x: number; y: number }, to: { x: number; y: number }, ceiling = -Infinity, steps = 16) {
  const far = Math.hypot(to.x - from.x, to.y - from.y), top = Math.max(ceiling, Math.min(from.y, to.y) - 34 - far * 0.14);
  // The height that makes the highest point of the curve stand at `top`.
  const a = Math.max(0, from.y - top), b = Math.max(0, to.y - top), lift = a + b + 2 * Math.sqrt(a * b);
  const points = Array.from({ length: steps + 1 }, (_, i) => { const t = i / steps; return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t - lift * t * (1 - t) }; });
  return { points, ms: Math.round(Math.min(980, 430 + far * 0.65)) };
}
