/** Runs the NumPy, pandas and Matplotlib examples on this computer, all in one go, and keeps every chart as a picture in public/notes/pandas. */
import { createHash } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { CORE, type CellOut } from "../../src/lib/notebook";

const has = (p: string) => { try { return Number(execFileSync(p, ["-c", "import pandas, matplotlib, PIL; print(pandas.__version__.split('.')[0])"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) >= 3; } catch { return false; } };
const CHARTS = "public/notes/pandas";
export interface Cell { before: string[]; code: string }
export function runCells(setup: string, cells: Cell[]) {
  const python = ["python3.14", "python3.13", "python3"].find(has);
  if (!python) throw new Error("The pandas notes need a Python with pandas 3, Matplotlib and Pillow.");
  const dir = mkdtempSync(join(tmpdir(), "notes-")), out = resolve(dir, "out.json");
  try {
    writeFileSync(join(dir, "jobs.json"), JSON.stringify({ setup, cells }));
    writeFileSync(join(dir, "main.py"), `${CORE}\njob = json.load(open("jobs.json"))\njson.dump([cell(job["setup"], c["before"], c["code"], "webp") for c in job["cells"]], open("out.json", "w"))\n`);
    const r = spawnSync(python, ["main.py"], { cwd: dir, encoding: "utf8", timeout: 300_000, env: { NODE_ENV: "production", PATH: process.env.PATH, HOME: process.env.HOME, PYTHONIOENCODING: "utf-8", PYTHONDONTWRITEBYTECODE: "1" } });
    if (r.status !== 0) throw new Error(r.stderr.slice(-2000));
    return JSON.parse(execFileSync("cat", [out], { encoding: "utf8", maxBuffer: 1 << 28 })) as CellOut[];
  } finally { rmSync(dir, { recursive: true, force: true }); }
}
/** The name comes from the picture itself, so a changed chart never shows an old one from somebody's cache. */
export function keepCharts(list: (CellOut["chart"])[]) {
  mkdirSync(CHARTS, { recursive: true });
  const names = list.map((c) => (c ? `${createHash("sha256").update(c.data).digest("base64url").replace(/[-_]/g, "").slice(0, 12)}.webp` : ""));
  list.forEach((c, i) => { if (c) writeFileSync(join(CHARTS, names[i]!), Buffer.from(c.data, "base64")); });
  for (const f of readdirSync(CHARTS)) if (!names.includes(f)) rmSync(join(CHARTS, f));
  return names.map((n) => n && `/notes/pandas/${n}`);
}
