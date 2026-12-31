/**
 * A page of our own in a real Chrome nobody sees, under the live site's security rules, for the checks of the JavaScript and the React practice.
 * It is served from this computer, and nothing is sent anywhere.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "esbuild";

const CHROME = process.env.CHROME_PATH ?? ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/usr/bin/google-chrome", "/usr/bin/chromium"].find(existsSync);
type Run = (expression: string) => Promise<unknown>;
/** `contents` is TypeScript whose exports become `kit` in the page. `files` can be fetched there. What `work` gives back is what this ends with. */
export async function inChrome(contents: string, work: (run: Run) => Promise<number>, files: Record<string, string> = {}) {
  if (!CHROME) throw new Error("Chrome wasn't found. Set CHROME_PATH.");
  const made = await build({ stdin: { contents, resolveDir: process.cwd(), loader: "ts" }, bundle: true, write: false, format: "iife", globalName: "kit", target: "es2022", alias: { "@": join(process.cwd(), "src") } });
  // The policy is only made for the live site, so it is asked for as if this were one.
  Object.assign(process.env, { NODE_ENV: "production" });
  const rules = (await (await import("../next.config")).default.headers!()).flatMap((r) => r.headers).find((h) => h.key === "Content-Security-Policy")!.value;
  const server = createServer((q, res) => { const file = files[q.url ?? ""]; if (file !== undefined) return void res.writeHead(200, { "content-type": "text/javascript; charset=utf-8" }).end(file); res.writeHead(200, { "content-type": "text/html; charset=utf-8", "content-security-policy": rules }).end(`<!DOCTYPE html><title>Practice</title><body><script>${made.outputFiles[0]!.text.replace(/<\/script/gi, "<\\/script").replace(/<!--/g, "<\\!--")};globalThis.kit=kit</script></body>`); });
  await new Promise<void>((ok) => server.listen(0, "127.0.0.1", ok));
  const dir = mkdtempSync(join(tmpdir(), "practice-")), chrome = spawn(CHROME, ["--headless=new", `--user-data-dir=${dir}`, "--remote-debugging-port=0", "--no-first-run", "--window-size=1200,900", `http://127.0.0.1:${(server.address() as AddressInfo).port}/`], { stdio: ["ignore", "ignore", "pipe"] });
  const end = (code: number) => { chrome.once("exit", () => { rmSync(dir, { recursive: true, force: true, maxRetries: 5 }); process.exit(code); }); chrome.kill(); };
  try {
    const socket = await new Promise<string>((ok) => { let text = ""; chrome.stderr.on("data", (d) => { text += d; const m = /ws:\/\/\S+/.exec(text); if (m) ok(m[0]); }); });
    const pages = (await (await fetch(socket.replace(/^ws/, "http").replace(/\/devtools.*/, "/json"))).json()) as { type: string; url: string; webSocketDebuggerUrl: string }[], page = new WebSocket(pages.find((p) => p.type === "page" && p.url.startsWith("http"))!.webSocketDebuggerUrl);
    await new Promise((ok) => (page.onopen = ok));
    let id = 0; const waiting = new Map<number, (v: { result?: { result?: { value?: unknown }; exceptionDetails?: { exception?: { description?: string } } } }) => void>();
    page.onmessage = (e) => { const m = JSON.parse(String(e.data)); waiting.get(m.id)?.(m); waiting.delete(m.id); };
    const run: Run = async (expression) => { const r = await new Promise<Parameters<Parameters<typeof waiting.set>[1]>[0]>((ok) => { waiting.set(++id, ok); page.send(JSON.stringify({ id, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } })); }); if (r.result?.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description ?? "The page stopped"); return r.result?.result?.value; };
    for (let i = 0; i < 100 && (await run("typeof globalThis.kit")) !== "object"; i++) await new Promise((ok) => setTimeout(ok, 50));
    end(await work(run));
  } catch (e) { console.error(e); end(1); }
}
