/**
 * A small Excel for the notes. It works out formulas the way Excel does, so a reader can try one on the page without having Excel,
 * and so that `npm run notes` can check every formula the notes print. It knows the functions the notes teach, not all of them.
 */
export type Val = number | string | boolean | null | Err;
export class Err { constructor(readonly code: string) {} toString() { return this.code; } }
/** What was typed into a cell. A text that begins with = is a formula. */
export type Raw = string | number | boolean | null;
export interface Table { sheet: string; top: number; left: number; heads: string[]; rows: number }
export interface Book { sheets: Record<string, Record<string, Raw>>; tables?: Record<string, Table>; /** What =TODAY() says, as a day number. A fixed one keeps the notes the same every day. */ today?: number }
type Grid = Val[][];
type Out = Val | Grid;

const NA = new Err("#N/A"), VALUE = new Err("#VALUE!"), DIV = new Err("#DIV/0!"), REF = new Err("#REF!"), NAME = new Err("#NAME?"), NUM = new Err("#NUM!"), SPILL = new Err("#SPILL!"), LOOP = new Err("#LOOP!");
export const letters = (n: number) => { let s = ""; for (; n; n = Math.floor((n - 1) / 26)) s = String.fromCharCode(65 + ((n - 1) % 26)) + s; return s; };
export const column = (s: string) => [...s.toUpperCase()].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0);
export const cellAt = (r: number, c: number) => letters(c) + r;
export const placeOf = (a1: string): [row: number, col: number] => { const m = /^\$?([A-Z]+)\$?(\d+)$/i.exec(a1)!; return [Number(m[2]), column(m[1]!)]; };

// ---------- Days. 1 is 1 January 1900, and Excel believes that year had a 29 February.
const DAY = 86_400_000, ZERO = Date.UTC(1899, 11, 30);
export const dayOf = (y: number, m: number, d: number) => Math.round((Date.UTC(y, m - 1, d) - ZERO) / DAY);
const dateOf = (n: number) => { const d = new Date(ZERO + Math.floor(n) * DAY); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), w: d.getUTCDay() }; };
const MONTHS = "January February March April May June July August September October November December".split(" "), DAYS = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
const pad = (n: number, w = 2) => String(n).padStart(w, "0");
/** 1234567 as 12,34,567 or as 1,234,567. */
const commas = (s: string, indian: boolean) => { const [i = "", f] = s.split("."), minus = i.startsWith("-") ? "-" : "", n = i.replace("-", ""), t = indian ? n.replace(/\B(?=(\d{2})*\d{3}$)/g, ",") : n.replace(/\B(?=(\d{3})+$)/g, ","); return minus + t + (f === undefined ? "" : `.${f}`); };
/** Rounds the way people do: 2.5 is 3 and -2.5 is -3, and 1.005 is not robbed by the computer's own way of writing it. */
const round = (n: number, d: number) => { const k = 10 ** d, x = Math.abs(n) * k, r = Math.floor(x + 0.5 + 1e-9 * Math.max(1, x * 1e-4)); return (Math.sign(n) * r) / k || 0; };
export function formatText(v: number, f: string): string {
  if (/general/i.test(f)) return show(v);
  if (/^\[h\]:mm$/i.test(f)) { const m = Math.round(v * 1440); return `${Math.floor(m / 60)}:${pad(m % 60)}`; }
  if (/[dyhs]|mmm|^m+$/i.test(f.replace(/"[^"]*"/g, ""))) {
    const { y, m, d, w } = dateOf(v), t = Math.round((v - Math.floor(v)) * 86400), h = Math.floor(t / 3600), noon = /am\/pm/i.test(f); let hour = false;
    return f.replace(/"([^"]*)"|yyyy|yy|mmmm|mmm|mm|m|dddd|ddd|dd|d|hh|h|ss|am\/pm/gi, (p, q?: string) => {
      const k = p.toLowerCase(); if (q !== undefined) return q; if (k.startsWith("h")) hour = true;
      const H = noon ? h % 12 || 12 : h, minutes = Math.floor((t % 3600) / 60);
      if (hour && k === "mm") { hour = false; return pad(minutes); }
      return ({ yyyy: `${y}`, yy: `${y}`.slice(2), mmmm: MONTHS[m - 1], mmm: MONTHS[m - 1]!.slice(0, 3), mm: pad(m), m: `${m}`, dddd: DAYS[w], ddd: DAYS[w]!.slice(0, 3), dd: pad(d), d: `${d}`, hh: pad(H), h: `${H}`, ss: pad(t % 60), "am/pm": h < 12 ? "AM" : "PM" } as Record<string, string>)[k]!;
    });
  }
  const m = /^([^#0]*)([#0,]*)(?:\.(0+))?(%?)(.*)$/.exec(f); if (!m) return show(v);
  const [, before = "", whole = "", after = "", percent, end = ""] = m, n = round(percent ? v * 100 : v, after.length), s = Math.abs(n).toFixed(after.length), least = (whole.match(/0/g) ?? []).length, [i = "", dec] = s.split(".");
  const full = `${i.padStart(least, "0")}${dec === undefined ? "" : `.${dec}`}`;
  return `${n < 0 ? "-" : ""}${before.replace(/"/g, "")}${whole.includes(",") ? commas(full, /#,##,/.test(whole)) : full}${percent}${end.replace(/"/g, "")}`;
}
/** How a cell without a format shows its value. */
export function show(v: Val): string {
  if (v === null) return ""; if (v instanceof Err) return v.code; if (typeof v === "boolean") return v ? "TRUE" : "FALSE"; if (typeof v === "string") return v;
  return Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(Math.abs(v) < 1 ? 9 : 10)));
}

