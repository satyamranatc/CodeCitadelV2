import type { Block, Graph } from "./notes-types";
import type { ArtName } from "./roadmaps";

/** What both sides of a course share: reading a YouTube address, turning a teacher's plain typing into a page, and counting progress. */
export const COURSE_LEVELS = ["", "Beginner", "Medium", "Advanced"] as const;
/** Drawings that suit a course. The first is used until a teacher picks one. */
export const COURSE_ART: ArtName[] = ["rocket", "tree", "chip", "network", "robot", "browser", "database", "server", "snake", "gear", "bolt", "books", "palette", "blocks", "chart", "target"];
export const TOPICS = ["Git", "Computer organisation (COA)", "Networking", "Generative AI", "Operating systems", "Python", "Web development", "SQL"];
export const MAX_LESSONS = 120, NOTES_MAX = 20_000;

/** The video in an address from YouTube, whichever button it was copied with. Anything else is refused. */
export function videoOf(text: string): string | null {
  const s = text.trim(); if (/^[\w-]{11}$/.test(s)) return s;
  let u: URL; try { u = new URL(/^https?:\/\//i.test(s) ? s : `https://${s}`); } catch { return null; }
  const host = u.hostname.replace(/^(www|m|music)\./, ""), parts = u.pathname.split("/").filter(Boolean);
  const id = host === "youtu.be" ? parts[0] : host === "youtube.com" || host === "youtube-nocookie.com" ? (u.searchParams.get("v") ?? (/^(embed|live|shorts|v)$/.test(parts[0] ?? "") ? parts[1] : null)) : null;
  return id && /^[\w-]{11}$/.test(id) ? id : null;
}
export const clock = (sec: number) => { const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), two = (n: number) => String(n).padStart(2, "0"); return h ? `${h}:${two(m)}:${two(s % 60)}` : `${m}:${two(s % 60)}`; };
export const howLong = (sec: number) => { const m = Math.max(1, Math.round(sec / 60)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ""}`; };

/** Lessons stay under their own heading, and headings come in the order they first appear. */
export const inOrder = <L extends { section: string }>(lessons: L[]) => [...Map.groupBy(lessons, (l) => l.section).values()].flat();
export const bySection = <L extends { section: string }>(lessons: L[]) => [...Map.groupBy(lessons, (l) => l.section)].map(([name, items]) => ({ name, items }));
/** One place up or down. At the edge of a section it goes into the one next to it. */
export function moved<L extends { id: string; section: string }>(lessons: L[], id: string, by: 1 | -1): L[] {
  const list = inOrder(lessons), i = list.findIndex((l) => l.id === id), next = list[i + by];
  if (i < 0 || !next) return list;
  if (next.section !== list[i]!.section) return inOrder(list.map((l, n) => (n === i ? { ...l, section: next.section } : l)));
  [list[i], list[i + by]] = [next, list[i]!];
  return list;
}
export const percentOf = (done: string[], lessons: { id: string }[]) => (lessons.length ? Math.round((lessons.filter((l) => done.includes(l.id)).length / lessons.length) * 100) : 0);

const ARROW = /\s*(?:-{1,2}>|→|=>)\s*/;
/** "You -> GitHub: push" on each line. The same name is the same box. */
export function graphOf(text: string): Graph | null {
  const nodes: string[] = [], links: Graph["links"] = [], at = (name: string) => { const n = name.trim().slice(0, 60), i = nodes.indexOf(n); return i >= 0 ? i : nodes.push(n) - 1; };
  for (const line of text.split("\n").map((l) => l.trim()).filter(Boolean).slice(0, 30)) {
    const parts = line.split(ARROW); if (parts.some((p) => !p.trim())) continue;
    if (parts.length === 1) { at(line); continue; }
    const last = parts.at(-1)!, cut = last.indexOf(":"), label = cut > 0 ? last.slice(cut + 1).trim().slice(0, 40) : "", names = [...parts.slice(0, -1), cut > 0 ? last.slice(0, cut) : last].map(at);
    for (let i = 1; i < names.length; i++) links.push([names[i - 1]!, names[i]!, i === names.length - 1 ? label : ""]);
  }
  return nodes.length > 1 && nodes.length <= 16 ? { nodes, links } : null;
}
/** Which row each box stands in: one below everything that points to it. An arrow that goes back up doesn't push anything down. */
export function rowsOfGraph({ nodes, links }: Graph): number[][] {
  const out = nodes.map((_, i) => links.filter(([a, b]) => a === i && b !== i).map(([, b]) => b)), state = nodes.map(() => 0), order: number[] = [], back = new Set<string>();
  const visit = (n: number) => { state[n] = 1; for (const b of out[n]!) { if (state[b] === 1) back.add(`${n}>${b}`); else if (!state[b]) visit(b); } state[n] = 2; order.unshift(n); };
  // The one written first is the start, also when an arrow comes back to it.
  for (let i = nodes.length - 1; i >= 0; i--) if (!links.some(([a, b]) => b === i && a !== i)) visit(i);
  nodes.forEach((_, i) => { if (!state[i]) visit(i); });
  const row = nodes.map(() => 0);
  for (const n of order) for (const b of out[n]!) if (!back.has(`${n}>${b}`)) row[b] = Math.max(row[b]!, row[n]! + 1);
  const rows: number[][] = []; nodes.forEach((_, i) => (rows[row[i]!] ??= []).push(i));
  // A phone has room for three beside each other.
  return rows.filter(Boolean).flatMap((r) => (r.length <= 3 ? [r] : r.length === 4 ? [r.slice(0, 2), r.slice(2)] : Array.from({ length: Math.ceil(r.length / 3) }, (_, i) => r.slice(i * 3, i * 3 + 3))));
}

const NOTE: [RegExp, "class" | "mistake" | "remember"][] = [[/^(remember|note|important)\s*:\s*/i, "remember"], [/^(careful|mistake|warning)\s*:\s*/i, "mistake"], [/^(picture this|example|imagine|story)\s*:\s*/i, "class"]];
/**
 * A teacher's plain typing as a page. Only these marks mean something: ## heading, - point, 1. step, | table |, ``` code,
 * ``` diagram, > Remember:, ? question with = answer, and a picture that was added. Everything else is a paragraph, and nothing is ever HTML.
 */
export function pageOfNotes(text: string): Block[] {
  const lines = text.slice(0, NOTES_MAX).replace(/\r/g, "").split("\n"), out: Block[] = [];
  const run = (i: number, ok: (l: string) => boolean) => { let j = i; while (j < lines.length && ok(lines[j]!)) j++; return lines.slice(i, j); };
  const special = (l: string) => !l.trim() || /^\s*(#{1,4}\s|[-*•]\s|\d+[.)]\s|\||```|>|\?\s|=\s|!\[)/.test(l);
  for (let i = 0; i < lines.length;) {
    const l = lines[i]!, s = l.trim();
    // A mark with nothing after it is somebody still typing.
    if (!s || /^(#{1,4}|[-*•>?=|]|\d+[.)])$/.test(s)) { i++; continue; }
    const fence = /^```\s*([\w+#-]*)\s*(.*)$/.exec(s);
    if (fence) {
      const body = run(i + 1, (x) => !/^\s*```\s*$/.test(x)), code = body.join("\n"); i += body.length + 2;
      const graph = /^(diagram|flow)$/i.test(fence[1]!) ? graphOf(code) : null;
      if (graph) out.push({ t: "graph", ...graph, caption: fence[2]!.trim() }); else if (code.trim()) out.push({ t: "code", sql: code, lang: (fence[1] || "text").toLowerCase() });
      continue;
    }
    const head = /^(#{1,4})\s+(.+)$/.exec(s);
    if (head) { out.push({ t: head[1]!.length > 2 ? "h3" : "h2", text: head[2]!.replace(/\s*#+$/, "") }); i++; continue; }
    const pic = /^!\[([^\]]*)\]\(picture:([a-f\d]{24})\)$/i.exec(s);
    if (pic) { out.push({ t: "pic", id: pic[2]!.toLowerCase(), caption: pic[1]!.trim() }); i++; continue; }
    if (/^[-*•]\s/.test(s)) { const items = run(i, (x) => /^\s*[-*•]\s/.test(x)); out.push({ t: "ul", items: items.map((x) => x.trim().replace(/^[-*•]\s+/, "")) }); i += items.length; continue; }
    if (/^\d+[.)]\s/.test(s)) { const items = run(i, (x) => /^\s*\d+[.)]\s/.test(x)); out.push({ t: "ol", items: items.map((x) => x.trim().replace(/^\d+[.)]\s+/, "")) }); i += items.length; continue; }
    if (s.startsWith("|")) {
      const rows = run(i, (x) => x.trim().startsWith("|")); i += rows.length;
      const cells = rows.map((r) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim())).filter((r) => !r.every((c) => /^:?-{2,}:?$/.test(c)));
      const [first, ...rest] = cells; if (first) out.push({ t: "table", head: first, rows: rest.map((r) => first.map((_, n) => r[n] ?? "")) });
      continue;
    }
    if (s.startsWith(">")) {
      // A new kind of note on the next line starts a box of its own.
      const bare = (x: string) => x.trim().replace(/^>\s?/, ""), kindOf = (x: string) => NOTE.find(([r]) => r.test(x)), more = run(i + 1, (x) => x.trim().startsWith(">") && !kindOf(bare(x))), said = [l, ...more].map(bare).join(" ").trim(), kind = kindOf(said); i += 1 + more.length;
      const words = kind ? said.replace(kind[0], "") : said;
      if (words) out.push({ t: "note", kind: kind?.[1] ?? "remember", blocks: [{ t: "p", text: words[0]!.toUpperCase() + words.slice(1) }] });
      continue;
    }
    if (/^\?\s/.test(s)) {
      const answer = run(i + 1, (x) => /^\s*=\s/.test(x)); i += 1 + answer.length;
      // A question nobody has answered yet has nothing to open.
      if (!answer.length) out.push({ t: "note", kind: "class", blocks: [{ t: "p", text: s.slice(1).trim() }] });
      else out.push({ t: "ask", q: s.slice(1).trim(), blocks: answer.map((x): Block => ({ t: "p", text: x.trim().slice(1).trim() })) });
      continue;
    }
    const para = [l, ...run(i + 1, (x) => !special(x))]; i += para.length;
    out.push({ t: "p", text: para.map((x) => x.trim()).join(" ") });
  }
  return out;
}
export const picturesIn = (text: string) => [...text.matchAll(/\(picture:([a-f\d]{24})\)/gi)].map((m) => m[1]!.toLowerCase());
