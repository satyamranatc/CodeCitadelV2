/**
 * The board Aethria teaches at: what can stand on it, how a mind map is laid out, and how a lesson goes from one thing to the next.
 * A lesson is only data, so our notes, the algorithms, the models and the AI all fill the same board.
 */
import { clamp } from "./aethria-shape";
import type { FingerCheck } from "./companion";
import { RUNS } from "./dsa/play";
import type { Toy } from "./dsa/play";
import type { Given } from "./dsa/steps";

export interface MapNode { id: string; label: string; note?: string; /** The one it hangs on. The first of all hangs on nothing. */ to?: string; /** The lesson behind it. */ go?: string }
/** One stroke of a drawing. Everything is measured on a sheet that is 100 wide and 64 high. `tone` is a colour: 0 ink, 1 brand, 2 sky, 3 gold, 4 pink. */
export type Stroke = { tone?: number } & ({ t: "line" | "arrow"; a: [number, number]; b: [number, number] } | { t: "circle"; at: [number, number]; r: number; fill?: boolean } | { t: "box"; at: [number, number]; w: number; h: number; fill?: boolean } | { t: "path"; points: [number, number][]; close?: boolean } | { t: "words"; at: [number, number]; text: string; big?: boolean });
export type Show =
  | { kind: "map"; nodes: MapNode[] } | { kind: "flow"; nodes: string[]; links: [number, number, string][] } | { kind: "draw"; strokes: Stroke[] } | { kind: "art"; name: string; data: unknown; caption?: string }
  | { kind: "code"; code: string; lang: string; print?: string } | { kind: "table"; head: string[]; rows: string[][] } | { kind: "words"; title: string; points: string[]; code?: string } | { kind: "run"; toy: Toy; given?: Given } | { kind: "model"; id: string };
export interface Beat {
  say: string; /** What is written below the board, when that isn't what is said. */ text?: string; /** What stands on the board from here on. Without it, the last thing stays. */ show?: Show;
  /** What this is about: a node or a part by its id, "all" of it, or how many boxes and strokes are there already. */ focus?: string; /** The step of an algorithm. */ step?: number; /** Shown for a moment, and not said. */ quick?: boolean;
}
export interface Lesson { id: string; title: string; /** Where it was taken from. */ from: { name: string; path?: string } | null; beats: Beat[]; check?: FingerCheck | null }

export const SHEET = { w: 100, h: 64 };
/** What stands on the board at a beat. */
export const showAt = (l: Lesson, n: number): Show | null => { for (let i = Math.min(n, l.beats.length - 1); i >= 0; i--) if (l.beats[i]!.show) return l.beats[i]!.show!; return null; };

/** An algorithm becomes one beat for each step. With other numbers it is a new lesson. A long one is only shown in the middle, or nobody would wait for the end. */
export function unfold(l: Lesson, given?: Given): Lesson {
  const beats = l.beats.flatMap((b): Beat[] => {
    if (b.show?.kind !== "run") return [b]; const toy = b.show.toy, run = RUNS[toy.slug]; if (!run) return [];
    const g = given ?? b.show.given ?? toy.start, steps = run(g), many = steps.length > 13; return steps.map((s, i) => ({ say: s.say, step: i, quick: many && i >= 7 && i < steps.length - 2, ...(i ? {} : { show: { kind: "run" as const, toy, given: g } }) }));
  });
  return { ...l, beats };
}

/** The steps of a lesson in a few words each, in order, as far as they fit. */
function stepsOf(l: Lesson, room: number) { let out = ""; for (const [i, b] of l.beats.entries()) { const words = b.quick ? "" : firstWords(plainWords(b.text || b.say), 56).replace(/[.:]$/, ""), next = words && `${out && "; "}${i + 1}. ${words}`; if (out.length + next.length > room) break; out += next; } return out; }
const LOOKS_LIKE: Partial<Record<Show["kind"], string>> = { map: "a mind map", model: "a 3D model they can hold", run: "an algorithm, step by step", code: "code", table: "a table", words: "a few lines of text" };
/** What stands on the board while somebody asks, so that "this" and "the second step" mean something. */
export function sceneFor(l: Lesson, at: number, most: number): string { const n = Math.min(at, l.beats.length - 1), said = `It is at step ${n + 1}, which says: ${plainWords(l.beats[n]?.text || l.beats[n]?.say || "").slice(0, 260)}`, head = `A lesson called "${l.title}" (${LOOKS_LIKE[showAt(l, n)?.kind ?? "draw"] ?? "a drawing"}). `; return `${head}${said} All steps: ${stepsOf(l, Math.max(0, most - head.length - said.length - 14))}`.slice(0, most); }
/** What a lesson leaves behind in the talk once the board is gone. */
export const toldIn = (l: Lesson, most: number) => `(taught this at the board: "${l.title}". ${stepsOf(l, most - l.title.length - 40)})`.slice(0, most);