// ---------- Reading a formula
type Node = { k: "lit"; v: Val } | { k: "ref"; sheet?: string; a: string; b?: string; whole?: boolean; spill?: boolean } | { k: "table"; name?: string; from?: string; to?: string; row?: boolean; heads?: boolean } | { k: "call"; name: string; args: (Node | null)[] } | { k: "op"; op: string; l: Node; r: Node } | { k: "neg"; x: Node } | { k: "pct"; x: Node };
const TOKEN = /\s*(?:("(?:[^"]|"")*")|(#N\/A|#[A-Z/0]+[!?])|((?:'[^']+'|[A-Za-z_]\w*)!)?(\$?[A-Za-z]{1,3}\$?\d+(?::\$?[A-Za-z]{1,3}\$?\d+)?|\$?[A-Za-z]{1,3}:\$?[A-Za-z]{1,3})(?![\w(.[])(#)?|([A-Za-z_][\w.]*)?(\[(?:[^[\]]|\[[^\]]*\])*\])|([A-Za-z_][\w.]*)|(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+)|(<=|>=|<>|[-+*/^&=<>(),%;]))/y;
interface Tok { t: "text" | "err" | "ref" | "table" | "name" | "num" | "op"; s: string; sheet?: string; spill?: boolean; of?: string }
function tokens(f: string): Tok[] {
  const out: Tok[] = []; TOKEN.lastIndex = 0;
  while (TOKEN.lastIndex < f.length) {
    if (!f.slice(TOKEN.lastIndex).trim()) break; const m = TOKEN.exec(f); if (!m) throw VALUE;
    const [, text, err, sheet, ref, spill, of, table, name, num, op] = m;
    out.push(text !== undefined ? { t: "text", s: text.slice(1, -1).replaceAll('""', '"') } : err ? { t: "err", s: err } : ref ? { t: "ref", s: ref.replaceAll("$", "").toUpperCase(), sheet: sheet?.slice(0, -1).replaceAll("'", ""), spill: Boolean(spill) } : table ? { t: "table", s: table, of } : name ? { t: "name", s: name } : num ? { t: "num", s: num } : { t: "op", s: op === ";" ? "," : op! });
  }
  return out;
}
/** Weakest first. Everything in one line is worked out from left to right, the power sign too, as Excel does. */
const LEVELS = [["=", "<>", "<", ">", "<=", ">="], ["&"], ["+", "-"], ["*", "/"], ["^"]];
function parse(formula: string): Node {
  const T = tokens(formula.replace(/^=/, "")); let i = 0; const is = (s: string) => T[i]?.t === "op" && T[i]!.s === s;
  const level = (n: number): Node => { if (n === LEVELS.length) return unary(); let l = level(n + 1); while (T[i]?.t === "op" && LEVELS[n]!.includes(T[i]!.s)) { const op = T[i++]!.s; l = { k: "op", op, l, r: level(n + 1) }; } return l; };
  const unary = (): Node => { if (is("-")) { i++; return { k: "neg", x: unary() }; } if (is("+")) { i++; return unary(); } let x = one(); while (is("%")) { i++; x = { k: "pct", x }; } return x; };
  const one = (): Node => {
    const t = T[i++]; if (!t) throw VALUE;
    if (t.t === "text") return { k: "lit", v: t.s }; if (t.t === "num") return { k: "lit", v: Number(t.s) }; if (t.t === "err") return { k: "lit", v: new Err(t.s) };
    if (t.t === "ref") { const [a = "", b] = t.s.split(":"); return { k: "ref", sheet: t.sheet, a, b, whole: !/\d/.test(a), spill: t.spill }; }
    if (t.t === "table") return column2(t.s, t.of);
    if (t.t === "op" && t.s === "(") { const x = level(0); if (!is(")")) throw VALUE; i++; return x; }
    if (t.t !== "name") throw VALUE;
    if (!is("(")) return /^(true|false)$/i.test(t.s) ? { k: "lit", v: /true/i.test(t.s) } : { k: "table", name: t.s };
    i++; const args: (Node | null)[] = [];
    while (!is(")")) { if (i >= T.length) throw VALUE; if (is(",")) { args.push(null); i++; if (is(")")) args.push(null); continue; } args.push(level(0)); if (is(",")) { i++; if (is(")")) args.push(null); } else if (!is(")")) throw VALUE; }
    i++; return { k: "call", name: t.s.toUpperCase(), args };
  };
  const x = level(0); if (i < T.length) throw VALUE; return x;
}
/** Sales[Amount], [@Price], Sales[[Area]:[Amount]] and Sales[#Headers]. */
function column2(s: string, name?: string): Node {
  const x = s.slice(1, -1).trim(); if (/^#headers$/i.test(x)) return { k: "table", name, heads: true }; if (/^#(data|all)$/i.test(x)) return { k: "table", name };
  const row = x.startsWith("@"), y = row ? x.slice(1) : x, two = /^\[([^\]]+)\]:\[([^\]]+)\]$/.exec(y); if (two) return { k: "table", name, from: two[1], to: two[2], row };
  return { k: "table", name, from: y.replace(/^\[|\]$/g, ""), row };
}

