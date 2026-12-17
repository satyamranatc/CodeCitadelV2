/** Builds and runs the Java examples on this computer, several at a time, for the Java the compiler on the page has. */
import { execFile } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { availableParallelism, tmpdir } from "node:os";
import { join } from "node:path";
import { javaError, javaMain } from "../../src/lib/java-main";

const RELEASE = "25";
const run = (cmd: string, args: string[], cwd: string, input = "") => new Promise<{ ok: boolean; out: string; err: string }>((done) => {
  const p = execFile(cmd, args, { cwd, timeout: 20_000, encoding: "utf8", env: { ...process.env, JAVA_TOOL_OPTIONS: "", TZ: "Asia/Kolkata" } }, (e, out, err) => done({ ok: !e, out, err: err || (e ? "It didn't finish" : "") }));
  p.stdin?.end(input);
});
async function one(code: string, input: string) {
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  try {
    writeFileSync(join(dir, "Main.java"), javaMain(code));
    const built = await run("javac", ["--release", RELEASE, "-Xlint:none", "-nowarn", "-g", "Main.java"], dir);
    if (!built.ok) return { out: "", error: javaError(built.err) };
    const r = await run("java", ["-XX:TieredStopAtLevel=1", "Main"], dir, input);
    return { out: r.out.trimEnd(), error: r.ok ? "" : javaError(r.err) };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
export async function runJava(jobs: { program: string; input: string }[]) {
  const out: { out: string; error: string }[] = []; let next = 0;
  await Promise.all(Array.from({ length: Math.max(2, Math.floor(availableParallelism() / 2)) }, async () => { while (next < jobs.length) { const i = next++; out[i] = await one(jobs[i]!.program, jobs[i]!.input); } }));
  return out;
}
