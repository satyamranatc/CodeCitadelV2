/**
 * Hears a student's name in what the teacher says, so that student's screen can light up. The words come from the teacher's own browser
 * (`src/components/name-call.tsx`) and are compared here, in that same browser. Nothing is sent to our server, and nothing is kept.
 *
 * "Neeta", "Nita" and "नीता" are one name, so every word is first written down the way it sounds.
 */

const LETTERS: Record<string, string> = {
  क: "k", ख: "kh", ग: "g", घ: "gh", ङ: "n", च: "ch", छ: "ch", ज: "j", झ: "jh", ञ: "n", ट: "t", ठ: "th", ड: "d", ढ: "dh", ण: "n", त: "t", थ: "th", द: "d", ध: "dh", न: "n",
  प: "p", फ: "ph", ब: "b", भ: "bh", म: "m", य: "y", र: "r", ल: "l", ळ: "l", व: "v", श: "sh", ष: "sh", स: "s", ह: "h",
};
const VOWELS: Record<string, string> = { अ: "a", आ: "aa", इ: "i", ई: "i", उ: "u", ऊ: "u", ऋ: "ri", ए: "e", ऐ: "ai", ओ: "o", औ: "au", ऑ: "o", ऍ: "e" };
const SIGNS: Record<string, string> = { "ा": "aa", "ि": "i", "ी": "i", "ु": "u", "ू": "u", "ृ": "ri", "े": "e", "ै": "ai", "ो": "o", "ौ": "au", "ॉ": "o", "ॅ": "e" };
const HALF = "्";

/** A Hindi word in English letters. A word that ends in two letters joined together, like आदित्य, is said with or without an "a" after them, so it has two ways. */
function spell(word: string): string[] {
  const all = [...word.normalize("NFC").replace(/़/g, "").replace(/ज्ञ/g, "ग्य")]; let out = "", open = false, joined = false;
  for (const [i, c] of all.entries()) {
    if (LETTERS[c]) { if (open) out += "a"; out += LETTERS[c]; open = true; joined = all[i - 1] === HALF; continue; }
    if (c === HALF) { open = false; continue; }
    if (SIGNS[c]) { out += SIGNS[c]; open = false; continue; }
    if (open) { out += "a"; open = false; }
    out += VOWELS[c] ?? (c === "ं" || c === "ँ" ? "n" : c);
  }
  return open && joined ? [out, `${out}a`] : [out];
}

/**
 * English letters, written the way they sound: Geetha is Geeta, Saurabh is Sourabh and Laxmi is Lakshmi. An "a" in the middle says
 * nothing, because Rahul and राहुल spell it differently. At the end it does: without it Neeta would be the exam NEET.
 */
function sound(latin: string) {
  const s = latin.normalize("NFD").toLowerCase().replace(/[^a-z]/g, "")
    .replace(/([^aeiou])\1+/g, "$1").replace(/a{2,}/g, "a").replace(/ee+|ii+/g, "i").replace(/oo+|uu+/g, "u")
    .replace(/x/g, "ksh").replace(/q|ck/g, "k").replace(/chh/g, "ch").replace(/c(?!h)/g, "k").replace(/ph/g, "f").replace(/([tdb])h/g, "$1").replace(/w/g, "v").replace(/z/g, "j")
    .replace(/(?:ai|ay|ei|ey)(?![aeiou])/g, "e").replace(/au|ou/g, "o").replace(/i(?=[ao])/g, "iy").replace(/(?<=[^aeiou])y$/, "i").replace(/ah$/, "a").replace(/n(?=[bp])/g, "m");
  return s.length < 3 ? s : s[0]! + s.slice(1, -1).replace(/a/g, "") + s.at(-1)!;
}
const HINDI = /\p{Script=Devanagari}/u;
/** How a word sounds. Mostly one way, sometimes two. */
export const sounds = (word: string): string[] => [...new Set((HINDI.test(word) ? spell(word) : [word]).map(sound))].filter(Boolean);
const wordsOf = (text: string) => text.normalize("NFC").toLowerCase().split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);

