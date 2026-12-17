/** Runs the Python examples on this computer, each in its own empty folder, so the output shown in the notes is always real. */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const good = (p: string) => { try { return /^3\.1[2-9]/.test(execFileSync(p, ["-c", "import platform; print(platform.python_version())"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })); } catch { return false; } };
// The same version every time, so a rebuild doesn't change error messages.
const PYTHON = ["python3.12", "python3.13", "python3"].find(good);
/** The AI chapters also need NumPy, pandas, scikit-learn and PyTorch. Nothing is installed here: it looks for a Python that has them. */
const hasAll = (p: string) => { try { execFileSync(p, ["-c", "import pandas, sklearn, torch"], { stdio: "ignore" }); return true; } catch { return false; } };
let science: string | undefined;
/** The words inside input("…") are left out, because the compiler on the page leaves them out too. */
const START = "import builtins, runpy; ask = input; builtins.input = lambda *a: ask(); runpy.run_path('main.py', run_name='__main__')";
/** The reader sees the last line of the error, which is the one that says what went wrong. */
export const lastLine = (err: string) => err.trim().split("\n").at(-1)?.trim() ?? "";
export function runPython(code: string, input: string, forAi = false) {
  const python = forAi ? (science ??= ["python3.14", "python3.13", "python3.12", "python3"].find(hasAll)) : PYTHON;
  if (!python) throw new Error(forAi ? "The AI notes need a Python with pandas, scikit-learn and PyTorch." : "The Python notes need Python 3.12 or newer.");
  const dir = mkdtempSync(join(tmpdir(), "notes-"));
  try {
    writeFileSync(join(dir, "main.py"), code);
    const r = spawnSync(python, ["-c", START], { cwd: dir, input, encoding: "utf8", timeout: forAi ? 60_000 : 15_000, env: { NODE_ENV: "production", PATH: process.env.PATH, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" } });
    return { out: r.stdout.trimEnd(), error: r.status === 0 ? "" : lastLine(r.stderr) || "It didn't finish" };
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