// ---------- Working it out
const isGrid = (x: Out): x is Grid => Array.isArray(x), grid = (x: Out): Grid => (isGrid(x) ? x : [[x]]), flat = (x: Out): Val[] => (isGrid(x) ? x.flat() : [x]);
const one = (x: Out): Val => (isGrid(x) ? x[0]?.[0] ?? null : x);
const bad = (v: Val): v is Err => v instanceof Err;
const MON = new Map(MONTHS.flatMap((m, i) => [[m.toLowerCase(), i + 1], [m.slice(0, 3).toLowerCase(), i + 1]]));
/** Text that looks like a number is one as soon as somebody counts with it. */
export function readNumber(s: string): number | null {
  const t = s.trim().replace(/^₹\s?/, ""); if (!t) return null; if (/^[-+]?(\d[\d,]*\.?\d*|\.\d+)(e[-+]?\d+)?$/i.test(t)) return Number(t.replaceAll(",", "")); if (/^[-+]?[\d.,]+\s?%$/.test(t)) return Number(t.replace(/[,%\s]/g, "")) / 100;
  const d = /^(\d{1,2})[-/ ](\d{1,2}|[a-z]+)[-/ ](\d{4}|\d{2})$/i.exec(t); if (!d) return null;
  const m = MON.get(d[2]!.toLowerCase()) ?? Number(d[2]); return m >= 1 && m <= 12 && Number(d[1]) >= 1 && Number(d[1]) <= 31 ? dayOf(Number(d[3]) + (d[3]!.length === 2 ? 2000 : 0), m, Number(d[1])) : null;
}
const num = (v: Val): number => { if (typeof v === "number") return v; if (v === null) return 0; if (typeof v === "boolean") return v ? 1 : 0; if (bad(v)) throw v; const n = readNumber(v); if (n === null) throw VALUE; return n; };
const str = (v: Val): string => { if (bad(v)) throw v; return show(v); };
const yes = (v: Val): boolean => { if (bad(v)) throw v; if (typeof v === "string") { if (/^true$/i.test(v)) return true; if (/^false$/i.test(v)) return false; throw VALUE; } return Boolean(v); };
/** Numbers come before words, words before TRUE and FALSE, and capital letters make no difference. */
const rank = (v: Val) => (typeof v === "number" || v === null ? 0 : typeof v === "string" ? 1 : 2);
const compare = (a: Val, b: Val): number => { if (bad(a)) throw a; if (bad(b)) throw b; if (a === null && typeof b === "string") a = ""; if (b === null && typeof a === "string") b = ""; if (rank(a) !== rank(b)) return rank(a) - rank(b); if (typeof a === "string") { const x = a.toLowerCase(), y = (b as string).toLowerCase(); return x < y ? -1 : x > y ? 1 : 0; } const x = Number(a ?? 0), y = Number(b ?? 0); return Math.abs(x - y) <= 1e-15 * Math.max(Math.abs(x), Math.abs(y)) * 4 ? 0 : Math.sign(x - y); };
function operate(op: string, a: Val, b: Val): Val {
  if (bad(a)) return a; if (bad(b)) return b;
  if (op === "&") return str(a) + str(b);
  if (LEVELS[0]!.includes(op)) { const c = compare(a, b); return op === "=" ? c === 0 : op === "<>" ? c !== 0 : op === "<" ? c < 0 : op === ">" ? c > 0 : op === "<=" ? c <= 0 : c >= 0; }
  const x = num(a), y = num(b); if (op === "/" && !y) return DIV;
  const n = op === "+" ? x + y : op === "-" ? x - y : op === "*" ? x * y : op === "/" ? x / y : x ** y;
  // 0.1 + 0.2 has to be 0.3 here as well.
  return Number.isFinite(n) ? ((op === "+" || op === "-") && Math.abs(n) < 1e-14 * Math.max(Math.abs(x), Math.abs(y)) ? 0 : n) : NUM;
}
/** Does the same with every pair of cells. One cell, one row or one column stretches to fit. */
function each(a: Out, b: Out, f: (x: Val, y: Val) => Val): Out {
  const safe = (x: Val, y: Val) => { try { return f(x, y); } catch (e) { if (e instanceof Err) return e; throw e; } };
  if (!isGrid(a) && !isGrid(b)) return safe(a, b);
  const A = grid(a), B = grid(b), R = Math.max(A.length, B.length), C = Math.max(A[0]!.length, B[0]!.length), at = (g: Grid, r: number, c: number): Val => { const row = g.length === 1 ? g[0] : g[r], v = row && (row.length === 1 ? row[0] : row[c]); return v === undefined ? NA : v; };
  return Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => safe(at(A, r, c), at(B, r, c))));
}
/** ">=1000", "<>Tea", "T*" or just a value, as SUMIFS reads them. */
function rule(c: Val): (v: Val) => boolean {
  if (typeof c !== "string") return (v) => (c === null ? v === 0 : typeof v === typeof c && v === c);
  const [, op = "=", rest = ""] = /^(<=|>=|<>|=|<|>)?([\s\S]*)$/.exec(c)!, n = readNumber(rest);
  if (n !== null) return (v) => { const x = typeof v === "number" ? v : typeof v === "string" && (op === "=" || op === "<>") ? readNumber(v) : null; return x === null ? op === "<>" : op === "=" ? x === n : op === "<>" ? x !== n : op === "<" ? x < n : op === ">" ? x > n : op === "<=" ? x <= n : x >= n; };
  if (op === "=" || op === "<>") { if (!rest) return (v) => (v === null || v === "") === (op === "="); const like = wild(rest); return (v) => (typeof v === "string" && like.test(v)) === (op === "="); }
  return (v) => { if (typeof v !== "string") return false; const x = compare(v, rest); return op === "<" ? x < 0 : op === ">" ? x > 0 : op === "<=" ? x <= 0 : x >= 0; };
}
const wild = (s: string, whole = true) => new RegExp(`${whole ? "^" : ""}${s.replace(/~([*?])|[*?]|[.+^${}()|[\]\\]/g, (m, q?: string) => (q ? `\\${q}` : m === "*" ? "[\\s\\S]*" : m === "?" ? "[\\s\\S]" : `\\${m}`))}${whole ? "$" : ""}`, "i");
const numbers = (args: Out[]): number[] => args.flatMap((a) => (isGrid(a) ? a.flat().flatMap((v) => { if (bad(v)) throw v; return typeof v === "number" ? [v] : []; }) : [num(a)]));
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0), mean = (l: number[]) => { if (!l.length) throw DIV; return sum(l) / l.length; };
const spread = (l: number[], less: number) => { if (l.length <= less) throw DIV; const m = mean(l); return Math.sqrt(sum(l.map((x) => (x - m) ** 2)) / (l.length - less)); };
const inOrder = (l: number[]) => [...l].sort((a, b) => a - b);
const share = (l: number[], p: number) => { if (!l.length || p < 0 || p > 1) throw NUM; const s = inOrder(l), at = p * (s.length - 1), i = Math.floor(at); return s[i]! + (at - i) * ((s[i + 1] ?? s[i]!) - s[i]!); };
/** Two columns of numbers side by side, without the rows where one is missing. */
const pairs = (a: Out, b: Out) => { const x = flat(a), y = flat(b); if (x.length !== y.length) throw NA; return x.flatMap((v, i) => (typeof v === "number" && typeof y[i] === "number" ? [[v, y[i] as number] as const] : [])); };
const line = (ys: Out, xs: Out) => { const p = pairs(xs, ys), mx = mean(p.map(([x]) => x)), my = mean(p.map(([, y]) => y)), xx = sum(p.map(([x]) => (x - mx) ** 2)), xy = sum(p.map(([x, y]) => (x - mx) * (y - my))), yy = sum(p.map(([, y]) => (y - my) ** 2)); if (!xx) throw DIV; return { slope: xy / xx, from: my - (xy / xx) * mx, r: xy / Math.sqrt(xx * yy) }; };
function find(what: Val, list: Val[], mode: number, wildcards: boolean): number {
  if (bad(what)) throw what;
  const like = wildcards && typeof what === "string" && /[*?]/.test(what) ? wild(what) : null, hit = list.findIndex((v) => !bad(v) && (like ? typeof v === "string" && like.test(v) : v !== null && rank(v) === rank(what) && compare(v, what) === 0));
  if (hit >= 0 || !mode) return hit;
  let best = -1; list.forEach((v, i) => { if (v === null || bad(v) || rank(v) !== rank(what)) return; const c = compare(v, what); if (mode < 0 ? c < 0 && (best < 0 || compare(v, list[best]!) >= 0) : c > 0 && (best < 0 || compare(v, list[best]!) < 0)) best = i; });
  return best;
}
const free = (w: number, kind: Val): boolean => { if (typeof kind === "string" && /^[01]{7}$/.test(kind)) return kind[(w + 6) % 7] === "1"; const k = Number(kind ?? 1); return k >= 11 ? w === k - 11 : w === (k + 5) % 7 || w === (k + 6) % 7; };
const workdays = (a: number, b: number, kind: Val, off: number[]) => { let n = 0; for (let d = Math.min(a, b); d <= Math.max(a, b); d++) if (!free(dateOf(d).w, kind) && !off.includes(d)) n++; return a > b ? -n : n; };
const months = (n: number, by: number) => { const { y, m, d } = dateOf(n), last = dateOf(dayOf(y, m + by + 1, 0)).d; return dayOf(y, m + by, Math.min(d, last)); };
const proper = (s: string) => s.toLowerCase().replace(/(^|[^\p{L}])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase());
const pay = (rate: number, n: number, now: number, later = 0) => (rate ? -(now * (1 + rate) ** n + later) * (rate / ((1 + rate) ** n - 1)) : -(now + later) / n);
const lay = (l: Val[]): Grid => l.map((v) => [v]);
const key = (r: Val[]) => JSON.stringify(r.map((v) => (typeof v === "string" ? v.toLowerCase() : v instanceof Err ? v.code : v)));