const list = (words: string) => new Set(wordsOf(words)), heardAs = (words: string) => new Set([...list(words)].flatMap(sounds));
/** Said all the time in a class, and somebody's name as well: दिया is "gave" and Diya, RAM is memory and Ram. Such a name needs more to go on. */
const EVERYDAY = heardAs(`ram diya kiya liya gaya aaya jaaye karan kaaran karna karo kar deep dev dave param params mini sum even all any are is it on in no so to do go my me he she we you i j k a b c d e man maan mann mana maana mila mile milan
  sara saara sare sai se sahi abhi abhee kabhi aadhi aadi adhi hari hara har akshar arth ansh kamal jaan jan jana jeet jit tej tez samay lakshya disha seema rekha vikas khushi shiksha suvidha vishesh pratham swayam saral roz rose roshni raat baat saath sath haath
  sab kab tab jab ab kal aaj phir fir toh hai hain tha thi the ho hoon hun main mein hum tum aap mera meri mere tera teri uska iska kaun kya kyon kaise kahan yahan wahan idhar udhar upar neeche niche aage peeche
  ek do teen tin char paanch panch chhe saat aath nau das sham subah din naam kaam value pass fail call mark print prince king rani raja happy lucky honey sweety angel sunny star api git node array key type form list link data page style class code file run
  dekho dekha suno suna sun bolo bola batao bata samajh samjho samjha samjhe accha achha theek thik ठीक है नहीं nahi nahin haan han ha ji beta bhai sir madam ma'am teacher aur or and but par per ke ka ki ko ne pe bhi hi na mat ya yeh ye woh wo vo jo dee di de du doon lo le la lena dena
  जे के रे nikal nikaal nikalo hogi hoga hota hoti wali wala wale pura poora thoda bahut kuch koi hona sakta sakte sakti chahiye shuru khatam pehle pahle baad sirf bas chalo chal chale`);
/** After one of these comes somebody's name. */
const BEFORE = list("hey hi hello helo hallo arre arrey are oye oy suno sun beta हे हाय हेलो हैलो हलो अरे ओए ओय ओये सुनो सुन बेटा");
const GLUED = /^(?:हेलो|हैलो|हे|hello|hey|he)(.{3,})$/u;
/** Before one of these stood somebody's name. */
const AFTER = list("ji beta beti bolo boliye boliyega bol batao bataiye bataye bataao suno suniye unmute जी बेटा बेटी बोलो बोलिए बोलिये बोल बताओ बताइए बताइये सुनो सुनिए सुनिये अनम्यूट"), YOU = list("you aap tum tumko tumhe tumhein aapko tujhe यू आप तुम तुमको तुम्हें तुम्हे आपको तुझे");
/** Nobody is called by these alone. */
const TITLES = heardAs("mr mrs ms dr md mohd mohammad mohammed muhammad kumar kumari shri smt sir madam");

export interface Named { id: string; name: string }
interface Known { id: string; /** The name itself, for a browser that can be told which names to expect. */ said: string; first: Set<string>; rest: Set<string>; /** A name that is also a word, or very short. */ weak: boolean }
export type NameBook = Known[];
/** The people who can be called, by how their names sound. */
export const nameBook = (people: Named[]): NameBook => people.flatMap(({ id, name }) => {
  const all = wordsOf(name).filter((w) => w.length > 1), at = Math.max(0, all.findIndex((w) => !sounds(w).some((s) => TITLES.has(s)))), first = all[at];
  if (!first) return [];
  const keys = sounds(first); return keys.length ? [{ id, said: first[0]!.toUpperCase() + first.slice(1), first: new Set(keys), rest: new Set(all.slice(at + 1).flatMap(sounds)), weak: first.length < 3 || keys.some((k) => EVERYDAY.has(k)) }] : [];
});

