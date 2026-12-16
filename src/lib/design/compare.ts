import type { Group } from "./tasks";

/** How a design is scored: both pages are drawn in the student's browser and measured, then compared piece by piece here. Nothing is guessed by AI. */
export interface Rect { x: number; y: number; w: number; h: number }
type Rgb = [number, number, number];
export interface Words extends Rect { text: string; color: Rgb; size: number; weight: number; under: boolean; lean?: boolean }
export interface Box extends Rect { tag: string; holds: string; bg: Rgb | null; fade: boolean; radius: number; line: { w: number; color: Rgb } | null; shadow: boolean; src: string }
export interface Snap { w: number; h: number; words: Words[]; boxes: Box[] }

export const PARTS = { content: "Everything is there", place: "Places and sizes", colour: "Colours", detail: "Fonts and corners", tags: "The right HTML and CSS" } as const;
export type Part = keyof typeof PARTS;
const WORTH: Record<"html" | "basics" | "css", Record<Part, number>> = { basics: { content: 0.5, place: 2.5, colour: 2, detail: 2, tags: 3 }, css: { content: 1.5, place: 3.5, colour: 1.5, detail: 1.5, tags: 2 }, html: { content: 2, place: 2, colour: 0.5, detail: 0.5, tags: 5 } };
export const worthOf = (g: Group) => WORTH[g === "html" ? "html" : g === "css" ? "basics" : "css"];
export interface Issue { text: string; part: Part; cost: number; /** Where to look: on the design, and on the student's page. */ at?: Rect; mine?: Rect; phone?: boolean }
export interface Report { points: number; parts: { part: Part; got: number; of: number }[]; issues: Issue[] }
export const PASS = 8, PERFECT = 9.5;

const far = (a: Rgb, b: Rgb) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) / 441.7;
/** Full marks up to `free`, none from `none` on. */
const near = (d: number, free: number, none: number) => Math.max(0, Math.min(1, 1 - (d - free) / (none - free)));
const sameColour = (a: Rgb, b: Rgb) => near(far(a, b), 0.03, 0.35);
export const hex = (c: Rgb) => `#${c.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("")}`;
const median = (l: number[]) => (l.length ? [...l].sort((a, b) => a - b)[Math.floor(l.length / 2)]! : 0);
const cut = (s: string) => (s.length > 32 ? `${s.slice(0, 30).trimEnd()}…` : s), key = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim(), px = (n: number) => `${Math.round(n)}px`;

/** Pairs each thing on the design with the likeliest one on the student's page. Every one is used once. */
function pair<A, B>(a: A[], b: B[], cost: (a: A, b: B) => number, limit: number) {
  const all = a.flatMap((x, i) => b.map((y, j) => [cost(x, y), i, j] as const)).filter(([c]) => c < limit).sort((x, y) => x[0] - y[0]), to = new Map<number, number>(), used = new Set<number>();
  for (const [, i, j] of all) if (!to.has(i) && !used.has(j)) { to.set(i, j); used.add(j); }
  return { to, spare: b.length - used.size };
}
const gap = (a: Rect, b: Rect) => Math.hypot(a.x + a.w / 2 - b.x - b.w / 2, a.y + a.h / 2 - b.y - b.h / 2);