/* ---- Words ---- */
/** Without the marks that our notes are written with. */
export const plainWords = (s: string) => s.replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/[`*]{1,3}([^`*]+)[`*]{1,3}/g, "$1").replace(/(^|[^\w])_{1,3}([^_]+)_{1,3}(?!\w)/g, "$1$2").replace(/[`*]/g, "").replace(/\s+/g, " ").trim();
/** The first sentences that fit, never cut in the middle. */
export function firstWords(text: string, most = 220): string {
  const all = plainWords(text).match(/[^.!?।]+(?:[.!?।]+(?=\s|$)|[.!?।]+|$)/g) ?? []; let out = ""; for (const s of all) { if (out && (out + s).length > most) break; out += s; } out = out.trim();
  return out.length <= most * 1.3 ? out : `${out.slice(0, most).replace(/\s+\S*$/, "")}…`;
}
/** Words into lines that fit, with the last one cut when there are too many. */
export function lined(text: string, wide: number, size: number, most = 3): string[] {
  const room = Math.max(5, Math.floor(wide / (size * 0.55))), out: string[] = [""]; for (const w of plainWords(text).split(" ")) { const l = out.at(-1)!; if (!l) out[out.length - 1] = w; else if (l.length + 1 + w.length <= room) out[out.length - 1] = `${l} ${w}`; else out.push(w); }
  const cut = out.length > most ? [...out.slice(0, most - 1), `${out[most - 1]!.slice(0, room - 1)}…`] : out; return cut.map((l) => (l.length > room ? `${l.slice(0, room - 1)}…` : l));
}

