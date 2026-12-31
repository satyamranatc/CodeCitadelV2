/**
 * Makes the short silent films of the Excel notes: `npx tsx scripts/notes/film/make.ts` makes those that changed, with names it makes only these, and `--look` gives one picture per step instead.
 * What happens in a film stands in scripts/notes/excel/films.json: scenes with one of our screenshots, where a mouse walks over it, or scenes with a moving sheet, the same as in the notes.
 * An invisible Chrome draws each moment, ffmpeg makes a film of them. Nobody speaks: the words are in the picture, and the page shows them once more as a list.
 */
import { execFileSync, spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { compile } from "@tailwindcss/node";
import { build } from "esbuild";
import type { Show } from "../../../src/lib/sheet-show";
import { animate } from "../sheets";
import type { Film, Scene, ShotStep } from "./page";

type Written = Omit<Film, "scenes"> & { scenes: ({ shot: string; steps: ShotStep[] } | { show: Show & { table?: string } })[] };
const FPS = 25, CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", out = "public/notes/excel/films", books = "scripts/notes/excel";
const films = JSON.parse(readFileSync(`${books}/films.json`, "utf8")) as Record<string, Written>, shots = JSON.parse(readFileSync(`${books}/shots.json`, "utf8")) as Record<string, [string, number, number, number, number]>;
const madePath = `${books}/films-made.json`, made = (existsSync(madePath) ? JSON.parse(readFileSync(madePath, "utf8")) : {}) as Record<string, { w: number; h: number; seconds: number; steps: string[]; of: string }>;
const look = process.argv.includes("--look"), asked = process.argv.slice(2).filter((a) => !a.startsWith("--"));

const js = (await build({ entryPoints: ["scripts/notes/film/page.tsx"], bundle: true, write: false, minify: true, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, target: "chrome130" })).outputFiles[0]!.text;
const css = (await compile(readFileSync("src/app/globals.css", "utf8"), { base: join(process.cwd(), "src/app"), onDependency: () => {} })).build([...new Set(js.match(/[\w[\]#:./%(),-]+/g))]);
const font = (f: string) => `url(data:font/woff2;base64,${readFileSync(`src/app/fonts/${f}.woff2`).toString("base64")})`, face = (name: string, f: string, more = "") => `@font-face{font-family:"${name}";src:${font(f)};font-weight:400 700;${more}}`;
const fonts = face("Anek", "anek", "font-stretch:94% 114%;") + face("Anek R", "anek-rupee", "unicode-range:U+20B9;") + face("Spline", "code");

function scenes(name: string): Scene[] {
  return films[name]!.scenes.map((s): Scene => {
    if ("show" in s) return { show: animate(s.show) };
    const cut = shots[s.shot]; if (!cut) throw new Error(`${name}: there is no screenshot called ${s.shot}`); const [, x0, y0, w, h] = cut;
    for (const p of s.steps) if (p.at && (p.at[0] < x0 || p.at[0] > x0 + w || p.at[1] < y0 || p.at[1] > y0 + h)) throw new Error(`${name}, ${s.shot}: ${p.at} is outside the picture`);
    return { shot: s.shot, src: `data:image/webp;base64,${readFileSync(`public/notes/excel/${s.shot}.webp`).toString("base64")}`, cut: [x0, y0, w, h], steps: s.steps };
  });
}

async function film(name: string, dir: string) {
  const data: Film = { ...films[name]!, scenes: scenes(name) }, page = join(dir, "page.html"), tidy = (s: string) => s.replace(/(\p{L})'(?=\p{L})/gu, "$1’");
  writeFileSync(page, `<!doctype html><meta charset="utf-8"><style>${fonts}${css}:root{--font-anek:"Anek";--font-anek-rupee:"Anek R";--font-code:"Spline";--font-code-rupee:"Anek R"}body{margin:0;background:#fff}</style><div id="film"></div><script>window.FILM=${tidy(JSON.stringify(data)).replace(/</g, "\\u003c")}</script><script>${js.replace(/<\/script/g, "<\\/script")}</script>`);
  const c = spawn(CHROME, ["--headless=new", `--user-data-dir=${join(dir, "chrome")}`, "--remote-debugging-port=0", "--no-first-run", "--hide-scrollbars", "--window-size=1280,960", "about:blank"], { stdio: ["ignore", "ignore", "pipe"] });
  try {
    const ws = await new Promise<string>((ok, no) => { let t = ""; c.stderr.on("data", (d) => { t += d; const m = /ws:\/\/\S+/.exec(t); if (m) ok(m[0]); }); c.on("exit", () => no(new Error("Chrome did not start"))); });
    const tab = ((await (await fetch(ws.replace(/^ws/, "http").replace(/\/devtools.*/, "/json"))).json()) as { type: string; webSocketDebuggerUrl: string }[]).find((x) => x.type === "page")!, s = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((ok) => (s.onopen = ok));
    let id = 0; const wait = new Map<number, (m: { result: never }) => void>(); s.onmessage = (e) => { const m = JSON.parse(e.data as string); if (m.id) { wait.get(m.id)?.(m); wait.delete(m.id); } };
    const send = <T,>(method: string, params: object = {}) => new Promise<T>((ok) => { wait.set(++id, (m) => ok(m.result)); s.send(JSON.stringify({ id, method, params })); });
    const run = async <T,>(expression: string) => { const r = await send<{ result: { value: T }; exceptionDetails?: { exception?: { description: string } } }>("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(`${name}: ${r.exceptionDetails.exception?.description}`); return r.result.value; };
    await send("Page.enable"); await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 960, deviceScaleFactor: 1, mobile: false }); await send("Page.navigate", { url: `file://${page}` });
    for (let i = 0; i < 100 && !(await run<boolean>("typeof seek === 'function'")); i++) await new Promise((r) => setTimeout(r, 50));
    await run("seek(0), document.fonts.ready.then(() => Promise.all(['Anek', 'Anek R', 'Spline'].map((f) => document.fonts.load(`500 20px '${f}'`, f.endsWith('R') ? '\u20b9' : 'a'))))");
    const beats = await run<[number, number, number][]>("beats"), says = await run<string[]>("says"), all = await run<number>("all");
    let n = 0; const shoot = async (ms: number) => { await run(`seek(${ms}), new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))`); const p = await send<{ data: string }>("Page.captureScreenshot", { format: "jpeg", quality: 94 }), f = `${String(n++).padStart(5, "0")}.jpg`; writeFileSync(join(dir, f), Buffer.from(p.data, "base64")); return f; };
    if (look) { for (const [from, , long] of beats) await shoot(from + long - 40); execFileSync("ffmpeg", ["-v", "error", "-y", "-i", join(dir, "%05d.jpg"), "-vf", `scale=640:-1,tile=4x${Math.ceil(beats.length / 4)}:padding=8:color=gray`, "-frames:v", "1", `${process.env.LOOK ?? tmpdir()}/film-${name}.png`]); console.log(`${name}: ${beats.length} pictures, ${Math.round(all / 1000)} seconds`); return; }
    // While nothing moves, one picture is enough and simply stays longer.
    const list: string[] = [], step = 1000 / FPS; for (const [from, busy, long] of beats) { let t = 0; for (; t < busy; t += step) list.push(`file ${await shoot(from + t)}\nduration ${(step / 1000).toFixed(4)}`); if (t < long) list.push(`file ${await shoot(from + t)}\nduration ${((long - t) / 1000).toFixed(4)}`); }
    writeFileSync(join(dir, "list.txt"), `${list.join("\n")}\nfile ${String(n - 1).padStart(5, "0")}.jpg\n`); const middle = beats[Math.min(beats.length - 1, Math.ceil(beats.length * 0.6))]!; await run(`seek(${middle[0] + middle[1]}), new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(ok)))`);
    const poster = await send<{ data: string }>("Page.captureScreenshot", { format: "webp", quality: 82 }); writeFileSync(`${out}/${name}.webp`, Buffer.from(poster.data, "base64"));
    execFileSync("ffmpeg", ["-v", "error", "-y", "-f", "concat", "-i", join(dir, "list.txt"), "-vf", `fps=${FPS},format=yuv420p`, "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-tune", "animation", "-g", "125", "-movflags", "+faststart", "-map_metadata", "-1", `${out}/${name}.mp4`]);
    made[name] = { w: 1280, h: 960, seconds: Math.round(all / 1000), steps: says, of: sum(name) }; writeFileSync(madePath, `${JSON.stringify(Object.fromEntries(Object.keys(films).filter((k) => made[k]).map((k) => [k, made[k]])), null, 1)}\n`); console.log(`${name}: ${n} pictures, ${Math.round(all / 1000)} seconds`);
  } finally { await new Promise((ok) => { c.on("exit", ok); if (!c.kill("SIGKILL")) ok(0); }); }
}
/** What a film was made of, so that only a changed one is made again. */
const sum = (name: string) => createHash("sha1").update(JSON.stringify(films[name])).digest("hex").slice(0, 10);

mkdirSync(out, { recursive: true }); for (const f of readdirSync(out)) if (!films[f.replace(/\.\w+$/, "")]) rmSync(join(out, f));
const todo = asked.length ? asked : Object.keys(films).filter((n) => look || made[n]?.of !== sum(n) || !existsSync(`${out}/${n}.mp4`)); for (const n of todo) if (!films[n]) throw new Error(`there is no film called ${n}`);
await Promise.all([0, 1, 2].map(async () => { for (let n = todo.shift(); n; n = todo.shift()) { const dir = mkdtempSync(join(tmpdir(), `film-${n}-`)); try { await film(n, dir); } finally { rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } } }));
