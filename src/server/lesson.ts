import "server-only";
import { firstWords, plainWords, type Beat, type Lesson, type MapNode, type Show } from "@/lib/board";
import type { FingerCheck } from "@/lib/companion";
import { TOPICS } from "@/lib/dsa";
import { findChapters } from "@/lib/find-chapters";
import { isReady, LOOKS, SUBJECTS, type NotesSubject } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import type { Block } from "@/lib/notes-types";

/** Drawings that say nothing without the page around them, or that are screenshots, too small for a board. */
const NOT_HERE = new Set(["shot", "keycaps", "plot", "show", "film"]);
const SKIP = /practi[cs]e|exercise|homework|try (it|this)|what next|quick check|cheat ?sheet|interview/i, PLENTY = 7;
const plain = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}+#]+/gu, " ").trim(), check = (q: { q: string; options: string[]; right: number; why: string } | undefined): FingerCheck | null => (q && q.options.length <= 4 ? { question: q.q, options: q.options, right: q.right, why: q.why } : null);

/** The part of a section that is worth seeing: its drawing first, then its table, then its code. */
function pictureOf(blocks: Block[]): Show | null {
  const flat = blocks.flatMap((b) => (b.t === "note" ? b.blocks : [b])), art = flat.find((b) => b.t === "art" && !NOT_HERE.has(b.name)); if (art?.t === "art") return { kind: "art", name: art.name, data: art.data, caption: plainWords(art.caption) };
  const graph = flat.find((b) => b.t === "graph"); if (graph?.t === "graph") return { kind: "flow", nodes: graph.nodes, links: graph.links };
  const table = flat.find((b) => b.t === "table"); if (table?.t === "table" && table.head.length <= 4) return { kind: "table", head: table.head.map(plainWords), rows: table.rows.slice(0, 6).map((r) => r.map(plainWords)) };
  const code = flat.find((b) => b.t === "code" && b.sql.split("\n").length <= 14); return code?.t === "code" ? { kind: "code", code: code.sql, lang: code.lang ?? "sql", print: code.print?.slice(0, 300) } : null;
}
/** What hangs on a heading in the mind map: its smaller headings, or the first column of its table, or the bold starts of its list. */
function twigs(blocks: Block[]): string[] {
  const heads = blocks.flatMap((b) => (b.t === "h3" ? [b.text] : [])); if (heads.length) return heads.slice(0, 3).map(plainWords); const table = blocks.find((b) => b.t === "table"); if (table?.t === "table") return table.rows.slice(0, 3).map((r) => plainWords(r[0] ?? "")).filter((x) => x && x.length < 34);
  const list = blocks.find((b) => b.t === "ul" || b.t === "ol"); return list && list.t !== "quiz" && "items" in list ? list.items.flatMap((i) => /^\*\*([^*]{2,34})\*\*/.exec(i)?.[1]?.replace(/[.:]$/, "") ?? []).slice(0, 3) : [];
}
const wordsOf = (blocks: Block[]) => blocks.flatMap((b) => (b.t === "p" ? [b.text] : b.t === "note" && b.kind === "class" ? b.blocks.flatMap((x) => (x.t === "p" ? [x.text] : [])) : []));
const spoken = (s: string) => s.replace(/:$/, ".");