function look(want: Snap, got: Snap) {
  const issues: Issue[] = [], sum: Record<Exclude<Part, "tags">, [got: number, of: number]> = { content: [0, 0], place: [0, 0], colour: [0, 0], detail: [0, 0] };
  const add = (part: keyof typeof sum, score: number, of: number, text: string, at: Rect, mine?: Rect) => { sum[part][0] += score * of; sum[part][1] += of; if (score < 0.97) issues.push({ text, part, cost: (1 - score) * of, at, mine }); };
  const words = pair(want.words, got.words, (a, b) => (key(a.text) === key(b.text) ? gap(a, b) / 4000 : Infinity), 10);
  const boxes = pair(want.boxes, got.boxes, (a, b) => gap(a, b) / 250 + Math.abs(Math.log((a.w + 1) / (b.w + 1))) + Math.abs(Math.log((a.h + 1) / (b.h + 1))) + (a.bg && b.bg ? far(a.bg, b.bg) : a.bg || b.bg ? 0.5 : 0) + (a.src !== b.src ? 2 : 0) - (a.holds && a.holds === b.holds ? 1 : 0), 2.6);
  // One wrong margin near the top pushes the whole page down. That is one mistake, so half of the place score is measured against the rest of the page.
  const all = [...[...words.to].map(([i, j]) => got.words[j]!.y - want.words[i]!.y), ...[...boxes.to].map(([i, j]) => got.boxes[j]!.y - want.boxes[i]!.y)], slide = median(all);
  const place = (a: Rect, b: Rect) => {
    const dx = [b.x - a.x, b.x + b.w / 2 - a.x - a.w / 2, b.x + b.w - a.x - a.w].reduce((m, d) => (Math.abs(d) < Math.abs(m) ? d : m)), dy = b.y - a.y;
    return { dx, dy, score: (near(Math.abs(dx) + Math.abs(dy), 4, 70) + near(Math.abs(dx) + Math.abs(dy - slide), 4, 70)) / 2 };
  };
  const moved = (dx: number, dy: number) => [Math.abs(dx) > 4 && `${px(Math.abs(dx))} too far ${dx > 0 ? "right" : "left"}`, Math.abs(dy) > 4 && `${px(Math.abs(dy))} too ${dy > 0 ? "low" : "high"}`].filter(Boolean).join(" and ") || "not quite in place";

  want.words.forEach((a, i) => {
    const b = words.to.has(i) ? got.words[words.to.get(i)!]! : null, name = `“${cut(a.text)}”`;
    add("content", b ? 1 : 0, 1, `${name} is missing`, a);
    // What isn't there can't earn its place or its colour either, but one line about it is enough.
    if (!b) { sum.place[1]++; sum.colour[1]++; sum.detail[1]++; return; }
    const p = place(a, b);
    add("place", p.score, 1, `${name} is ${moved(p.dx, p.dy)}`, a, b);
    add("colour", sameColour(a.color, b.color), 1, `${name} should be ${hex(a.color)}, and yours is ${hex(b.color)}`, a, b);
    const size = near(Math.abs(a.size - b.size) / a.size, 0.03, 0.5), bold = a.weight >= 600 === b.weight >= 600, under = a.under === b.under, lean = Boolean(a.lean) === Boolean(b.lean);
    add("detail", size * 0.55 + (bold ? 0.2 : 0) + (under ? 0.125 : 0) + (lean ? 0.125 : 0), 1, size < 0.97 ? `${name} should be ${px(a.size)} tall letters, and yours are ${px(b.size)}` : !bold ? `${name} should ${a.weight >= 600 ? "" : "not "}be bold` : !under ? `${name} should ${a.under ? "" : "not "}have a line under it` : `${name} should ${a.lean ? "lean over, in italic" : "stand straight, not italic"}`, a, b);
  });
  want.boxes.forEach((a, i) => {
    const b = boxes.to.has(i) ? got.boxes[boxes.to.get(i)!]! : null, name = a.src ? "The picture" : a.tag === "body" ? "The page" : a.holds ? `The box around “${cut(a.holds)}”` : `The ${a.tag === "input" || a.tag === "textarea" || a.tag === "select" ? "field" : "box"}`, weight = 1 + Math.min(1, (a.w * a.h) / (want.w * want.h));
    if (a.src) add("content", b ? 1 : 0, 1, "A picture is missing", a); else if (!b) issues.push({ text: `${name} is missing`, part: "place", cost: 2 * weight, at: a });
    if (!b) { sum.place[1] += weight; sum.colour[1] += a.bg || a.line ? weight : 0; sum.detail[1]++; return; }
    const p = place(a, b), dw = b.w - a.w, dh = b.h - a.h, size = near(Math.abs(dw) / Math.max(40, a.w) + Math.abs(dh) / Math.max(40, a.h), 0.03, 0.7);
    add("place", p.score * 0.5 + size * 0.5, weight, size < p.score ? `${name} should be ${Math.round(a.w)} × ${Math.round(a.h)}, and yours is ${Math.round(b.w)} × ${Math.round(b.h)}` : `${name} is ${moved(p.dx, p.dy)}`, a, b);
    if (a.bg || a.fade) add("colour", a.fade ? (b.fade ? 1 : b.bg ? 0.4 : 0) : b.bg ? sameColour(a.bg!, b.bg) : 0, weight, a.fade ? `${name} needs a gradient` : b.bg ? `${name} should be ${hex(a.bg!)}, and yours is ${hex(b.bg)}` : `${name} needs a background of ${hex(a.bg!)}`, a, b);
    const round = near(Math.abs(Math.min(a.radius, a.h / 2, a.w / 2) - Math.min(b.radius, b.h / 2, b.w / 2)), 1, 14), line = !a.line ? (b.line ? 0.4 : 1) : !b.line ? 0 : near(Math.abs(a.line.w - b.line.w), 0.5, 5) * 0.5 + sameColour(a.line.color, b.line.color) * 0.5, shade = a.shadow === b.shadow;
    add("detail", round * 0.5 + line * 0.35 + (shade ? 0.15 : 0), 1, round < 0.97 ? `${name} needs ${a.radius < 1 ? "square corners" : a.radius >= Math.min(a.h, a.w) / 2 - 1 ? "fully round corners" : `corners of ${px(a.radius)}`}` : line < 0.97 ? (a.line ? `${name} needs a ${px(a.line.w)} line in ${hex(a.line.color)}` : `${name} should have no line around it`) : `${name} should ${a.shadow ? "" : "not "}have a shadow`, a, b);
  });
  // Things that aren't on the design cost a little, so a page can't be filled with everything in the hope that something fits.
  const extra = words.spare + boxes.spare * 0.5;
  if (extra) { sum.content[1] += extra * 0.5; issues.push({ text: `Your page has ${words.spare ? "words" : "boxes"} that aren’t on the design`, part: "content", cost: extra * 0.5 }); }
  return { share: (p: keyof typeof sum) => (sum[p][1] ? sum[p][0] / sum[p][1] : 1), issues, empty: !words.to.size && !boxes.to.size };
}

