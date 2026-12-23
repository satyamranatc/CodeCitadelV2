/** Runs the JavaScript examples of the React notes with the Node on this computer, each as a module in its own empty folder. */
import { spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export function runJs(code: string, files: Record<string, string> = {}) {
  const dir = mkdtempSync(join(tmpdir(), "notes-js-"));
  try {
    for (const [n, t] of Object.entries({ ...files, "package.json": '{"type":"module"}', "main.js": code })) writeFileSync(join(dir, n), t);
    const r = spawnSync(process.execPath, ["main.js"], { cwd: dir, encoding: "utf8", timeout: 15_000, env: { NODE_ENV: "production", PATH: process.env.PATH, NO_COLOR: "1" } });
    // The line that names the error, without the places in the file.
    const wrong = r.status === 0 ? "" : r.stderr.split("\n").find((l) => /^\w*Error\b/.test(l.trim()))?.trim() || r.stderr.trim().split("\n")[0] || "It didn't finish";
    return { out: r.stdout.trimEnd(), error: wrong };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