/** One chapter of our notes, told at the board. The words and the drawings are the ones that our teachers checked, so nothing here is made up by an AI. */
export function chapterLesson(subject: string, slug: string): Lesson | null {
  const s = SUBJECTS.find((x) => x.slug === subject), c = s?.chapters.find((x) => x.slug === slug), body = c && bodyFor(subject, slug); if (!s || !c || !body) return null;
  const parts: { name: string; blocks: Block[] }[] = []; const before: Block[] = []; for (const b of body.blocks) { if (b.t === "h2") parts.push({ name: plainWords(b.text), blocks: [] }); else (parts.at(-1)?.blocks ?? before).push(b); }
  const good = parts.filter((p) => !SKIP.test(p.name) && wordsOf(p.blocks).length).slice(0, PLENTY); if (!good.length) return null;
  const nodes: MapNode[] = [{ id: "0", label: c.title }, ...good.flatMap((p, i) => [{ id: `${i + 1}`, label: p.name, to: "0" }, ...twigs(p.blocks).map((t, k) => ({ id: `${i + 1}.${k}`, label: t, to: `${i + 1}` }))])], map: Show = { kind: "map", nodes };
  const beats: Beat[] = [{ say: spoken(firstWords(wordsOf(before)[0] ?? c.about, 240)), show: map, focus: "0" }];
  good.forEach((p, i) => { const words = wordsOf(p.blocks), pic = pictureOf(p.blocks), one = spoken(firstWords(words[0]!, 230)), two = words[1] ? spoken(firstWords(words[1], 200)) : ""; beats.push({ say: one, show: map, focus: `${i + 1}` }); if (pic) beats.push({ say: two || (pic.kind === "art" && pic.caption) || `${p.name}. Have a look at this.`, show: pic, focus: "all" }); });
  beats.push({ say: `That was ${c.title}. The whole chapter is in Notes, with more examples to try.`, show: map, focus: "all" });
  return { id: `${subject}/${slug}`, title: c.title, from: { name: `Notes: ${s.name}`, path: `/notes/${subject}/${slug}` }, beats };
}
/** A whole subject as one mind map. Every chapter in it opens as a lesson of its own. */
export function subjectLesson(s: NotesSubject): Lesson {
  const all = s.chapters.filter((c) => c.body), parts: { name: string; list: typeof all }[] = []; for (const c of all) { if (c.part || !parts.length) parts.push({ name: c.part ?? "Start here", list: [] }); parts.at(-1)!.list.push(c); }
  const grouped = parts.length > 1, tops = grouped ? parts.slice(0, PLENTY) : all.slice(0, 8).map((c) => ({ name: c.title, list: [c] }));
  const nodes: MapNode[] = [{ id: "0", label: s.name }, ...tops.flatMap((p, i) => [{ id: `${i + 1}`, label: p.name, to: "0", ...(grouped ? {} : { go: `${s.slug}/${p.list[0]!.slug}` }) }, ...(grouped ? p.list.slice(0, 4).map((c, k) => ({ id: `${i + 1}.${k}`, label: c.title, to: `${i + 1}`, go: `${s.slug}/${c.slug}` })) : p.list[0]!.covers.slice(0, 3).map((x, k) => ({ id: `${i + 1}.${k}`, label: firstWords(x, 34), to: `${i + 1}` })))])];
  const map: Show = { kind: "map", nodes }; return { id: s.slug, title: s.name, from: { name: "Notes", path: `/notes/${s.slug}` }, beats: [{ say: LOOKS[s.slug]?.[1] ?? `This is ${s.name}.`, show: map, focus: "0" }, ...tops.map((p, i) => ({ say: grouped ? `${p.name}. ${spoken(firstWords(p.list[0]!.about, 170))}` : spoken(firstWords(p.list[0]!.about, 200)), focus: `${i + 1}` })), { say: `That is ${s.name} on one page. Tap any chapter, and I'll teach you that one.`, focus: "all" }] };
}
/** An algorithm on real numbers. The page works out every step by itself. */
export function runLesson(slug: string): Lesson | null {
  const t = TOPICS.find((x) => x.slug === slug); if (!t) return null; const toy = { slug: t.slug, start: t.start, asks: t.asks };
  return { id: `run/${slug}`, title: t.name, from: { name: "Data structures and algorithms", path: `/problems/dsa/${slug}` }, beats: [{ say: t.like, show: { kind: "words", title: t.name, points: [...t.idea] }, focus: "0" }, { say: t.idea.join(" "), focus: "all" }, { say: "", show: { kind: "run", toy } }, { say: `Where is it used? ${t.use} And a common slip: ${t.slip[0]} ${t.slip[1]}`, show: { kind: "words", title: "Remember", points: [t.use, ...t.costs.slice(0, 2).map(([job, big, why]) => `${job}: ${big}. ${why}`), t.slip[1]] }, focus: "all" }], check: check(t.quiz[0]) };
}

