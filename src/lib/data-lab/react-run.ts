import type { JsCheck, ReactTask } from ".";
import { ROOM } from "./js-room";
import { asText, guardLoops, hasPattern, lineOf, newMark, play, RULES, withGiven, type Done, type JsRun, type PageOptions } from "./js-run";
import { jsxPart, readJsx } from "./jsx";
import { REACT } from "./react-room";

/** What every page of the React practice looks like before its own styles: calm, with buttons and fields that already feel finished. `.cc-page` is the same page drawn as a small picture. */
export const REACT_CSS = `*,::before,::after{box-sizing:border-box}
:where(html,.cc-page){font:16px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#111827;-webkit-text-size-adjust:100%;-webkit-font-smoothing:antialiased}
:where(body,.cc-page){margin:0;background:#f5f6f8}
:where(#root){display:flex;flex-direction:column;align-items:center;gap:16px;padding:28px 18px}
:where(h1,h2,h3,h4,p,ul,ol,dl,dd,figure,fieldset){margin:0;padding:0;border:0}
:where(h1,h2,h3){line-height:1.2;letter-spacing:-.015em;text-wrap:balance}
:where(h1){font-size:26px}:where(h2){font-size:20px}:where(h3){font-size:17px}
:where(ul,ol){list-style:none}
:where(button,input,select,textarea){font:inherit;color:inherit}
:where(button){min-height:42px;padding:0 16px;border:1px solid #d5d9e0;border-radius:11px;background:#fff;font-weight:600;cursor:pointer;transition:background .15s,border-color .15s,transform .1s}
:where(button:hover){background:#f3f4f7}:where(button:active){transform:scale(.97)}:where(button:disabled){opacity:.45;cursor:not-allowed;transform:none}
:where(input,select,textarea):where(:not([type=checkbox],[type=radio],[type=range])){width:100%;min-height:44px;padding:9px 13px;border:1px solid #d5d9e0;border-radius:11px;background:#fff}
:where(input::placeholder,textarea::placeholder){color:#737b8a}
:where(:focus-visible){outline:2px solid #4f46e5;outline-offset:2px}
@media (prefers-reduced-motion:reduce){*,::before,::after{animation-duration:.01ms!important;transition-duration:.01ms!important}}`;

const noEnd = (s: string, tag: string) => s.replace(new RegExp(`</${tag}`, "gi"), `<\\/${tag}`);
/** The student's file as one script. Its names stay inside a function, so a component called Map or Text can't break anything around it. */
const wrapped = (js: string, app: string, tests: string[]) => `cc$.b();(()=>{"use strict";${js}\n;cc$.a(${app},[${tests.join(",")}])})()\n//# sourceURL=App.jsx`;
/** A whole page for the frame. `react` is the text of public/react-practice.js, because the frame may load nothing itself. */
export function reactPage(task: Pick<ReactTask, "css" | "api">, { js, app }: { js: string; app: string }, react: string, { mark, judge = false, tests = [], store = {} }: PageOptions): string {
  const asked = tests.map((x) => `async(t)=>(${jsxPart(x.test)}\n)`), set = asText({ mark, judge, react: true, store, api: task.api ?? {}, tests: tests.map((x) => ("want" in x ? { want: x.want } : {})), code: wrapped(guardLoops(js), app, asked), spare: wrapped(js, app, asked) });
  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><meta http-equiv="Content-Security-Policy" content="${RULES}"><style>${REACT_CSS}</style><style>${noEnd(task.css, "style")}</style></head><body><div id="root"></div><script>${noEnd(react, "script")}</script><script>${noEnd(ROOM.replace("/*REACT*/", () => REACT), "script")}(${set})</script></body></html>`;
}

/** React as text, asked for once. */
let react: Promise<string> | undefined;
export const loadReact = () => (react ??= fetch("/react-practice.js").then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.text(); }).catch((e) => { react = undefined; throw e; }));

/** Whether the code itself has what the question asks for. JSX is translated first: an apostrophe in a sentence isn't the start of a text. The server asks this again. */
export function reactHas(code: string, uses: string): boolean { const r = readJsx(code); return "js" in r && hasPattern(r.js, uses); }

/** Runs an answer and asks every check. Checks with other values, or with a browser that remembers something, get a page of their own. */
export async function judgeReact(task: ReactTask, code: string, lib: string, open = play): Promise<JsRun> {
  const read = readJsx(code), first = "mistake" in read ? read.mistake : null, all = (note: string) => task.checks.map((c) => ({ label: c.label, ok: false, note }));
  if (first) return { error: first, lines: [], checks: [{ label: "Runs without an error", ok: false, note: lineOf(first) }, ...all("Your code has to run first.")] };
  const js = "js" in read ? read.js : "", groups = new Map<string, number[]>([["{}", []]]);
  task.checks.forEach((c, i) => { if (!c.test) return; const key = JSON.stringify({ given: c.given, store: c.store }); groups.set(key, [...(groups.get(key) ?? []), i]); });
  const said = task.checks.map((c) => (c.uses && !c.test ? { ok: hasPattern(js, c.uses), note: c.note } : { ok: false, note: c.note })); let main: Done | null = null, slow = false;
  for (const [key, at] of groups) {
    const { given, store } = JSON.parse(key) as Pick<JsCheck, "given" | "store">, changed = given ? withGiven(code, given) : code, again = changed === null ? null : readJsx(changed);
    if (!again || "mistake" in again) { for (const i of at) said[i] = { ok: false, note: `Keep the line that starts with ${Object.keys(given ?? {})[0]} as it was. The check puts other values in it.` }; continue; }
    const mark = newMark(), r = slow ? null : await open(reactPage(task, again, lib, { mark, judge: true, store: store ?? {}, tests: at.map((i) => { const c = task.checks[i] as JsCheck & { test: string }; return { test: c.test, ...("want" in c && { want: c.want }) }; }) }), mark);
    if (!r) slow = true;
    if (key === "{}") main = r;
    at.forEach((i, n) => { const x = r?.checks[n], c = task.checks[i]!; said[i] = { ok: Boolean(x?.ok) && (!c.uses || hasPattern(js, c.uses)), note: [c.note, x?.hint].filter(Boolean).join(" ") }; });
  }
  const error = slow ? { text: "Your code took too long, so it was stopped.", line: 0 } : (main?.error ?? null);
  return { error, lines: main?.lines ?? [], checks: [{ label: "Runs without an error", ok: !error, ...(error && { note: lineOf(error) }) }, ...task.checks.map((c, i) => ({ label: c.label, ok: said[i]!.ok, ...(!said[i]!.ok && said[i]!.note && { note: said[i]!.note }) }))] };
}