/** One sound more, less or different, in a name long enough for that to mean the same name. Siddhant and Siddharth are two people. */
function near(a: string, b: string) {
  if (Math.min(a.length, b.length) < (a.length === b.length ? 6 : 5) || Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false;
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  const rest = (x: string, n: number) => x.slice(i + n);
  return a.length === b.length ? rest(a, 1) === rest(b, 1) : a.length > b.length ? rest(a, 1) === rest(b, 0) : rest(a, 0) === rest(b, 1);
}
const share = (a: Iterable<string>, b: Set<string>) => [...a].some((x) => b.has(x));

/** Who is called in these words, and how often. `ended` means the teacher has paused after them. `sure` is false for the browser's second guesses. */
export function called(text: string, book: NameBook, { before = "", ended = false, sure = true } = {}): Map<string, number> {
  const words = wordsOf(text), keys = words.map(sounds), out = new Map<string, number>();
  const add = (hit: Known[], i: number, next: number) => {
    // Two students called Rahul: the surname says which. Without one, it is both.
    const full = hit.filter((p) => next < keys.length && share(keys[next]!, p.rest)), was = words[i - 1] ?? (i === 0 ? before : ""), after = words[next] ?? "";
    const plain = BEFORE.has(was) || AFTER.has(after) || YOU.has(after) || YOU.has(words[next + 1] ?? "") || (ended && next === words.length && i === 0);
    return { who: full.length ? full : hit, plain: plain || full.length > 0 };
  };
  for (let i = 0; i < words.length; i++) {
    const mine = keys[i]!; let hit = book.filter((p) => share(mine, p.first)), next = i + 1, exact = hit.length > 0;
    // The browser sometimes hears one long name as two words.
    if (!hit.length && next < words.length) { const both = sounds(words[i]! + words[next]!); hit = book.filter((p) => both.some((k) => k.length > 4 && p.first.has(k))); if (hit.length) next++; }
    // Or writes "Hey Neeta" as one: हेनिता.
    const glued = hit.length ? undefined : GLUED.exec(words[i]!)?.[1]; if (glued) hit = book.filter((p) => share(sounds(glued), p.first));
    if (!hit.length && !mine.some((k) => EVERYDAY.has(k))) hit = book.filter((p) => mine.some((k) => [...p.first].some((f) => near(k, f))));
    if (!hit.length) continue;
    const { who, plain } = add(hit, i, next); if (!sure) exact = false;
    for (const p of who) if (plain || glued || (exact && !p.weak)) out.set(p.id, (out.get(p.id) ?? 0) + 1);
    i = next - 1;
  }
  return out;
}

/** What the browser has made of the teacher's words: the best guess first. While it isn't `final` it may still change. */
export interface Heard { final: boolean; said: string[] }
/**
 * Follows the browser's list of what was said and gives each call once, as soon as it can be heard. The list is written again and again
 * while somebody speaks, and words move from one line to another, so everything that may still change is counted as one piece.
 */
export function nameListener() {
  let done = 0, open = new Map<string, number>(), before = "";
  const more = (now: Map<string, number>) => [...now].flatMap(([id, n]) => Array<string>(Math.max(0, n - (open.get(id) ?? 0))).fill(id));
  return {
    /** The browser starts a new list. */
    restart: () => { done = 0; open = new Map(); before = ""; },
    /** `still`: the last word hasn't changed for a moment. Until then "Ram" may be on its way to "Ramesh". */
    hear: (all: Heard[], book: NameBook, still = false): string[] => {
      const out: string[] = [];
      while (all[done]?.final) {
        const { said } = all[done++]!, now = new Map<string, number>();
        said.forEach((text, i) => { for (const [id, n] of called(text, book, { before, ended: true, sure: i === 0 })) now.set(id, Math.max(n, now.get(id) ?? 0)); });
        out.push(...more(now)); open = new Map([...open].map(([id, n]) => [id, Math.max(0, n - (now.get(id) ?? 0))])); before = wordsOf(said[0] ?? "").at(-1) ?? before;
      }
      const words = wordsOf(all.slice(done).map((h) => h.said[0] ?? "").join(" "));
      if (!words.length) { if (done >= all.length) open = new Map(); return out; }
      const now = called((still ? words : words.slice(0, -1)).join(" "), book, { before }); out.push(...more(now));
      const whole = still ? now : called(words.join(" "), book, { before });
      // What has gone from the words again isn't waited for.
      open = new Map([...whole].map(([id, n]) => [id, Math.max(now.get(id) ?? 0, Math.min(n, open.get(id) ?? 0))]));
      return out;
    },
  };
}

/** Calls that are further apart than this don't belong together. */
export const CALLS_MS = 60_000;
/** From this many times on, Aethria goes and gets them. */
export const LOUD_AT = 3;
/** How often each student has been called without an answer. */
export function callCounter() {
  const calls = new Map<string, number[]>();
  return {
    add: (id: string, now: number) => { const all = [...(calls.get(id) ?? []).filter((t) => now - t < CALLS_MS), now]; calls.set(id, all); return all.length; },
    /** They answered, so the next call is the first again. True if they had been called. */
    answered: (id: string, now: number) => { const was = calls.get(id)?.some((t) => now - t < CALLS_MS) ?? false; calls.delete(id); return was; },
  };
}
