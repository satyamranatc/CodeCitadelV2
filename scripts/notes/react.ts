import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { buildSync } from "esbuild";
import ts from "typescript";
import { appPage } from "../../src/lib/live-page";

const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
/** React and what draws it on a page, in one file. The site gets the small one. The check uses the one that also warns about mistakes. */
const bundle = (env: "production" | "development") => buildSync({ stdin: { contents: `import * as r from "react";import * as j from "react/jsx-runtime";import {createRoot} from "react-dom/client";import * as d from "react-dom";window.liveModules={react:r,"react/jsx-runtime":j,"react-dom":d,"react-dom/client":{createRoot}};`, resolveDir: process.cwd() }, bundle: true, format: "iife", minify: env === "production", legalComments: "none", define: { "process.env.NODE_ENV": `"${env}"` }, write: false }).outputFiles[0]!.text;
export const writeReact = () => writeFileSync("public/react-live.js", `/* React, MIT licence, Meta Platforms, Inc. and affiliates. For the examples in the React notes. */\n${bundle("production")}`);

/** JSX as the browser needs it. */
export function compileApp(code: string): string {
  const r = ts.transpileModule(code, { reportDiagnostics: true, fileName: "App.tsx", compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, removeComments: true } });
  if (r.diagnostics?.length) throw new Error(ts.flattenDiagnosticMessageText(r.diagnostics[0]!.messageText, " "));
  return r.outputText.trim();
}