let titles: Record<string, string> | null = null;
const EXTRA: Record<string, string> = { "artificial intelligence": "ai", "machine learning": "ai", ml: "ai", "gen ai": "genai", "generative ai": "genai", llm: "genai", dax: "power-bi-dax", spark: "pyspark", numpy: "pandas", "data analysis": "pandas", docker: "devops", networks: "networking", "computer networks": "networking", accounts: "tally", accounting: "tally", github: "git", database: "sql", databases: "sql", "advanced java": "java-advanced" };
const RUN_WORDS: [RegExp, string][] = [[/\bbinary search tree|\bbst\b|search tree/, "search-trees"], [/\bbfs\b|breadth/, "breadth-first-search"], [/\bdfs\b|depth first/, "depth-first-search"], [/\bdp\b|dynamic programming/, "dynamic-programming"], [/shortest path|dijkstra/, "dijkstra"], [/hash ?(map|table)/, "hash-tables"], [/\bstacks?\b/, "stacks"], [/\bqueues?\b/, "queues"], [/linked ?lists?/, "linked-lists"], [/\bheaps?\b/, "heaps"], [/\btries?\b(?! )/, "tries"], [/\brecurs/, "recursion"], [/\bgreedy\b/, "greedy"], [/sliding window/, "sliding-window"], [/two pointers?/, "two-pointers"]];
/** The lesson for what somebody asked about, from what we already have. Null when nothing fits well, and then it is a question for the AI. */
export function lessonAbout(asked: string): Lesson | null {
  const q = plain(asked).replace(/\b(the|a|an|about|of|in|what|is|are|how|does|do|works?|topic|concept|please|me)\b/g, " ").replace(/\s+/g, " ").trim(); if (q.length < 2) return null;
  const run = TOPICS.find((t) => q === plain(t.name) || q === t.slug.replace(/-/g, " ") || q.includes(plain(t.name)))?.slug ?? RUN_WORDS.find(([r]) => r.test(q))?.[1]; if (run && !SUBJECTS.some((s) => isReady(s) && q.includes(plain(s.name)))) return runLesson(run);
  const subject = SUBJECTS.find((s) => isReady(s) && (plain(s.name) === q || s.slug.replace(/-/g, " ") === q || s.slug === EXTRA[q])); if (subject) return subjectLesson(subject);
  titles ??= Object.fromEntries(SUBJECTS.filter(isReady).flatMap((s) => s.chapters.filter((c) => c.body).map((c) => [`${s.slug}/${c.slug}`, `${s.name}: ${c.title}`])));
  // One word that only happens to stand in some title is no answer to a longer question.
  const [hit] = findChapters(titles, q, 1).length ? findChapters(titles, q, 1) : findChapters(titles, q.replace(/s\b/g, ""), 1); if (hit) { const [a, b] = hit.path.split("/"); return chapterLesson(a!, b!); }
  const covers = q.split(" ").length > 1 ? SUBJECTS.filter(isReady).flatMap((s) => s.chapters.filter((c) => c.body && c.covers.some((x) => plain(x).includes(q))).map((c) => [s.slug, c.slug] as const))[0] : undefined; return covers ? chapterLesson(...covers) : null;
}
export function lessonAt(id: string): Lesson | null {
  const [a, b] = id.split("/"); if (a === "run" && b) return runLesson(b); if (a && b) return chapterLesson(a, b); const s = SUBJECTS.find((x) => x.slug === a && isReady(x)); return s ? subjectLesson(s) : null;
}
