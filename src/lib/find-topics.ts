import type { Block } from "./notes-types";

/** One heading of a chapter: its place on the page ("3", or "3-1" for a smaller one below it), its name, and the terms explained under it. */
export type TopicRow = [at: string, name: string, terms: string[]];
export interface TopicIndex {
  chapters: { slug: string; title: string; soon?: true; topics: TopicRow[] }[];
  /** Words of the text itself, each with the headings it stands under, the most telling first. The headings are counted through the whole subject. */ words?: Record<string, number[]>;
}
export interface FoundTopic { href: string; name: string; /** The term that was found under this heading, when the heading itself doesn't have it. */ term?: string; chapter: string; no: number; soon: boolean; /** The chapter itself, and not a heading in it. */ whole: boolean }

/** Where a heading can be reached. The notes page and the search both ask here, so they never disagree. */
export function topicIds(blocks: Block[]) {
  const ids = new Map<Block, string>(); let main = 0, small = 0;
  for (const b of blocks) if (b.t === "h2") { main++; small = 0; ids.set(b, `${main}`); } else if (b.t === "h3") ids.set(b, `${main}-${++small}`);
  return ids;
}
const bare = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*]/g, "").trim();
const inside = (b: Block): Block[] => ("blocks" in b ? [b, ...b.blocks.flatMap(inside)] : [b]);
/** What a block explains by name: short code in its text, the bold start of a list line, and the first column of a table. */
function termsOf(b: Block): string[] {
  const words = b.t === "p" ? [b.text] : b.t === "ul" || b.t === "ol" ? b.items : b.t === "table" ? b.rows.map((r) => r[0] ?? "") : [];
  return [...words.flatMap((w) => [...w.matchAll(/`([^`]{2,26})`/g)].map((m) => m[1]!)), ...(b.t === "ul" || b.t === "ol" ? b.items.flatMap((i) => /^\*\*([^*]{2,30})\*\*/.exec(i)?.[1] ?? []) : []), ...(b.t === "table" ? words.map(bare).filter((w) => w.length > 1 && w.length < 30) : [])].map((w) => bare(w).replace(/[.:,]$/, "")).filter((w) => !/^=|\(.*,.*\)|[;{]/.test(w));
}
/** Every heading of a chapter. A term is listed once, where it comes first. */
export function topicsOf(blocks: Block[]): TopicRow[] {
  const ids = topicIds(blocks), rows: TopicRow[] = [], had = new Set<string>();
  for (const b of blocks) {
    if (b.t === "h2" || b.t === "h3") { rows.push([ids.get(b)!, bare(b.text), []]); continue; } const row = rows.at(-1); if (!row) continue;
    for (const t of inside(b).flatMap(termsOf)) { const k = plain(t); if (!/\p{L}/u.test(k) || had.has(k) || plain(row[1]).includes(k)) continue; had.add(k); row[2].push(t); }
  }
  return rows;
}

/** Words that say nothing about a topic. */
const COMMON = new Set("the and for you your are was with that this from they them then than there their here have has had not but all any can could will would should into onto over what when where which while who why how its it's one two three out off our his her she him also just only more most much many some such each every other another about after before again between because does doing done did don't doesn't isn't like make makes made same very too let's let say says said see seen get gets got give gives use used uses using new now want wants need needs know knows thing things way ways time times people somebody someone nobody nothing something everything first last next look looks come comes goes went take takes keep keeps put puts think try still never always really well good".split(" "));
const textOf = (b: Block): string => (b.t === "p" ? b.text : b.t === "ul" || b.t === "ol" ? b.items.join(" ") : b.t === "table" ? [...b.head, ...b.rows.flat()].join(" ") : b.t === "note" ? b.blocks.map(textOf).join(" ") : b.t === "ask" || b.t === "try" ? `${b.q} ${b.blocks.map(textOf).join(" ")}` : b.t === "code" ? b.sql : b.t === "quiz" ? b.items.map((x) => `${x.q} ${x.why}`).join(" ") : "caption" in b ? b.caption : "");
/**
 * The words of a whole subject. Our headings tell a story ("Hiding the inside"), and somebody who looks for "encapsulation" has to find that one too.
 * A word that stands nearly everywhere is left out, because it leads nowhere.
 */
export function wordsOf(chapters: Block[][]): Record<string, number[]> {
  const seen = new Map<string, Map<number, number>>(); let at = -1;
  for (const blocks of chapters) for (const b of blocks) {
    if (b.t === "h2" || b.t === "h3") { at++; continue; } if (at < 0) continue;
    for (const w of plain(bare(textOf(b))).split(" ")) { if (w.length < 3 || w.length > 24 || !/^\p{L}/u.test(w) || COMMON.has(w)) continue; const m = seen.get(w) ?? new Map<number, number>(); seen.set(w, m); m.set(at, (m.get(at) ?? 0) + (b.t === "code" ? 0.3 : 1)); }
  }
  return Object.fromEntries([...seen].filter(([, m]) => m.size <= Math.max(12, at * 0.06)).sort(([a], [b]) => (a < b ? -1 : 1)).map(([w, m]) => [w, [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0]).slice(0, 5).map(([n]) => n)]));
}

/** Both spellings of a word are the same word here: the notes write "centre" and "colour", and code writes "center" and "color". */
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{M}\p{N}+#]+/gu, " ").trim().replace(/centre/g, "center").replace(/centring/g, "centering").replace(/colour/g, "color").replace(/grey/g, "gray");
/** Little words between the ones that matter. "center a div" is about two words, not three. */
const FILLER = new Set("a an i is am are to do of my me be it how why what does can".split(" "));
/** A word without its ending: "slicing" and "slices" are both about a slice. */
const stem = (w: string) => (w.length > 5 ? w.replace(/(?:ing|ies|es|ed|er|s|e|y)$/, "") : w.length > 3 ? w.replace(/s$/, "") : w);
/** One letter wrong, missing, extra, or two swapped. */
function close(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 1) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; if (i === a.length && i === b.length) return true;
  const x = a.slice(i), y = b.slice(i); return x.slice(1) === y.slice(1) || x === y.slice(1) || x.slice(1) === y || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
}
/** How a typed word may stand in a text: at the start of a word, without its ending, anywhere inside, or with one slip of the finger. Tried in this order until something is found. */
const FITS: ((text: string, w: string) => boolean)[] = [
  (text, w) => text.includes(` ${w}`), (text, w) => text.includes(` ${stem(w)}`), (text, w) => text.includes(w),
  (text, w) => text.includes(` ${w}`) || (w.length > 3 && text.split(" ").some((t) => t.length > 2 && (close(w, t) || close(stem(w), stem(t)) || (t.length > w.length + 1 && close(w, t.slice(0, w.length)))))),
];
interface Line { row: Omit<FoundTopic, "term">; name: string; above: string; terms: [shown: string, plain: string][]; /** Exercises and questions come after the place where it is explained. */ late: number; n: number }
const ready = new WeakMap<TopicIndex, { lines: Line[]; words: [string, number[]][] }>();
/** Everything that stays the same between two letters is worked out once, so that a slow phone keeps up with the typing. */
function prepare(index: TopicIndex, subject: string) {
  const had = ready.get(index); if (had) return had; const lines: Line[] = []; let n = -1;
  index.chapters.forEach((c, i) => {
    const base = { chapter: c.title, no: i + 1, soon: Boolean(c.soon) }, title = ` ${plain(c.title)}`; let above = title; lines.push({ row: { ...base, href: `/notes/${subject}/${c.slug}`, name: c.title, whole: true }, name: title, above: "", terms: [], late: -0.4, n: -1 });
    for (const [at, name, terms] of c.topics) { const t = ` ${plain(name)}`; if (!at.includes("-")) above = `${title}${t}`; lines.push({ row: { ...base, href: `/notes/${subject}/${c.slug}#topic-${at}`, name, whole: false }, name: t, above, terms: terms.map((x) => [x, ` ${plain(x)}`]), late: /^ (practice|check yourself|what does this print|talking questions|questions you|the .* questions)/.test(t) ? 1.4 : /^ a stupid question/.test(t) ? 0.7 : at.includes("-") ? 0.2 : 0, n: ++n }); }
  });
  const made = { lines, words: Object.entries(index.words ?? {}).map(([w, l]): [string, number[]] => [` ${w}`, l]) }; ready.set(index, made); return made;
}
function look(index: TopicIndex, subject: string, words: string[], fits: (typeof FITS)[number]) {
  const { lines, words: text } = prepare(index, subject), q = words.join(" "), tight = words.join(""), all = (t: string) => words.every((w) => fits(t, w));
  const rankOf = (t: string) => (t.startsWith(` ${q}`) ? 0 : all(t) ? (fits !== FITS[0] || words.every((w) => t.split(" ").some((x) => x.startsWith(w) && x.length < w.length + 3)) ? 1 : 1.9) : tight.length > 3 && t.replace(/ /g, "").includes(tight) ? 2.6 : 9);
  // A whole word beats the start of a longer one: "div" is not about a dividing line.
  // In the text below a heading: the word that was found there, and how much that place is about it.
  const under = words.map((w) => { const at = new Map<number, [place: number, word: string]>(); for (const [k, list] of text) if (fits(k, w)) list.forEach((n, i) => { const place = i + Math.abs(k.length - 1 - w.length); if ((at.get(n)?.[0] ?? 99) > place) at.set(n, [place, k.trim()]); }); return at; });
  return lines.flatMap((l): { rank: number; row: FoundTopic }[] => {
    let rank = rankOf(l.name), term: string | undefined;
    if (rank > 1) for (const [shown, t] of l.terms) { const r = rankOf(t) + 1.5; if (r < 9 && r < rank) { rank = r; term = shown; } }
    if (rank > 8 && l.n >= 0) {
      // "join mistake": one word is in the heading, and the others stand above it or in the text below it.
      const own = words.map((w) => fits(l.name, w)), below = under.map((u) => u.get(l.n)); if (!own.some(Boolean) && !below.some(Boolean)) return []; if (!words.every((w, i) => own[i] || below[i] || fits(l.above, w))) return [];
      const found = below.filter((b, i) => b && !own[i]).map((b) => b!); rank = own.some(Boolean) ? 4 : 5 + found.reduce((sum, b) => sum + b[0], 0) / 10; term = found.map((b) => b[1]).join(" ") || undefined;
    }
    return rank < 9 ? [{ rank: rank + l.late, row: { ...l.row, term } }] : [];
  });
}
/**
 * Headings, terms and chapters of one subject that fit what was typed, best first. A heading that begins with it beats a word inside,
 * a heading beats a term below it, and that beats a word in the text. When no place has all the words, the places with most of them are shown.
 */
