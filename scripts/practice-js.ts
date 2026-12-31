/**
 * Runs every JavaScript question in a real Chrome, through the same code students use and under the live site's security rules:
 * `npm run practice:js`, or with ids to run only those.
 * The model answer has to pass every check. The starting code and an empty editor must not. Nothing is sent anywhere.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";

const CHROME = process.env.CHROME_PATH ?? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
if (!CHROME) throw new Error("Chrome wasn't found. Set CHROME_PATH.");
const only = process.argv.slice(2), made = await build({
  stdin: { contents: `export { judgeJs } from "@/lib/data-lab/js-run"; export { JS_TASKS } from "@/lib/data-lab/js-tasks"; export { JS_ANSWERS } from "./tests/js-answers";`, resolveDir: process.cwd(), loader: "ts" },
  bundle: true, write: false, format: "iife", globalName: "kit", target: "es2022", alias: { "@": join(process.cwd(), "src") },
});

// The policy is only made for the live site, so it is asked for as if this were one.
Object.assign(process.env, { NODE_ENV: "production" });
const rules = (await (await import("../next.config")).default.headers!()).flatMap((r) => r.headers).find((h) => h.key === "Content-Security-Policy")!.value;
const server = createServer((_, res) => res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": rules }).end(`<!DOCTYPE html><title>Practice</title><body><script>${made.outputFiles[0]!.text.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")};globalThis.kit=kit</script></body>`));
await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));

const dir = mkdtempSync(join(tmpdir(), "practice-js-")), chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${dir}`, "--remote-debugging-port=0", "--no-first-run", "--window-size=1200,900", `http://127.0.0.1:${(server.address() as AddressInfo).port}/`], { stdio: ["ignore", "ignore", "pipe"] });
const end = (code: number) => { chrome.once("exit", () => { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); process.exit(code); }); chrome.kill(); };
try {
  const socket = await new Promise<string>((ok) => { let text = ""; chrome.stderr.on("data", (d) => { text += d; const m = /ws:\/\/\S+/.exec(text); if (m) ok(m[0]); }); });
  const pages = (await (await fetch(socket.replace(/^ws/, "http").replace(/\/devtools.*/, "/json"))).json()) as { type: string; url: string; webSocketDebuggerUrl: string }[], page = new WebSocket(pages.find((p) => p.type === "page" && p.url.startsWith("http"))!.webSocketDebuggerUrl);
  await new Promise((ok) => (page.onopen = ok));
  let id = 0; const waiting = new Map<number, (v: { result?: { result?: { value?: unknown; description?: string }; exceptionDetails?: { exception?: { description?: string } } } }) => void>();
  page.onmessage = (e) => { const m = JSON.parse(String(e.data)); waiting.get(m.id)?.(m); waiting.delete(m.id); };
  const run = async (expression: string) => { const r = await new Promise<Parameters<Parameters<typeof waiting.set>[1]>[0]>((ok) => { waiting.set(++id, ok); page.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } })); }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "The page stopped"); return r.result?.result?.value; };
  for (let i = 0; i < 100 && (await run("typeof globalThis.kit")) !== "object"; i++) await new Promise((ok) => setTimeout(ok, 50));
  // Four at a time: quick, and the timers still get their turn.
  const bad = (await run(`(async () => { const { judgeJs, JS_TASKS, JS_ANSWERS } = kit, only = ${JSON.stringify(only)}, left = JS_TASKS.filter((t) => !only.length || only.includes(t.id)), out = [];
    const say = (r) => r.checks.filter((c) => !c.ok).map((c) => c.label + ": " + (c.note ?? "")).join(" | ");
    await Promise.all([1, 2, 3, 4].map(async () => { for (let t; (t = left.shift()); ) {
      const right = await judgeJs(t, JS_ANSWERS[t.id] ?? ""); if (!right.checks.every((c) => c.ok)) out.push(t.id + " MODEL ANSWER FAILS  " + say(right));
      for (const [name, code] of [["starting code", t.starter], ["empty answer", ""]]) { const r = await judgeJs(t, code); if (r.checks.every((c) => c.ok)) out.push(t.id + " passes with the " + name); }
    } })); return { out, n: only.length || JS_TASKS.length }; })()`)) as { out: string[]; n: number };
  console.log(bad.out.join("\n") || `All ${bad.n} model answers pass, and no question passes without one.`);
  end(bad.out.length ? 1 : 0);
} catch (e) { console.error(e); end(1); }