interface Result { tall: [number, number]; wrong: string[] }
export interface App { js: string; css?: string; steps: string[]; bad: boolean }
/** Runs every example in a real Chrome with the React that complains, presses what its steps say, and gives its height on a phone and on a laptop. */
export async function tryApps(list: App[]): Promise<Result[]> {
  if (!list.length) return [];
  // An example that passed before and hasn't changed doesn't have to run again. A new React or a new page around it starts from the beginning.
  const dev = bundle("development"), KEEP = "node_modules/.cache/notes-react.json", hash = (...s: string[]) => createHash("sha256").update(s.join("\0")).digest("base64url").slice(0, 20), base = hash(dev, appPage("", "", ""), readFileSync("scripts/notes/react.ts", "utf8")), keys = list.map((l) => hash(base, l.js, l.css ?? "", l.steps.join("\n")));
  const old: Record<string, Result> = existsSync(KEEP) ? JSON.parse(readFileSync(KEEP, "utf8")) : {}, todo = list.map((_, i) => i).filter((i) => !old[keys[i]!]), size = Math.max(1, Math.ceil(todo.length / 4));
  const parts = Array.from({ length: Math.ceil(todo.length / size) }, (_, i) => todo.slice(i * size, (i + 1) * size));
  const ran = (await Promise.all(parts.map((p) => part(p.map((i) => list[i]!), dev)))).flat(), now: Record<number, Result> = Object.fromEntries(todo.map((i, n) => [i, ran[n]!]));
  const all = list.map((_, i) => now[i] ?? old[keys[i]!]!);
  mkdirSync("node_modules/.cache", { recursive: true }); writeFileSync(KEEP, JSON.stringify(Object.fromEntries(all.flatMap((r, i) => (r.wrong.length && !list[i]!.bad ? [] : [[keys[i], r]])))));
  return all;
}
async function part(list: App[], dev: string): Promise<Result[]> {
  const dir = mkdtempSync(join(tmpdir(), "react-live-")), data = list.map((l) => ({ steps: l.steps, page: appPage(l.js, l.css, "/*REACT*/") }));
  const script = `const L=${JSON.stringify(data).replace(/</g, "\\u003c")},R=${JSON.stringify(dev).replace(/</g, "\\u003c")};
const wait=(n)=>new Promise(r=>setTimeout(r,n));
const one=async(l,w,steps)=>{const f=document.createElement("iframe");f.sandbox="allow-scripts allow-same-origin allow-forms";f.style.cssText="border:0;display:block;height:600px;width:"+w+"px";const wrong=[];const seen=(e)=>{if(e.source===f.contentWindow&&e.data&&e.data.said)wrong.push(e.data.said)};addEventListener("message",seen);const done=new Promise(r=>f.onload=r);
 f.srcdoc=l.page.replace("/*REACT*/",()=>'const said=(m)=>parent.postMessage({said:m},"*");console.error=(...a)=>said(a.map(String).join(" ").slice(0,300));addEventListener("error",(e)=>said(String(e.message)));'+R.replace(/<\\/script/g,"<\\\\/script"));document.body.append(f);await done;await wait(60);const d=f.contentDocument,W=f.contentWindow,root=d.getElementById("root");
 const tall=Math.ceil(d.body.getBoundingClientRect().height)+32,side=d.documentElement.scrollWidth-w;if(!root.childNodes.length)wrong.push("shows nothing");
 const text=()=>root.textContent+" "+[...d.querySelectorAll("input,textarea,select")].map(i=>i.value).join(" ");
 for(const s of steps){const [,verb,rest]=/^(\\w+) ?(.*)/.exec(s);
  if(verb==="click"){const [name,n]=rest.split(" #");const all=[...d.querySelectorAll("button,a,summary,label,[role=button],[role=tab],input[type=checkbox],input[type=radio]")].filter(b=>(b.textContent.trim()||b.getAttribute("aria-label")||"")===name||b.getAttribute("aria-label")===name);const b=all[(n||1)-1];if(!b){wrong.push("no button called "+rest+" in: "+text().slice(0,120));break}b.click();await wait(40)}
  else if(verb==="type"){const [name,v]=rest.split("=");const i=[...d.querySelectorAll("input,textarea,select")].find(i=>i.getAttribute("aria-label")===name||i.placeholder===name||i.name===name||(i.labels&&[...i.labels].some(x=>x.textContent.trim().startsWith(name))));if(!i){wrong.push("no field called "+name);break}i.focus();Object.getOwnPropertyDescriptor(W[i.constructor.name].prototype,"value").set.call(i,v);i.dispatchEvent(new W.Event(i.tagName==="SELECT"?"change":"input",{bubbles:true}));await wait(40)}
  else if(verb==="wait")await wait(Number(rest));
  else if(verb==="see"){let t=0;while(!text().includes(rest)&&t++<80)await wait(50);if(!text().includes(rest))wrong.push('after its steps it should show "'+rest+'" but shows: '+text().slice(0,200))}
  else if(verb==="not"){if(text().includes(rest))wrong.push('should not show "'+rest+'"')}
  else wrong.push("what is the step "+s)}
 removeEventListener("message",seen);f.remove();return{tall:Math.max(60,tall),side,wrong}};
(async()=>{const out=[];for(const l of L){const a=await one(l,313,l.steps),b=await one(l,830,[]);out.push({tall:[a.tall,b.tall],wrong:[...new Set([...a.wrong,...b.wrong])].concat(a.side>1||b.side>1?["wider than its frame by "+[a.side,b.side]]:[])})}const p=document.createElement("pre");p.id="out";p.textContent=JSON.stringify(out);document.body.append(p)})();`;
  try {
    writeFileSync(join(dir, "all.html"), `<!DOCTYPE html><meta charset="utf-8"><body><script>${script}</script>`);
    const { stdout } = await promisify(execFile)(CHROME, ["--headless=new", "--disable-gpu", "--no-first-run", `--user-data-dir=${join(dir, "me")}`, "--virtual-time-budget=400000", "--dump-dom", `file://${join(dir, "all.html")}`], { encoding: "utf8", maxBuffer: 1 << 28, timeout: 100_000 });
    const text = /<pre id="out">([\s\S]*?)<\/pre>/.exec(stdout)?.[1]; if (!text) throw new Error("One of these React examples never comes to an end");
    return JSON.parse(text.replaceAll("&lt;", "<").replaceAll("&gt;", ">").replaceAll("&amp;", "&"));
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
