/** Runs the right answer and the untouched starter of every notebook question, so a new question is known to be solvable and not already solved. Give it a Python that has pandas and Matplotlib: `npx tsx scripts/check-labs.ts python3` */
import { execFileSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pythonScript, readPython } from "@/lib/data-lab/python-run";
import { PYTHON_TASKS } from "@/lib/data-lab/python-tasks";
import { PYTHON_ANSWERS } from "../tests/lab-answers";

const python = process.argv[2] ?? "python3", cwd = mkdtempSync(join(tmpdir(), "labs-"));
let bad = 0;
for (const t of PYTHON_TASKS) {
  const run = (code: string) => readPython(execFileSync(python, ["-"], { cwd, input: pythonScript(t, [], code, "MARK", true), stdio: ["pipe", "pipe", "pipe"] }).toString(), "", "MARK");
  const right = run(PYTHON_ANSWERS[t.id] ?? "raise ValueError('no answer written')"), start = run(t.starter), solved = right?.checks?.length && right.checks.every((c) => c.ok), given = start?.checks?.length && start.checks.every((c) => c.ok);
  if (!solved || given || (t.plot && !right?.chart)) { bad++; console.log(`✗ ${t.id}${given ? " is solved by its own starter" : ""}`, right?.error || JSON.stringify(right?.checks?.filter((c) => !c.ok))); }
}
console.log(`${PYTHON_TASKS.length - bad} of ${PYTHON_TASKS.length} questions are right.`);
process.exit(bad ? 1 : 0);
