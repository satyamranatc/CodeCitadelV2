import { cellAt, placeOf } from "./sheet";

/**
 * A sheet that moves: a list of steps, each with one sentence. Nothing in here draws. `plan` works out how the sheet looks before and after
 * every step and how long each one takes, so that the page and the films can draw any moment of it, forwards and backwards.
 */
export interface Step {
  /** The sentence below the picture. */ say: string;
  /** The mouse goes here and selects it. */ at?: string;
  /** What the formula bar says, at once or letter by letter. */ bar?: string; type?: string;
  /** What stands in these cells when the step is over. */ set?: Record<string, string>;
  /** Coloured borders, blue, red and purple, as Excel draws them around what a formula uses. */ look?: string[];
  /** A copy of a value travels from one cell to another. */ fly?: [from: string, to: string][];
  /** A finger runs over these cells. Where it finds something, that cell stays marked and the note beside it says why. */ run?: { over: string; hit?: Record<string, string> };
  /** The small square is pulled from the first cell to the last, and `set` fills in on the way. */ pull?: [from: string, to: string];
  /** The rows below the header in a new order, by their number now. `cols` moves only these columns, which is the famous mistake. */ order?: number[]; cols?: string;
  /** Rows that a filter hides. An empty list brings them back. */ hide?: number[];
  /** An empty row comes in at this number, or this row goes. */ insert?: number; cut?: number;
  /** The colour of cells: good, bad, gold, soft, brand, or nothing. */ paint?: Record<string, string>;
  /** A short word beside a cell. */ tag?: Record<string, string>;
  /** A key that is pressed. */ key?: string;
  chart?: ShowChart | null; /** Lines below the sheet. One that begins with * is switched on. */ list?: string[];
  /** Borders, notes and tags of the step before stay. */ keep?: boolean;
}
export interface ShowChart { kind: "column" | "line" | "dots"; names?: string; vals: string; /** Where the axis starts, and where it ends. */ from?: number; to?: number; hot?: number[]; /** For dots: lines with a name, such as average and median. */ marks?: [name: string, value: number][]; title?: string }
export interface Show { rows: string[][]; /** How wide the columns are, compared with each other. */ cols?: number[]; /** The first row is no header. */ plain?: boolean; steps: Step[] }

export interface State { cells: string[][]; rows: number[]; sel?: string; bar: string; looks: string[]; tags: Record<string, string>; marked: Record<string, string>; hidden: number[]; paint: Record<string, string>; chart: ShowChart | null; list: string[] }
export interface Beat { step: Step; from: number; /** When each part of it happens, counted from its own beginning. */ move: number; run: number; type: number; act: number; all: number; before: State; after: State }

/** "B2:C3" as B2, B3, C2, C3. */
export const cellsIn = (range: string) => { const [a = "", b = a] = range.split(":"), [r1, c1] = placeOf(a), [r2, c2] = placeOf(b), out: string[] = []; for (let c = c1; c <= c2; c++) for (let r = r1; r <= r2; r++) out.push(cellAt(r, c)); return out; };
export const textAt = (s: State, at: string) => { const [r, c] = placeOf(at); return s.cells[r - 1]?.[c - 1] ?? ""; };
export const numberOf = (s: string) => Number(s.replace(/[₹,%\s]/g, "")) || 0;
const words = (s: string) => s.split(/\s+/).length;

function after(s: State, p: Step): State {
  const cells = s.cells.map((r) => [...r]), n: State = { ...s, cells, looks: p.look ?? (p.keep ? s.looks : []), tags: { ...(p.keep && s.tags), ...p.tag }, marked: p.keep ? { ...s.marked, ...p.run?.hit } : p.run?.hit ?? {}, hidden: p.hide ?? s.hidden, paint: { ...s.paint, ...p.paint }, chart: p.chart === undefined ? s.chart : p.chart, list: p.list ?? s.list, sel: p.pull?.[1] ?? p.at ?? s.sel, bar: p.type ?? p.bar ?? (p.at && p.at !== s.sel ? "" : s.bar) };
  if (p.order) { const first = cells.length - p.order.length, only = p.cols ? [...p.cols].map((c) => c.charCodeAt(0) - 65) : null, old = cells.map((r) => [...r]); p.order.forEach((from, i) => { const row = old[from - 1]!, to = cells[first + i]!; row.forEach((v, c) => { if (!only || only.includes(c)) to[c] = v; }); }); if (!only) { const paint = { ...n.paint }; for (const k of Object.keys(paint)) if (placeOf(k)[0] > first) delete paint[k]; for (const [k, v] of Object.entries(s.paint)) { const [r, c] = placeOf(k), to = p.order.indexOf(r); if (to >= 0) paint[cellAt(first + to + 1, c)] = v; } n.paint = paint; } }
  if (p.insert) cells.splice(p.insert - 1, 0, cells[0]!.map(() => "")); if (p.cut) cells.splice(p.cut - 1, 1);
  for (const [at, v] of Object.entries(p.set ?? {})) { const [r, c] = placeOf(at); while (cells.length < r) cells.push([]); cells[r - 1]![c - 1] = v; }
  return n;
}
/** Every step with its times and with the sheet before and after it. */
export function plan(show: Show): { beats: Beat[]; all: number; rows: number; cols: number } {
  let s: State = { cells: show.rows.map((r) => [...r]), rows: [], bar: "", looks: [], tags: {}, marked: {}, hidden: [], paint: {}, chart: null, list: [] }, t = 0;
  const beats = show.steps.map((step): Beat => {
    const before = s; s = after(s, step);
    const move = (step.at && step.at !== before.sel) || step.pull ? 520 : 0, run = step.run ? cellsIn(step.run.over).length * 300 : 0, type = step.type ? Math.max(500, step.type.length * 62) : 0;
    const act = step.pull ? 1100 : step.fly ? 750 + (step.fly.length - 1) * 160 : step.order || step.hide || step.insert || step.cut ? 900 : step.chart !== undefined || step.set || step.paint || step.list ? 650 : 0;
    const all = Math.max(move + run + type + act + 1100, Math.min(7000, 900 + words(step.say) * 290)), b = { step, from: t, move, run, type, act, all, before, after: s }; t += all; return b;
  });
  const every = [beats[0]?.before, ...beats.map((b) => b.after)].filter((x) => x !== undefined);
  return { beats, all: t, rows: Math.max(...every.map((x) => x.cells.length)), cols: Math.max(...every.flatMap((x) => x.cells.map((r) => r.length))) };
}
/** Slow at both ends. */
export const ease = (x: number) => { const p = Math.min(1, Math.max(0, x)); return p < 0.5 ? 4 * p ** 3 : 1 - (-2 * p + 2) ** 3 / 2; };
