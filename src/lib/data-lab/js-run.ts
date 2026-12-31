import { PAGE_CSS } from "../live-page";
import type { CheckItem, JsCheck, JsTask } from ".";
import { ROOM } from "./js-room";

const blank = (s: string) => s.replace(/[^\n]/g, " ");
/** Whether a slash after this begins a pattern, and isn't a division. */
const patternAfter = (before: string) => !before || /[(,=:[!&|?{};+\-*%<>~^]$/.test(before) || /(^|[^\w$.])(return|typeof|case|in|of|delete|void|throw|new|else|do|instanceof|yield|await)$/.test(before);
/**
 * The same code with the insides of strings, comments and patterns turned into spaces. Every letter keeps its place and every line its number,
 * so what is found here can be found in the code too. Whatever stands inside `${}` is code, and stays.
 */
export function mask(js: string): string {
  let out = "", i = 0, depth = 0; const holes: number[] = [];
  const template = () => {
    while (i < js.length) {
      if (js[i] === "\\") { out += blank(js.slice(i, i + 2)); i += 2; }
      else if (js[i] === "`") { out += "`"; i++; return; }
      else if (js[i] === "$" && js[i + 1] === "{") { out += "${"; i += 2; holes.push(depth++); return; }
      else out += blank(js[i++]!);
    }
  };
  while (i < js.length) {
    const c = js[i]!, two = c + (js[i + 1] ?? "");
    if (two === "//" || two === "/*") { const at = js.indexOf(two === "//" ? "\n" : "*/", i + 2), to = at < 0 ? js.length : two === "//" ? at : at + 2; out += blank(js.slice(i, to)); i = to; continue; }
    if (c === '"' || c === "'") {
      let j = i + 1; while (j < js.length && js[j] !== c && js[j] !== "\n") j += js[j] === "\\" ? 2 : 1;
      const shut = js[j] === c; out += c + blank(js.slice(i + 1, j)) + (shut ? c : ""); i = Math.min(js.length, shut ? j + 1 : j); continue;
    }
    if (c === "/" && patternAfter(out.trimEnd())) {
      let j = i + 1, box = false; while (j < js.length && js[j] !== "\n" && (box || js[j] !== "/")) { if (js[j] === "[") box = true; else if (js[j] === "]") box = false; j += js[j] === "\\" ? 2 : 1; }
      if (js[j] === "/") { out += `/${blank(js.slice(i + 1, j))}/`; i = j + 1; continue; }
    }
    out += c; i++;
    if (c === "`") template(); else if (c === "{") depth++; else if (c === "}" && --depth === holes.at(-1)) { holes.pop(); template(); }
  }
  return out;
}

/** Puts a question into every loop: may I go on? Nothing is added to a line of its own, so a mistake is still reported on the line it is on. */
export function guardLoops(js: string): string {
  const m = mask(js), put: [at: number, text: string][] = [];
  for (const hit of m.matchAll(/(^|[^\w$.])(while|for)(\s+await)?\s*\(/g)) {
    const open = hit.index + hit[0].length, stops: number[] = []; let depth = 1, of = -1, i = open;
    for (; i < m.length && depth; i++) {
      const c = m[i]!;
      if ("([{".includes(c)) depth++; else if (")]}".includes(c)) depth--;
      else if (depth === 1 && c === ";") stops.push(i);
      else if (depth === 1 && of < 0 && i > open && /^of(?![\w$])/.test(m.slice(i, i + 3)) && /[\s\]}]/.test(m[i - 1]!)) of = i + 2;
    }
    if (depth) continue;
    if (hit[2] === "while") put.push([open, "cc$.g(),"]);
    else if (stops.length === 2) put.push([stops[0]! + 1, m.slice(stops[0]! + 1, stops[1]).trim() ? "cc$.g()," : "cc$.g(),true"]);
    else if (of > 0 && !hit[3]) put.push([of, " cc$.o("], [i - 1, ")"]);
  }
  return put.sort((a, b) => b[0] - a[0]).reduce((s, [at, text]) => s.slice(0, at) + text + s.slice(at), js);
}
/** Says "I have begun" before anything else. Code that never says it couldn't be read at all. */
const announced = (js: string) => { const strict = /^\s*(["'])use strict\1;?/.exec(js)?.[0] ?? ""; return `${strict}${strict ? ";" : ""}cc$.b();${js.slice(strict.length)}`; };

/** Changes what a name at the top of the code holds. Null when that line isn't there any more. */
export function withGiven(js: string, given: Record<string, string>): string | null {
  let out: string | null = js;
  for (const [name, value] of Object.entries(given)) {
    if (out === null) return null;
    const hit: RegExpExecArray | null = new RegExp(`(^|\\n)([ \\t]*(?:const|let|var)[ \\t]+${name}[ \\t]*=)`).exec(mask(out)); if (!hit) return null;
    const from: number = hit.index + hit[0].length, m: string = mask(out); let i = from, depth = 0;
    for (; i < m.length && (depth || (m[i] !== ";" && m[i] !== "\n")); i++) if ("([{".includes(m[i]!)) depth++; else if (")]}".includes(m[i]!)) depth--;
    out = `${out.slice(0, from)} ${value}${out.slice(i)}`;
  }
  return out;
}

export const RULES = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; form-action 'none'";
export interface PageOptions { mark: string; judge?: boolean; tests?: { test: string; want?: unknown }[]; store?: Record<string, string> }
/** What a script gets as its start, safe to stand inside a page. */
export const asText = (set: unknown) => JSON.stringify(set).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
/** A whole page for the frame: the question's HTML and CSS, then the room's own script with the student's code inside it as text. */
export function jsPage(task: Pick<JsTask, "html" | "css" | "api">, code: string, { mark, judge = false, tests = [], store = {} }: PageOptions): string {
  const set = asText({ mark, judge, tests, store, api: task.api ?? {}, code: announced(guardLoops(code)), spare: announced(code) });
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="${RULES}"><style>${PAGE_CSS}</style><style>${task.css ?? ""}</style></head><body>${task.html ?? ""}<script>${ROOM.replace(/<\/script/gi, "<\\/script")}(${set})</script></body></html>`;
}
export const JS_SANDBOX = "allow-scripts allow-forms";

export interface JsLine { kind: "log" | "warn" | "error" | "note"; text: string }
export interface JsError { text: string; line: number }
export interface Done { checks: { ok: boolean; hint: string }[]; error: JsError | null; lines: string[] }
/** Everything the room can say. Only messages with the mark of this run count. */
export interface JsMessage { mark: string; line?: JsLine; clear?: true; error?: JsError; store?: Record<string, string>; /** A React app is on the page. */ shown?: true; done?: Done }
export const newMark = () => `J${[...crypto.getRandomValues(new Uint32Array(4))].map((n) => n.toString(36)).join("")}`;

/** Opens a page nobody sees, waits for its answer and closes it again. Null when it never answers. It lies behind everything and not beside the screen, because browsers slow down the timers of a frame that is outside. */
export function play(page: string, mark: string): Promise<Done | null> {
  return new Promise((ready) => {
    const f = document.createElement("iframe");
    f.setAttribute("sandbox", JS_SANDBOX); f.setAttribute("aria-hidden", "true"); f.tabIndex = -1; f.title = "Checker";
    f.style.cssText = "position:fixed;left:0;top:0;width:min(900px,100vw);height:min(700px,100vh);border:0;opacity:0;pointer-events:none;z-index:-1";
    const end = (r: Done | null) => { clearTimeout(limit); window.removeEventListener("message", hear); f.remove(); ready(r); }, limit = setTimeout(() => end(null), 20_000);
    const hear = (e: MessageEvent<JsMessage>) => { if (e.source === f.contentWindow && e.data?.mark === mark && e.data.done) end(e.data.done); };
    window.addEventListener("message", hear); f.srcdoc = page; document.body.append(f);
  });
}

/** Whether the code itself has what the question asks for. The server asks this again. */
export const hasPattern = (code: string, uses: string) => new RegExp(uses).test(mask(code));
export interface JsRun { checks: CheckItem[]; error: JsError | null; lines: string[] }
export const lineOf = (e: JsError) => `${e.text}${e.line ? ` (line ${e.line})` : ""}`;
/**
 * Runs an answer and asks every check. Checks that need other values, or a browser that remembers something, get a page of their own.
 * `open` can be replaced by a test that has no browser.
 */
export async function judgeJs(task: JsTask, code: string, open = play): Promise<JsRun> {
  const groups = new Map<string, { given?: Record<string, string>; store?: Record<string, string>; at: number[] }>([["{}", { at: [] }]]);
  task.checks.forEach((c, i) => { if (!c.test) return; const key = JSON.stringify({ given: c.given, store: c.store }), g = groups.get(key) ?? { ...(c.given && { given: c.given }), ...(c.store && { store: c.store }), at: [] }; g.at.push(i); groups.set(key, g); });
  const said: { ok: boolean; note: string }[] = task.checks.map((c) => (c.uses && !c.test ? { ok: hasPattern(code, c.uses), note: c.note } : { ok: false, note: c.note })); let first: Done | null = null, slow = false;
  for (const g of groups.values()) {
    const changed = g.given ? withGiven(code, g.given) : code;
    if (changed === null) { for (const i of g.at) said[i] = { ok: false, note: `Keep the line that starts with ${Object.keys(g.given!)[0]} as it was. The check puts other values in it.` }; continue; }
    // Code that can't run at all, or never ends, gives the same answer with any value.
    if (first?.error && !first.lines.length && g.given) { for (const i of g.at) said[i] = { ok: false, note: "Your code has to run first." }; continue; }
    const mark = newMark(), r = slow ? null : await open(jsPage(task, changed, { mark, judge: true, store: g.store ?? {}, tests: g.at.map((i) => { const c = task.checks[i] as JsCheck & { test: string }; return { test: c.test, ...("want" in c && { want: c.want }) }; }) }), mark);
    if (!r) slow = true;
    if (!g.given && !g.store) first = r;
    g.at.forEach((i, n) => { const x = r?.checks[n], c = task.checks[i]!; said[i] = { ok: Boolean(x?.ok) && (!c.uses || hasPattern(code, c.uses)), note: [c.note, x?.hint].filter(Boolean).join(" ") }; });
  }
  const error = slow ? { text: "Your code took too long, so it was stopped.", line: 0 } : (first?.error ?? null);
  return { error, lines: first?.lines ?? [], checks: [{ label: "Runs without an error", ok: !error, ...(error && { note: lineOf(error) }) }, ...task.checks.map((c, i) => ({ label: c.label, ok: said[i]!.ok, ...(!said[i]!.ok && said[i]!.note && { note: said[i]!.note }) }))] };
}
