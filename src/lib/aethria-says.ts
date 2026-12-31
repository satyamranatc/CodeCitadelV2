import { plural } from "./format";
import type { Prop } from "./aethria-moods";
import type { Role } from "./types";

/**
 * What Aethria says to one person: a greeting by name, small reminders, kind words, and now and then a joke with real numbers from CodeCitadel.
 * `{you}` stands for the name. No line begins with it, so a line still reads well when nobody has signed in.
 */

/** How a teacher or somebody from management has asked to be called. Only they can choose it: it is never guessed from a name. */
export const CALLS = ["sir", "maam", "name"] as const;
export type Call = (typeof CALLS)[number];
const TITLE = { sir: "Sir", maam: "Ma’am" } as const, firstOf = (name: string) => name.trim().split(/\s+/)[0] ?? "";
/** The three choices, each as it will sound: "Omkar Sir", "Omkar Ma’am", "Just Omkar". */
export const wayOf = (call: Call, name: string) => (call === "name" ? `Just ${firstOf(name)}` : `${firstOf(name)} ${TITLE[call]}`);
/** "Satyam Sir", "Priya Ma’am", or the first name alone. Empty for a name that says nothing. */
export function callOf(name: string, call?: Call | null) {
  const first = firstOf(name), ok = first.length > 1 && first.length <= 16 && !first.includes("@") && !/^new student$/i.test(name.trim());
  return ok ? `${first}${call === "sir" || call === "maam" ? ` ${TITLE[call]}` : ""}` : "";
}
export const toYou = (line: string, you: string) => (you ? line.replaceAll("{you}", you) : line.replace(/,? \{you\}/g, ""));

export type Care = [mood: Prop, line: string];
/** Small reminders to look after oneself. Each comes with the thing she does while she says it. */
const CARE: Care[] = [
  ["drink", "Drink water, {you}!"], ["drink", "Water break! I’ll go first."], ["drink", "Glug glug. Your turn, {you}."],
  ["stretch", "Stand up and stretch with me!"], ["stretch", "Shoulders down, {you}. Better, right?"], ["stretch", "Back straight! I’m a triangle, I know."],
  ["read", "Look far away for 20 seconds. Eyes say thanks."], ["shy", "Blink, {you}! Screens make us forget."],
];
const MORNING: Care[] = [["chai", "Did you have breakfast, {you}?"], ["chai", "Chai first, then the world."]];
const NOON: Care[] = [["chai", "Lunch time, {you}. Bugs can wait."], ["drink", "Hot day. Cold water. Good idea."]];
const EVENING: Care[] = [["chai", "Evening chai, {you}? You’ve earned it."], ["stretch", "Long day. One big stretch!"]];
const NIGHT: Care[] = [["shy", "It’s late, {you}. Sleep is a feature."], ["read", "One last page, then bed. Promise?"]];
/** The reminders that suit this hour in India. */
export const careFor = (hour: number): Care[] => [...(hour >= 22 || hour < 5 ? [...NIGHT, ...NIGHT] : hour < 11 ? MORNING : hour < 15 ? NOON : hour >= 17 ? EVENING : []), ...CARE];

/** Kind words. Her own, never a line from a film or a famous person. */
export const CHEER = [
  "You’re doing better than you think, {you}.", "Small steps count. I only take small ones.", "One good thing today is enough.", "Hard days make good stories later.",
  "I’m proud of you, {you}. No reason needed.", "Slow is fine. Stopping for chai is fine too.", "You showed up. That’s half of it.", "Somebody learned something because of you.",
  "Try once more. The next one may be it.", "Smile, {you}! It costs zero tokens.", "Nobody starts out good. They start.", "Big things are small things, done daily.",
] as const;
export const FUNNY = [
  "I counted your clicks. Very elegant, {you}.", "I dusted the whole page. You’re welcome.", "Do I look taller today, {you}?", "I was a square once. I worked on myself.",
  "My diet? Semicolons and compliments.", "I tried to sit still. For 4 seconds.", "Boss of this button since this morning.", "I have two arms and zero elbows.",
  "I practised my wave all night, {you}.", "Knock knock. It’s me. It’s always me.",
] as const;

/** On a home page the title already says good morning. */
export const WELCOME = ["Namaste, {you}! So good to see you.", "There you are, {you}! I kept your seat warm.", "Welcome back, {you}! I missed you.", "Look who’s here! Hello, {you}."] as const;
/** While her seat is empty, and when she is on it again. */
export const GONE = ["Just stretching my legs, {you}. Back soon!", "Gone for a walk. Can you find me?", "I heard a noise on this page. Let me check!", "Somebody has to test these cards, {you}."] as const;
export const BACK = ["I’m back! Did you miss me, {you}?", "What a walk! Chai, please.", "Back in my seat. Nobody saw anything.", "All cards checked, {you}. Most survived."] as const;
const greetingAt = (hour: number) => (hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : hour < 22 ? "Good evening" : "Up late");
export const hello = (hour: number, you: string) => { const g = greetingAt(hour); return `${g}${you && `, ${you}`}${hour < 5 || hour >= 22 ? "?" : "!"}`; };

/** What is going on in CodeCitadel right now, for one person's eyes. Only counts, and never a mark: a joke about one student isn't one. */
export interface Counts { /** Their classes, or every class for somebody who looks after the institute. */ classes: number; live: number; /** Classes held today. */ held: number; /** Students on CodeCitadel right now. */ online: number; students: number; posts: number; /** Problems this student has solved. */ solved: number }
/** The jokes those numbers allow. Nothing is made fun of when it is zero, except herself. */
export function jokesFrom(role: Role, c: Counts): string[] {
  const j: string[] = [], add = (when: boolean, ...lines: string[]) => { if (when) j.push(...lines); }, classes = plural(c.classes, "class", "classes");
  if (role === "student" || role === "tester" || role === "fellowship") {
    add(c.solved > 0, `${plural(c.solved, "problem")} solved, {you}. My fan is still spinning.`, `You beat ${plural(c.solved, "problem")}. They talk about you at night.`);
    add(c.live > 0, `${c.live === 1 ? "A class is" : `${c.live} classes are`} live now. I saved you a seat.`);
    add(c.posts > 1, `${c.posts} new posts today. I read them all in one blink.`);
    return j;
  }
  add(c.live > 0, `${plural(c.live, "class", "classes")} live right now. I’m on tiptoe.`, `${c.live === 1 ? "One class is" : `${c.live} classes are`} live, {you}. I’m the quiet one.`);
  add(c.held > 0, `${plural(c.held, "class", "classes")} held today. My feet hurt, and I have none.`, `${plural(c.held, "class", "classes")} done today, {you}. Samosas for everyone?`);
  add(c.online > 1, `${c.online} students online, and nobody waved at me.`, `${c.online} students are here, {you}. Act natural.`);
  add(c.online === 1, "One student is online. Shh, they’re concentrating.");
  add(c.classes > 1, `${classes} and still no samosa counter, {you}.`, `${classes}, one mascot. I need a raise.`);
  add(c.students > 9, `${c.students} students, {you}. I know 3 by their typing.`);
  add(c.posts > 1, `${c.posts} posts today. I liked them all in my heart.`);
  add(c.online === 0 && c.live === 0, "So quiet. I can hear the semicolons, {you}.");
  return j;
}