type Fn = (a: Out[]) => Out;
/** Those that read a whole range. `a[1]!` is there because Excel refuses the formula without it, and so do we, below. */
const FN: Record<string, [least: number, Fn]> = {
  SUM: [1, (a) => sum(numbers(a))], AVERAGE: [1, (a) => mean(numbers(a))], MIN: [1, (a) => Math.min(...numbers(a), ...(numbers(a).length ? [] : [0]))], MAX: [1, (a) => Math.max(...numbers(a), ...(numbers(a).length ? [] : [0]))], PRODUCT: [1, (a) => numbers(a).reduce((x, y) => x * y, 1)],
  COUNT: [1, (a) => a.flatMap(flat).filter((v) => typeof v === "number").length], COUNTA: [1, (a) => a.flatMap(flat).filter((v) => v !== null).length], COUNTBLANK: [1, (a) => flat(a[0]!).filter((v) => v === null || v === "").length],
  MEDIAN: [1, (a) => share(numbers(a), 0.5)], LARGE: [2, (a) => { const l = inOrder(numbers([a[0]!])).reverse(), v = l[num(one(a[1]!)) - 1]; if (v === undefined) throw NUM; return v; }], SMALL: [2, (a) => { const v = inOrder(numbers([a[0]!]))[num(one(a[1]!)) - 1]; if (v === undefined) throw NUM; return v; }],
  "MODE.SNGL": [1, (a) => { const l = numbers(a), n = (x: number) => l.filter((y) => y === x).length, best = l.reduce((x, y) => (n(y) > n(x) ? y : x), l[0]!); if (n(best) < 2) throw NA; return best; }],
  "STDEV.S": [1, (a) => spread(numbers(a), 1)], "STDEV.P": [1, (a) => spread(numbers(a), 0)], "VAR.S": [1, (a) => spread(numbers(a), 1) ** 2], "QUARTILE.INC": [2, (a) => share(numbers([a[0]!]), num(one(a[1]!)) / 4)], "PERCENTILE.INC": [2, (a) => share(numbers([a[0]!]), num(one(a[1]!)))],
  "RANK.EQ": [2, (a) => { const x = num(one(a[0]!)), l = numbers([a[1]!]), up = a[2] !== undefined && yes(one(a[2])); if (!l.includes(x)) throw NA; return 1 + l.filter((y) => (up ? y < x : y > x)).length; }],
  CORREL: [2, (a) => line(a[1]!, a[0]!).r], SLOPE: [2, (a) => line(a[0]!, a[1]!).slope], INTERCEPT: [2, (a) => line(a[0]!, a[1]!).from], "FORECAST.LINEAR": [3, (a) => { const l = line(a[1]!, a[2]!); return l.from + l.slope * num(one(a[0]!)); }],
  SUMPRODUCT: [1, (a) => { const g = a.map(flat); if (g.some((x) => x.length !== g[0]!.length)) throw VALUE; return sum(g[0]!.map((_, i) => g.reduce((p, x) => { const v = x[i]!; if (bad(v)) throw v; return p * (typeof v === "number" ? v : 0); }, 1))); }],
  AND: [1, (a) => a.flatMap(flat).filter((v) => v !== null).every(yes)], OR: [1, (a) => a.flatMap(flat).filter((v) => v !== null).some(yes)], NOT: [1, (a) => !yes(one(a[0]!))], TRUE: [0, () => true], FALSE: [0, () => false], NA: [0, () => NA],
  SUMIFS: [3, (a) => sum(kept(a).flatMap((v) => (typeof v === "number" ? [v] : [])))], AVERAGEIFS: [3, (a) => mean(kept(a).filter((v) => typeof v === "number"))], MAXIFS: [3, (a) => Math.max(0, ...kept(a).filter((v) => typeof v === "number"))], MINIFS: [3, (a) => { const l = kept(a).filter((v) => typeof v === "number"); return l.length ? Math.min(...l) : 0; }],
  COUNTIFS: [2, (a) => kept([a[0]!, ...a]).length], COUNTIF: [2, (a) => kept([a[0]!, a[0]!, a[1]!]).length], SUMIF: [2, (a) => sum(kept([a[2] ?? a[0]!, a[0]!, a[1]!]).flatMap((v) => (typeof v === "number" ? [v] : [])))], AVERAGEIF: [2, (a) => mean(kept([a[2] ?? a[0]!, a[0]!, a[1]!]).filter((v) => typeof v === "number"))],
  ROWS: [1, (a) => grid(a[0]!).length], COLUMNS: [1, (a) => grid(a[0]!)[0]!.length],
  MATCH: [2, (a) => { const m = a[2] === undefined ? 1 : num(one(a[2])), i = find(one(a[0]!), flat(a[1]!), -m, m === 0); if (i < 0) throw NA; return i + 1; }], XMATCH: [2, (a) => { const m = a[2] === undefined ? 0 : num(one(a[2])), i = find(one(a[0]!), flat(a[1]!), m === 2 ? 0 : m, m === 2); if (i < 0) throw NA; return i + 1; }],
  INDEX: [2, (a) => { const g = grid(a[0]!); let r = num(one(a[1]!)), c = a[2] === undefined ? 0 : num(one(a[2])); if (a[2] === undefined && g.length === 1) { c = r; r = 1; } if (r > g.length || c > g[0]!.length || r < 0 || c < 0) throw REF; const rows = r ? [g[r - 1]!] : g, out = rows.map((x) => (c ? [x[c - 1]!] : x)); return out.length === 1 && out[0]!.length === 1 ? out[0]![0]! : out; }],
  VLOOKUP: [3, (a) => { const g = grid(a[1]!), c = num(one(a[2]!)), near = a[3] === undefined || yes(one(a[3])); if (c < 1) throw VALUE; if (c > g[0]!.length) throw REF; const i = near ? closest(one(a[0]!), g.map((r) => r[0]!)) : find(one(a[0]!), g.map((r) => r[0]!), 0, true); if (i < 0) throw NA; return g[i]![c - 1]!; }],
  HLOOKUP: [3, (a) => { const g = grid(a[1]!), r = num(one(a[2]!)), near = a[3] === undefined || yes(one(a[3])); if (r > g.length) throw REF; const i = near ? closest(one(a[0]!), g[0]!) : find(one(a[0]!), g[0]!, 0, true); if (i < 0) throw NA; return g[r - 1]![i]!; }],
  XLOOKUP: [3, (a) => { const look = grid(a[1]!), back = grid(a[2]!), m = a[4] === undefined || one(a[4]) === null ? 0 : num(one(a[4])), down = look.length > 1 || look[0]!.length === 1, i = find(one(a[0]!), flat(look), m === 2 ? 0 : m, m === 2); if (down ? back.length !== look.length : back[0]!.length !== look[0]!.length) throw VALUE; if (i < 0) { if (a[3] !== undefined && one(a[3]) !== null) return a[3]; throw NA; } const got = down ? [back[i]!] : back.map((r) => [r[i]!]); return got.length === 1 && got[0]!.length === 1 ? got[0]![0]! : got; }],
  FILTER: [2, (a) => { const g = grid(a[0]!), t = grid(a[1]!), across = t.length === 1 && t[0]!.length === g[0]!.length && g.length !== 1, out = across ? g.map((r) => r.filter((_, c) => yes(t[0]![c]!))) : g.filter((_, r) => { const v = t[r]?.[0]; if (v === undefined) throw VALUE; return yes(v); }); if (!out.length || !out[0]!.length) { if (a[2] !== undefined) return a[2]; throw new Err("#CALC!"); } return out; }],
  UNIQUE: [1, (a) => { const seen = new Set<string>(); return grid(a[0]!).filter((r) => { const k = key(r); return !seen.has(k) && seen.add(k); }); }], SORT: [1, (a) => { const c = a[1] === undefined || one(a[1]) === null ? 1 : num(one(a[1])), way = a[2] === undefined ? 1 : num(one(a[2])); return [...grid(a[0]!)].sort((x, y) => way * compare(x[c - 1]!, y[c - 1]!)); }],
  SORTBY: [2, (a) => { const by = flat(a[1]!), way = a[2] === undefined ? 1 : num(one(a[2])); return grid(a[0]!).map((r, i) => [r, by[i]!] as const).sort((x, y) => way * compare(x[1], y[1])).map(([r]) => r); }], TAKE: [2, (a) => { const n = num(one(a[1]!)), g = grid(a[0]!); return n < 0 ? g.slice(n) : g.slice(0, n); }],
  SEQUENCE: [1, (a) => { const [r = 1, c = 1, from = 1, by = 1] = a.map((x) => (one(x) === null ? 1 : num(one(x)))); return Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => from + (i * c + j) * by)); }], TRANSPOSE: [1, (a) => { const g = grid(a[0]!); return g[0]!.map((_, c) => g.map((r) => r[c]!)); }],
  TEXTJOIN: [3, (a) => { const skip = yes(one(a[1]!)); return a.slice(2).flatMap(flat).map(str).filter((s) => s || !skip).join(str(one(a[0]!))); }], CONCAT: [1, (a) => a.flatMap(flat).map(str).join("")],
  "NETWORKDAYS": [2, (a) => workdays(num(one(a[0]!)), num(one(a[1]!)), 1, a[2] === undefined ? [] : numbers([a[2]]))], "NETWORKDAYS.INTL": [2, (a) => workdays(num(one(a[0]!)), num(one(a[1]!)), a[2] === undefined ? 1 : one(a[2]), a[3] === undefined ? [] : numbers([a[3]]))],
  WORKDAY: [2, (a) => { let d = num(one(a[0]!)), n = num(one(a[1]!)); const off = a[2] === undefined ? [] : numbers([a[2]]), by = Math.sign(n); while (n) { d += by; if (!free(dateOf(d).w, 1) && !off.includes(d)) n -= by; } return d; }],
  PMT: [3, (a) => { const [r = 0, n = 0, now = 0, later = 0] = a.map((x) => num(one(x))); if (!n) throw NUM; return pay(r, n, now, later); }], PV: [3, (a) => { const [r = 0, n = 0, p = 0] = a.map((x) => num(one(x))); return r ? (-p * (1 - (1 + r) ** -n)) / r : -p * n; }], FV: [3, (a) => { const [r = 0, n = 0, p = 0, now = 0] = a.map((x) => num(one(x))); return r ? -(now * (1 + r) ** n + (p * ((1 + r) ** n - 1)) / r) : -(now + p * n); }],
  NPER: [3, (a) => { const [r = 0, p = 0, now = 0] = a.map((x) => num(one(x))); if (!r) return -now / p; const n = Math.log(p / (p + now * r)) / Math.log(1 + r); if (!Number.isFinite(n)) throw NUM; return n; }],
};
/** The cells of the first range that stand where every rule is met. */
function kept(a: Out[]): Val[] {
  const what = flat(a[0]!), rules: [Val[], (v: Val) => boolean][] = []; if (a.length % 2 === 0) throw VALUE;
  for (let i = 1; i < a.length; i += 2) { const where = flat(a[i]!); if (where.length !== what.length) throw VALUE; rules.push([where, rule(one(a[i + 1]!))]); }
  return what.filter((_, i) => rules.every(([w, ok]) => ok(w[i]!)));
}
/** What VLOOKUP does without FALSE: halves the list again and again, which only finds the right row in a sorted one. */
function closest(what: Val, l: Val[]) { let a = 0, b = l.length - 1, best = -1; while (a <= b) { const m = (a + b) >> 1; if (compare(l[m]!, what) <= 0) { best = m; a = m + 1; } else b = m - 1; } return best; }
type One = (v: Val[]) => Val;
/** Those that look at one cell. Given a whole column, they answer with a whole column. */
const CELL: Record<string, [least: number, One]> = {
  ROUND: [2, ([n, d]) => round(num(n!), num(d!))], ROUNDUP: [2, ([n, d]) => { const x = num(n!), k = 10 ** num(d!); return (Math.sign(x) * Math.ceil(Math.abs(x) * k - 1e-9)) / k || 0; }], ROUNDDOWN: [2, ([n, d]) => { const x = num(n!), k = 10 ** num(d!); return (Math.sign(x) * Math.floor(Math.abs(x) * k + 1e-9)) / k || 0; }], INT: [1, ([n]) => Math.floor(num(n!))], ABS: [1, ([n]) => Math.abs(num(n!))], SQRT: [1, ([n]) => { const x = num(n!); return x < 0 ? NUM : Math.sqrt(x); }], POWER: [2, ([a, b]) => operate("^", a!, b!)], MOD: [2, ([a, b]) => { const y = num(b!); return y ? num(a!) - y * Math.floor(num(a!) / y) : DIV; }], CEILING: [2, ([a, b]) => Math.ceil(num(a!) / num(b!)) * num(b!)], FLOOR: [2, ([a, b]) => Math.floor(num(a!) / num(b!)) * num(b!)],
  UPPER: [1, ([s]) => str(s!).toUpperCase()], LOWER: [1, ([s]) => str(s!).toLowerCase()], PROPER: [1, ([s]) => proper(str(s!))], TRIM: [1, ([s]) => str(s!).replace(/ +/g, " ").replace(/^ | $/g, "")], CLEAN: [1, ([s]) => str(s!).replace(/[\x00-\x1f]/g, "")], LEN: [1, ([s]) => str(s!).length], LEFT: [1, ([s, n]) => str(s!).slice(0, n === undefined ? 1 : num(n))], RIGHT: [1, ([s, n]) => { const x = str(s!), k = n === undefined ? 1 : num(n); return k ? x.slice(-k) : ""; }], MID: [3, ([s, a, n]) => str(s!).slice(num(a!) - 1, num(a!) - 1 + num(n!))],
  FIND: [2, ([w, s, from]) => { const i = str(s!).indexOf(str(w!), from === undefined ? 0 : num(from) - 1); return i < 0 ? VALUE : i + 1; }], SEARCH: [2, ([w, s, from]) => { const k = from === undefined ? 0 : num(from) - 1, i = str(s!).slice(k).search(wild(str(w!), false)); return i < 0 ? VALUE : i + k + 1; }],
  SUBSTITUTE: [3, ([s, a, b, n]) => { const x = str(s!), old = str(a!), neu = str(b!); if (!old) return x; if (n === undefined) return x.replaceAll(old, neu); let k = 0; return x.replaceAll(old, (m) => (++k === num(n) ? neu : m)); }], REPLACE: [4, ([s, a, n, t]) => { const x = str(s!), i = num(a!) - 1; return x.slice(0, i) + str(t!) + x.slice(i + num(n!)); }], REPT: [2, ([s, n]) => str(s!).repeat(Math.max(0, Math.floor(num(n!))))], EXACT: [2, ([a, b]) => str(a!) === str(b!)], CHAR: [1, ([n]) => String.fromCharCode(num(n!))], VALUE: [1, ([s]) => num(s!)], TEXT: [2, ([n, f]) => (typeof n === "string" && readNumber(n) === null ? n : formatText(num(n!), str(f!)))],
  ISNUMBER: [1, ([v]) => typeof v === "number"], ISTEXT: [1, ([v]) => typeof v === "string"], ISBLANK: [1, ([v]) => v === null], ISERROR: [1, ([v]) => bad(v!)], ISNA: [1, ([v]) => bad(v!) && v.code === "#N/A"], N: [1, ([v]) => (typeof v === "string" ? 0 : num(v!))],
  DATE: [3, ([y, m, d]) => dayOf(num(y!), num(m!), num(d!))], YEAR: [1, ([n]) => dateOf(num(n!)).y], MONTH: [1, ([n]) => dateOf(num(n!)).m], DAY: [1, ([n]) => dateOf(num(n!)).d], TIME: [3, ([h, m, s]) => ((num(h!) * 3600 + num(m!) * 60 + num(s!)) / 86400) % 1], HOUR: [1, ([n]) => Math.floor((num(n!) % 1) * 24 + 1e-9)], MINUTE: [1, ([n]) => Math.round((num(n!) % 1) * 1440) % 60], WEEKDAY: [1, ([n, k]) => { const w = dateOf(num(n!)).w; return k === undefined || num(k) === 1 ? w + 1 : num(k) === 2 ? w || 7 : (w + 6) % 7; }], WEEKNUM: [1, ([n]) => { const x = num(n!), first = dayOf(dateOf(x).y, 1, 1); return Math.floor((Math.floor(x) - first + dateOf(first).w) / 7) + 1; }],
  EDATE: [2, ([n, m]) => months(num(n!), num(m!))], EOMONTH: [2, ([n, m]) => { const { y, m: k } = dateOf(num(n!)); return dayOf(y, k + num(m!) + 1, 0); }], DAYS: [2, ([a, b]) => num(a!) - num(b!)],
  DATEDIF: [3, ([a, b, u]) => { const x = num(a!), y = num(b!), unit = str(u!).toUpperCase(), p = dateOf(x), q = dateOf(y); if (y < x) return NUM; const m = (q.y - p.y) * 12 + q.m - p.m - (q.d < p.d ? 1 : 0); return unit === "Y" ? Math.floor(m / 12) : unit === "M" ? m : unit === "D" ? y - x : unit === "YM" ? m % 12 : unit === "MD" ? y - months(x, m) : NUM; }],
};
/** A name an old file may still use. */
const ALSO: Record<string, string> = { CONCATENATE: "CONCAT", STDEV: "STDEV.S", STDEVP: "STDEV.P", MODE: "MODE.SNGL", QUARTILE: "QUARTILE.INC", PERCENTILE: "PERCENTILE.INC", RANK: "RANK.EQ", FORECAST: "FORECAST.LINEAR", VAR: "VAR.S" };
export const KNOWN = [...Object.keys(FN), ...Object.keys(CELL), "IF", "IFS", "IFERROR", "IFNA", "SWITCH", "CHOOSE", "SUBTOTAL", "TODAY", "NOW", "ROW", "COLUMN"].sort();