/* ---- The mind map ---- */
export interface MapBox { id: string; x: number; y: number; w: number; h: number; lines: string[]; size: number; level: number; /** Which branch it is on, for its colour. */ branch: number; to?: string; go?: string; note?: string }
export interface MapPlan { boxes: MapBox[]; w: number; h: number; tall: boolean }
const LEVEL = [{ w: 196, size: 18, pad: 15 }, { w: 178, size: 15.5, pad: 11 }, { w: 188, size: 14, pad: 8 }] as const;
/** Branches on both sides of the middle on a wide board, and one under the other on a narrow one. `x` and `y` are the middle of each box. */
export function planOfMap(nodes: MapNode[], tall: boolean): MapPlan {
  const root = nodes.find((n) => !n.to) ?? nodes[0]!, kids = (id: string) => nodes.filter((n) => n.to === id && n !== root), box = (n: MapNode, level: number, branch: number): MapBox => { const l = LEVEL[Math.min(2, level)]!, lines = lined(n.label, l.w - l.pad * 2, l.size); return { id: n.id, x: 0, y: 0, w: l.w, h: lines.length * l.size * 1.25 + l.pad * 2, lines, size: l.size, level, branch, to: n.to, go: n.go, note: n.note }; };
  const middle = box(root, 0, 0), branches = kids(root.id).map((n, i) => { const b = box(n, 1, i), leaves = kids(n.id).map((k) => box(k, 2, i)), sum = leaves.reduce((s, x) => s + x.h + 10, -10); return { b, leaves, h: Math.max(b.h, sum) }; }), out = [middle], GAP = 26;
  const stack = (list: typeof branches, bx: number, lx: number, top: number) => { let y = top; for (const { b, leaves, h } of list) { b.x = bx; b.y = y + h / 2; let ly = y + (h - leaves.reduce((s, x) => s + x.h + 10, -10)) / 2; for (const x of leaves) { x.x = lx; x.y = ly + x.h / 2; ly += x.h + 10; } y += h + GAP; out.push(b, ...leaves); } return y - GAP; }, sum = (list: typeof branches) => list.reduce((s, x) => s + x.h + GAP, -GAP);
  if (tall) { middle.x = 98; middle.y = middle.h / 2; const end = stack(branches, 118, 118 + 89 + 26 + 94, middle.h + 34); const w = branches.some((b) => b.leaves.length) ? 424 : 400; return { boxes: out, w, h: Math.max(middle.h, end), tall }; }
  // The two sides get about the same height, in the order that they are told: down the right side, then down the left.
  let right = 0, best = Infinity; for (let i = 1; i <= branches.length; i++) { const d = Math.abs(sum(branches.slice(0, i)) - sum(branches.slice(i))); if (d < best) { best = d; right = i; } } const a = branches.slice(0, right), z = branches.slice(right), leafy = (l: typeof branches) => l.some((b) => b.leaves.length), ha = sum(a), hz = Math.max(0, sum(z)), h = Math.max(ha, hz, middle.h), side = 98 + 62 + 89, far = side + 89 + 40 + 94, L = z.length ? (leafy(z) ? far + 94 : side + 89) : 98, R = a.length ? (leafy(a) ? far + 94 : side + 89) : 98;
  middle.x = L; middle.y = h / 2; stack(a, L + side, L + far, (h - ha) / 2); if (z.length) stack(z, L - side, L - far, (h - hz) / 2); return { boxes: out, w: L + R, h, tall };
}
/** The line from a node to the one it hangs on. It goes along when either is moved. */
export function branchPath(from: { x: number; y: number; w: number; h: number; level: number }, to: { x: number; y: number; w: number; h: number }, tall: boolean): string {
  if (tall && from.level === 0) { const x = Math.min(from.x - from.w * 0.32, to.x - to.w / 2 - 16), end = to.x - to.w / 2; return `M${x} ${from.y}V${to.y - 12}Q${x} ${to.y} ${x + 12} ${to.y}H${end}`; }
  const s = to.x >= from.x ? 1 : -1, x1 = from.x + (s * from.w) / 2, x2 = to.x - (s * to.w) / 2, m = (x1 + x2) / 2; return `M${x1} ${from.y}C${m} ${from.y} ${m} ${to.y} ${x2} ${to.y}`;
}
/** Which nodes have been told by now, in the order they appear: the middle, then every branch with what hangs on it. */
export function toldBy(l: Lesson, n: number): Set<string> {
  const show = showAt(l, n), out = new Set<string>(); if (show?.kind !== "map") return out; const root = show.nodes.find((x) => !x.to); if (root) out.add(root.id);
  for (let i = 0; i <= n && i < l.beats.length; i++) { if (showAt(l, i) !== show) { const s = showAt(l, i); if (s?.kind !== "map" || s.nodes[0]?.id !== show.nodes[0]?.id) continue; } const f = l.beats[i]!.focus; if (f === "all") show.nodes.forEach((x) => out.add(x.id)); else if (f) { let x = show.nodes.find((k) => k.id === f); if (!x) continue; show.nodes.filter((k) => k.to === f).forEach((k) => out.add(k.id)); while (x) { out.add(x.id); x = show.nodes.find((k) => k.id === x!.to); } } }
  return out;
}
/** Where the board looks: at everything, or closely at one branch. */
export function lookAt(plan: MapPlan, at: Map<string, { x: number; y: number }>, focus: string | undefined, seen: Set<string>, w: number, h: number): { x: number; y: number; k: number } {
  const there = plan.boxes.filter((b) => seen.has(b.id)), one = plan.boxes.find((b) => b.id === focus), top = one && (one.level === 2 ? plan.boxes.find((b) => b.id === one.to) : one), close = Boolean(top && top.level > 0), pad = plan.tall ? 12 : 22;
  const round = (list: MapBox[]) => {
    let l = Infinity, t = Infinity, r = -Infinity, e = -Infinity; for (const b of list) { const p = at.get(b.id) ?? b; l = Math.min(l, p.x - b.w / 2); r = Math.max(r, p.x + b.w / 2); t = Math.min(t, p.y - b.h / 2); e = Math.max(e, p.y + b.h / 2); }
    if (plan.tall) l = Math.min(l, 0); return { l, t, r, e, k: Math.min(w / (r - l + pad * 2), h / (e - t + pad * 2)) };
  };
  if (close) {
    // One branch, with the middle in sight as long as the words are still easy to read with it.
    const few = plan.boxes.filter((b) => b.id === top!.id || b.to === top!.id), near = round(few), wide = round([plan.boxes[0]!, ...few]), v = wide.k >= Math.min(0.92, near.k * 0.97) ? wide : near; return { x: (v.l + v.r) / 2, y: (v.t + v.e) / 2, k: clamp(v.k, 0.3, 1.45) };
  }
  // All of it. On a small board that would be too small to read or to tap, so it begins at the top there, and the rest is a drag away.
  const v = round(there.length ? there : plan.boxes), least = plan.tall ? Math.min(0.9, w / (v.r - v.l + pad * 2)) : 0.5, k = clamp(v.k, least, 1.25); return { x: k > v.k && !plan.tall ? plan.boxes[0]!.x : (v.l + v.r) / 2, y: k > v.k && plan.tall ? v.t - pad + h / k / 2 : (v.t + v.e) / 2, k };
}