export function findTopics(index: TopicIndex, subject: string, typed: string, most = 8): FoundTopic[] {
  const q = plain(typed); if (q.length < 2) return []; const typedWords = q.split(" "), kept = typedWords.filter((w) => !FILLER.has(w)), words = kept.length ? kept : typedWords, telling = words.filter((w) => w.length > 1 && !COMMON.has(w)), best = (l: { rank: number; row: FoundTopic }[]) => l.sort((a, b) => a.rank - b.rank).slice(0, most).map((x) => x.row);
  const sets = telling.length && telling.length < words.length ? [words, telling] : [words], first = (ways: typeof FITS) => { for (const set of sets) for (const fits of ways) { const found = look(index, subject, set, fits); if (found.length) return best(found); } return null; };
  const whole = first(FITS.slice(0, 2)); if (whole) return whole; const sum = new Map<string, { rank: number; row: FoundTopic }>();
  if (telling.length > 1) for (const w of telling) for (const fits of FITS.slice(0, 2)) { const found = look(index, subject, [w], fits); if (!found.length) continue; for (const f of found) { const had = sum.get(f.row.href); sum.set(f.row.href, had ? { rank: had.rank + f.rank - 20, row: { ...had.row, term: had.row.term ?? f.row.term } } : f); } break; }
  return sum.size ? best([...sum.values()]) : first(FITS.slice(2)) ?? [];
}