export type Views = { want: Snap; got: Snap; phone?: boolean }[];
export type Shares = Record<Part, number>;
const seenIn = (views: Views) => views.map((v) => ({ ...look(v.want, v.got), phone: v.phone }));
const shareOf = (seen: ReturnType<typeof seenIn>, must: { ok: boolean }[], part: Part) => (seen.every((v) => v.empty) ? 0 : part === "tags" ? (must.length ? must.filter((m) => m.ok).length / must.length : 1) : seen.reduce((n, v) => n + v.share(part), 0) / seen.length);
/** How much of each part is right already. Asked about the page a student starts with. */
export function sharesOf(views: Views, must: { ok: boolean }[]): Shares { const seen = seenIn(views); return Object.fromEntries((Object.keys(PARTS) as Part[]).map((p) => [p, shareOf(seen, must, p)])) as Shares; }
/** What was right before the student wrote anything earns nothing, unless there was nothing to do in that part. */
const earned = (share: number, start = 0) => (start > 0.9 ? share : Math.max(0, (share - start) / (1 - start)));

/** `views` are the two pages at each width. `must` says which of the checks passed. `start` is how the page was when it was opened. */
export function compare(group: Group, views: Views, must: { say: string; ok: boolean }[], start?: Shares | null): Report {
  const worth = worthOf(group), seen = seenIn(views);
  const parts = (Object.keys(PARTS) as Part[]).map((part) => {
    const share = earned(shareOf(seen, must, part), start?.[part]);
    return { part, got: Math.round(share * worth[part] * 100) / 100, of: worth[part] };
  });
  const issues = [...must.filter((m) => !m.ok).map((m): Issue => ({ text: `Still to do: ${m.say[0]!.toLowerCase()}${m.say.slice(1)}`, part: "tags", cost: 2 })), ...seen.flatMap((v) => v.issues.map((i) => ({ ...i, ...(v.phone && { phone: true }) })))];
  // The same trouble on ten list items is worth saying once or twice, not ten times.
  const told = new Map<string, number>(), top = issues.sort((a, b) => b.cost - a.cost).filter((i) => { const k = i.text.replace(/“[^”]*”/g, "").replace(/\d+/g, ""), n = (told.get(k) ?? 0) + 1; told.set(k, n); return n <= 2; });
  return { points: pointsOf(parts), parts, issues: top.slice(0, 8) };
}
export const pointsOf = (parts: { got: number }[]) => Math.round(parts.reduce((n, p) => n + p.got, 0) * 10) / 10;
/** For the server, which can't draw a page: each part stays within what it can be worth, and the points are added up again. */
export const honest = (group: Group, parts: { part: Part; got: number }[]) => (Object.keys(PARTS) as Part[]).map((part) => { const of = worthOf(group)[part]; return { part, of, got: Math.min(of, Math.max(0, parts.find((p) => p.part === part)?.got ?? 0)) }; });
