/** Runs every public practice solution and compares what it prints: npm run check:practice. Needs python3, node, java and sqlite3. */
import { execFileSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PRACTICE, problemsIn, type PracticeSet } from "@/lib/practice";

const dir = mkdtempSync(join(tmpdir(), "practice-"));
const run = (lang: PracticeSet["lang"], code: string, setup = "") => {
  const go = (cmd: string, args: string[], input?: string) => execFileSync(cmd, args, { cwd: dir, encoding: "utf8", input, timeout: 30_000, env: { ...process.env, PYTHONIOENCODING: "utf8" } });
  if (lang === "sql") return go("sqlite3", [":memory:"], `${setup}\n${code}`);
  const file = join(dir, { python: "main.py", javascript: "main.js", java: "Main.java" }[lang]);
  writeFileSync(file, code);
  return go({ python: "python3", javascript: "node", java: "java" }[lang], [file]);
};
const tidy = (s: string) => s.split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
let wrong = 0, count = 0;
for (const set of PRACTICE) for (const p of problemsIn(set)) {
  count++;
  let got: string;
  try { got = tidy(run(set.lang, p.code, set.setup)); } catch (e) { got = `failed: ${(e as Error).message.slice(0, 300)}`; }
  if (got !== tidy(p.out)) { wrong++; console.log(`✗ ${set.slug}: ${p.title}\n  expected ${JSON.stringify(p.out)}\n  got      ${JSON.stringify(got)}`); }
}
rmSync(dir, { recursive: true });
console.log(`${count - wrong} of ${count} solutions print exactly what the page says.`);
process.exit(wrong ? 1 : 0);
