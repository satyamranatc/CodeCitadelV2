/** Runs every Python program of The Maths of AI and compares what it prints. Needs a Python with numpy and torch.
 *  npx tsx scripts/check-ai-maths.ts [python]          only checks
 *  npx tsx scripts/check-ai-maths.ts [python] --fill   writes the output where the course still has a "?" */
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { AI_MATHS } from "../src/lib/path/ai-maths";

const args = process.argv.slice(2), fill = args.includes("--fill"), python = args.find((a) => !a.startsWith("--")) ?? "python3", files = ["learning", "networks"].map((f) => `src/lib/path/ai-maths-${f}.ts`);
const run = (code: string) => execFileSync(python, ["-c", code], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trimEnd();
let bad = 0, n = 0;
for (const l of AI_MATHS.levels) for (const c of l.chapters) for (const s of c.steps) {
  if (s.kind !== "scene" || s.stage?.v !== "code") continue;
  for (const [code, want, key] of [[s.stage.code, s.stage.out, "out"], [s.stage.answer, s.stage.prints, "prints"]] as const) {
    if (!code) continue;
    n++; let got: string; try { got = run(code); } catch (e) { got = `FAILED: ${(e as { stderr?: string }).stderr ?? e}`; }
    if (got === want) continue;
    if (fill && want === "?" && !got.startsWith("FAILED")) { for (const f of files) { const t = readFileSync(f, "utf8"), written = code.replaceAll("\\", "\\\\"), at = t.indexOf(written); if (at < 0) continue; const rest = t.slice(at + written.length), hit = `${key}: \`?\``, i = rest.indexOf(hit); writeFileSync(f, t.slice(0, at + written.length) + rest.slice(0, i) + `${key}: \`${got}\`` + rest.slice(i + hit.length)); } console.log(`${c.slug} / ${s.title} / ${key}\n${got}\n`); continue; }
    bad++; console.log(`WRONG ${c.slug} / ${s.title} / ${key}\nexpected:\n${want}\ngot:\n${got}\n`);
  }
}
console.log(`${n} programs, ${bad} wrong`); process.exit(bad ? 1 : 0);
