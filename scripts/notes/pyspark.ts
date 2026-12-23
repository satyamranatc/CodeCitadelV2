/** Runs the PySpark examples on this computer, all in one Spark. Nothing is installed here: name a Python that has pyspark in SPARK_PYTHON, or have one on the path. */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";

const has = (p: string) => { try { execFileSync(p, ["-c", "import pyspark"], { stdio: "ignore" }); return true; } catch { return false; } };
export function runSpark(start: string, programs: { code: string; files: Record<string, string>; args: string[] }[]): { out: string; error: string }[] {
  const python = [process.env.SPARK_PYTHON, "python3.13", "python3.12", "python3"].find((p) => p && has(p));
  if (!python) throw new Error("The PySpark notes need a Python with pyspark, and Java 17 or newer.");
  const top = mkdtempSync(join(tmpdir(), "notes-")), cwd = mkdtempSync(join(top, "work-")), answers = join(top, "answers.json");
  try {
    const r = spawnSync(python, [resolve("scripts/notes/pyspark/run.py")], { cwd, input: JSON.stringify({ start, programs, answers }), encoding: "utf8", timeout: 600_000, maxBuffer: 1 << 26, env: { ...process.env, PYSPARK_PYTHON: python, PYSPARK_DRIVER_PYTHON: python, SPARK_LOCAL_IP: "127.0.0.1", PYTHONDONTWRITEBYTECODE: "1" } });
    if (r.status !== 0) throw new Error(r.stderr.slice(-2000));
    return JSON.parse(readFileSync(answers, "utf8")) as { out: string; error: string }[];
  } finally { rmSync(top, { recursive: true, force: true }); }
}