/** A workbook that is worked out when somebody looks at it, each cell once. */
export function open(book: Book) {
  const done = new Map<string, Out>(), busy = new Set<string>(), used = new Map<string, number>();
  const last = (sheet: string) => { let n = used.get(sheet); if (n === undefined) { n = Math.max(1, ...Object.keys(book.sheets[sheet] ?? {}).map((k) => placeOf(k)[0])); used.set(sheet, n); } return n; };
  const whole = (sheet: string, at: string): Out => {
    const cells = book.sheets[sheet]; if (!cells) return REF; const raw = cells[at] ?? null; if (typeof raw !== "string" || !raw.startsWith("=") || raw.length < 2) return raw === "" ? null : raw;
    const k = `${sheet}!${at}`, had = done.get(k); if (had !== undefined) return had; if (busy.has(k)) return LOOP;
    busy.add(k); const v = work(raw, sheet, at); busy.delete(k); done.set(k, v); return v;
  };
  const cell = (sheet: string, r: number, c: number): Val => {
    const at = cellAt(r, c); if (book.sheets[sheet]?.[at] !== undefined && book.sheets[sheet]![at] !== null) return one(whole(sheet, at)); return poured(sheet)?.get(at) ?? null;
  };
  /** Cells that a formula beside them has filled. Worked out once, and not while it is being worked out. */
  const pours = new Map<string, Map<string, Val>>(), poured = (sheet: string) => {
    const had = pours.get(sheet); if (had) return had; const m = new Map<string, Val>(); pours.set(sheet, m);
    for (const [at, raw] of Object.entries(book.sheets[sheet] ?? {})) if (typeof raw === "string" && /^=.*(FILTER|SORT|UNIQUE|SEQUENCE|LOOKUP|TRANSPOSE|TAKE|#|:|\])/i.test(raw)) {
      const v = whole(sheet, at); if (!isGrid(v) || (v.length === 1 && v[0]!.length === 1)) continue; const [r, c] = placeOf(at), spots = v.flatMap((row, i) => row.map((x, j) => [cellAt(r + i, c + j), x] as const)).slice(1);
      if (spots.some(([k]) => (book.sheets[sheet]![k] ?? null) !== null || m.has(k))) { done.set(`${sheet}!${at}`, SPILL); continue; } for (const [k, x] of spots) m.set(k, x ?? 0);
    }
    return m;
  };
  const range = (sheet: string, r1: number, c1: number, r2: number, c2: number): Grid => { const g: Grid = []; for (let r = Math.min(r1, r2); r <= Math.max(r1, r2); r++) { const row: Val[] = []; for (let c = Math.min(c1, c2); c <= Math.max(c1, c2); c++) row.push(cell(sheet, r, c)); g.push(row); } return g; };
  function work(formula: string, sheet: string, at: string): Out { try { return run(parse(formula), sheet, at); } catch (e) { if (e instanceof Err) return e; if (e instanceof RangeError) return VALUE; throw e; } }
  function run(n: Node, sheet: string, at: string): Out {
    const go = (x: Node | null): Out => (x ? run(x, sheet, at) : null), safe = (x: Node | null): Out => { try { return go(x); } catch (e) { if (e instanceof Err) return e; throw e; } };
    if (n.k === "lit") return n.v; if (n.k === "op") { const { op } = n; return each(safe(n.l), safe(n.r), (a, b) => operate(op, a, b)); }
    if (n.k === "neg") return each(go(n.x), null, (a) => (bad(a) ? a : -num(a) || 0)); if (n.k === "pct") return each(go(n.x), null, (a) => (bad(a) ? a : num(a) / 100));
    if (n.k === "ref") {
      const s = n.sheet ?? sheet; if (!book.sheets[s]) throw REF;
      if (n.whole) return range(s, 1, column(n.a), last(s), column(n.b ?? n.a)); const [r, c] = placeOf(n.a); if (n.spill) { const v = whole(s, n.a); return v; } if (!n.b) return cell(s, r, c); const [r2, c2] = placeOf(n.b); return range(s, r, c, r2, c2);
    }
    if (n.k === "table") {
      const name = n.name ?? Object.keys(book.tables ?? {}).find((k) => { const t = book.tables![k]!, [r, c] = placeOf(at); return t.sheet === sheet && r > t.top && r <= t.top + t.rows && c >= t.left && c < t.left + t.heads.length; }), t = Object.entries(book.tables ?? {}).find(([k]) => k.toLowerCase() === name?.toLowerCase())?.[1]; if (!t) throw NAME;
      const col = (h: string) => { const i = t.heads.findIndex((x) => x.toLowerCase() === h.trim().toLowerCase()); if (i < 0) throw REF; return t.left + i; }, a = n.from ? col(n.from) : t.left, b = n.to ? col(n.to) : n.from ? a : t.left + t.heads.length - 1;
      if (n.heads) return range(t.sheet, t.top, t.left, t.top, t.left + t.heads.length - 1); if (n.row) { const [r] = placeOf(at); if (r <= t.top || r > t.top + t.rows) throw VALUE; return a === b ? cell(t.sheet, r, a) : range(t.sheet, r, a, r, b); } return range(t.sheet, t.top + 1, a, t.top + t.rows, b);
    }
    const name = ALSO[n.name] ?? n.name, A = n.args, need = (k: number) => { if (A.length < k) throw VALUE; };
    switch (name) {
      case "IF": { need(2); const q = go(A[0]!); if (isGrid(q)) { const y = safe(A[1]!), z = A[2] === undefined ? false : safe(A[2]); return q.map((r, i) => r.map((v, j) => { const g = grid(yes(v) ? y : z); return (g.length === 1 ? g[0]! : g[i]!)[g[0]!.length === 1 ? 0 : j]!; })); } return yes(q) ? go(A[1]!) ?? 0 : A[2] === undefined ? false : go(A[2]) ?? 0; }
      case "IFS": { for (let i = 0; i + 1 < A.length; i += 2) if (yes(one(go(A[i]!)))) return go(A[i + 1]!); throw NA; }
      case "SWITCH": { need(3); const x = one(go(A[0]!)); let i = 1; for (; i + 1 < A.length; i += 2) if (compare(x, one(go(A[i]!))) === 0) return go(A[i + 1]!); if (i < A.length) return go(A[i]!); throw NA; }
      case "CHOOSE": { need(2); const i = Math.floor(num(one(go(A[0]!)))); if (i < 1 || i >= A.length) throw VALUE; return go(A[i]!); }
      case "IFERROR": case "IFNA": { need(2); return each(safe(A[0]!), null, (v) => (bad(v) && (name === "IFERROR" || v.code === "#N/A") ? one(safe(A[1]!)) : v)); }
      case "SUBTOTAL": { need(2); const k = num(one(go(A[0]!))) % 100, f = ["", "AVERAGE", "COUNT", "COUNTA", "MAX", "MIN", "PRODUCT", "STDEV.S", "STDEV.P", "SUM"][k]; if (!f) throw VALUE; return FN[f]![1](A.slice(1).map(go)); }
      case "TODAY": return book.today ?? Math.floor((Date.now() - new Date().getTimezoneOffset() * 60_000 - ZERO) / DAY);
      case "NOW": return book.today ?? (Date.now() - new Date().getTimezoneOffset() * 60_000 - ZERO) / DAY;
      case "ROW": case "COLUMN": { const x = A[0], here = x?.k === "ref" ? placeOf(x.a) : placeOf(at); return here[name === "ROW" ? 0 : 1]; }
    }
    const wide = FN[name]; if (wide) { need(wide[0]); return wide[1](A.map((x, i) => (["COUNT", "COUNTA"].includes(name) ? safe(x) : name === "XLOOKUP" && i === 3 ? safe(x) : go(x)))); }
    const small = CELL[name]; if (!small) throw NAME; need(small[0]); const got = A.map(name.startsWith("IS") ? safe : go);
    if (!got.some(isGrid)) return small[1](got as Val[]);
    const big = got.map(grid), R = Math.max(...big.map((g) => g.length)), C = Math.max(...big.map((g) => g[0]!.length));
    return Array.from({ length: R }, (_, r) => Array.from({ length: C }, (_, c) => { try { return small[1](big.map((g) => { const row = g.length === 1 ? g[0]! : g[r], v = row && (row.length === 1 ? row[0] : row[c]); return v === undefined ? NA : v; })); } catch (e) { if (e instanceof Err) return e; throw e; } }));
  }
  return {
    /** What a cell shows, before any format. */
    cell: (sheet: string, at: string): Val => { poured(sheet); const [r, c] = placeOf(at), v = cell(sheet, r, c); return v; },
    /** What a formula would give if it stood there. A grid when it fills several cells. */
    ask: (formula: string, sheet: string, at = "ZZ999"): Out => { const v = work(formula, sheet, at); return isGrid(v) && v.length === 1 && v[0]!.length === 1 ? v[0]![0]! : v; },
    /** The cells beside a formula that its answer has filled. */
    poured: (sheet: string): ReadonlyMap<string, Val> => poured(sheet),
  };
}
/** What a person typed, as Excel takes it: a number, a date, TRUE, a formula or words. */
export function typed(s: string): Raw { const t = s.trim(); if (!t) return null; if (t.startsWith("=")) return t; if (t.startsWith("'")) return t.slice(1); if (/^true$/i.test(t)) return true; if (/^false$/i.test(t)) return false; return readNumber(t) ?? s; }
/** Copies a formula to another cell: addresses move along, and what has a $ stays. */
export function moved(formula: string, rows: number, cols: number): string {
  return formula.replace(/"[^"]*"|\[[^\]]*\]|(?<![\w.$])(\$?)([A-Z]{1,3})(\$?)(\d+)(?![\w(.])/gi, (m, a?: string, c?: string, b?: string, r?: string) => { if (c === undefined) return m; const C = a ? column(c) : column(c) + cols, R = b ? Number(r) : Number(r) + rows; return C < 1 || R < 1 ? "#REF!" : `${a}${letters(C)}${b}${R}`; });
}
export { lay };
