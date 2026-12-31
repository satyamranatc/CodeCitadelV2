/**
 * Runs every React question in a real Chrome, through the same code students use and under the live site's security rules:
 * `npm run practice:react`, or with ids to run only those. The model answer has to pass every check and leave no warning. The starting code and an
 * empty editor must not pass. The picture of every finished app has to be up to date too.
 *
 * `npm run practice:react -- --write` makes public/react-practice.js from the installed React, and the pictures in react-goals.json from the model
 * answers. Do that after a new React version, a new question or a changed answer.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { version } from "react";
import { buildSync } from "esbuild";
import { inChrome } from "./practice-chrome";

const LIB = "public/react-practice.js", GOALS = "src/lib/data-lab/react-goals.json", args = process.argv.slice(2), write = args.includes("--write"), only = args.filter((a) => !a.startsWith("--"));
/** The React that explains mistakes, and its messages go to a console of their own, so the room can put them into plain words. */
const lib = () => `/* React ${version}, MIT licence, Meta Platforms, Inc. and affiliates. For the React practice, made by scripts/practice-react.ts. */\nwindow.cc$K={log(){},info(){},warn(){},error(){}};\n${buildSync({ stdin: { contents: `import * as react from "react";import {createRoot} from "react-dom/client";import {createPortal,flushSync} from "react-dom";window.cc$R={react,createRoot,dom:{createPortal,flushSync}};`, resolveDir: process.cwd() }, bundle: true, format: "iife", minify: true, legalComments: "none", target: "es2022", define: { "process.env.NODE_ENV": '"development"', console: "cc$K" }, write: false }).outputFiles[0]!.text}`;
if (write) writeFileSync(LIB, lib());

await inChrome(`export { judgeReact, reactPage, reactHas } from "@/lib/data-lab/react-run"; export { newMark, JS_SANDBOX } from "@/lib/data-lab/js-run"; export { readJsx } from "@/lib/data-lab/jsx"; export { REACT_TASKS } from "@/lib/data-lab/react-tasks"; export { REACT_ANSWERS } from "./tests/react-answers";`, async (run) => {
  const r = (await run(`(async () => { const { judgeReact, reactPage, newMark, readJsx, JS_SANDBOX, REACT_TASKS, REACT_ANSWERS } = kit, only = ${JSON.stringify(only)}, left = REACT_TASKS.filter((t) => !only.length || only.includes(t.id)), out = [], goals = {}, lib = await (await fetch("/react-practice.js")).text();
    const say = (r) => r.checks.filter((c) => !c.ok).map((c) => c.label + ": " + (c.note ?? "")).join(" | ");
    const snap = (t, code) => new Promise((ok) => { const read = readJsx(code), mark = newMark(); if (read.mistake) return ok(null);
      const f = document.createElement("iframe"); f.setAttribute("sandbox", JS_SANDBOX); f.style.cssText = "position:fixed;left:0;top:0;width:480px;height:640px;border:0;opacity:0;z-index:-1";
      const end = (v) => { removeEventListener("message", hear); clearTimeout(limit); f.remove(); ok(v); }, limit = setTimeout(() => end(null), 15000), hear = (e) => { if (e.source === f.contentWindow && e.data?.mark === mark && typeof e.data.snap === "string") end(e.data.snap); };
      addEventListener("message", hear); f.srcdoc = reactPage(t, read, lib, { mark, judge: true, tests: [{ test: "(await (async () => {" + t.goal + "})(), t.snap())" }] }); document.body.append(f); });
    await Promise.all([1, 2, 3, 4].map(async () => { for (let t; (t = left.shift()); ) {
      const answer = REACT_ANSWERS[t.id] ?? "", right = await judgeReact(t, answer, lib); if (!right.checks.every((c) => c.ok)) out.push(t.id + " MODEL ANSWER FAILS  " + say(right)); else if (right.lines.length) out.push(t.id + " prints something: " + right.lines.join(" / "));
      for (const [name, code] of [["starting code", t.starter], ["empty answer", ""]]) { const r = await judgeReact(t, code, lib); if (r.checks.every((c) => c.ok)) out.push(t.id + " passes with the " + name); }
      const picture = await snap(t, answer); if (picture) goals[t.id] = picture; else out.push(t.id + " has no picture of its goal");
    } })); return { out, goals, n: only.length || REACT_TASKS.length, order: REACT_TASKS.map((t) => t.id) }; })()`)) as { out: string[]; goals: Record<string, string>; n: number; order: string[] };
  const old = existsSync(GOALS) ? (JSON.parse(readFileSync(GOALS, "utf8")) as Record<string, string>) : {}, all = { ...old, ...r.goals };
  if (write) writeFileSync(GOALS, `${JSON.stringify(Object.fromEntries(r.order.flatMap((id) => (all[id] ? [[id, all[id]]] : []))), null, 1)}\n`);
  else for (const [id, html] of Object.entries(r.goals)) if (old[id] !== html) r.out.push(`${id} has an old picture. Run it with --write.`);
  console.log(r.out.join("\n") || `All ${r.n} model answers pass without a warning, no question passes without one, and every picture is up to date.`);
  return r.out.length ? 1 : 0;
}, { "/react-practice.js": readFileSync(LIB, "utf8") });
