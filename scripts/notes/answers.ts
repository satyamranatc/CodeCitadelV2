/** Works out the answers in scripts/notes/excel/tasks.json. samples.py calls it before it writes the practice files. */
import { readFileSync, writeFileSync } from "node:fs";
import { Err, open, placeOf } from "../../src/lib/sheet";
import { practice } from "./sheets";

const path = "scripts/notes/excel/tasks.json", all = JSON.parse(readFileSync(path, "utf8")) as Record<string, { sheets: string[]; tasks: { say: string; f: string; hint: string; value?: unknown }[] }>, full = practice();
// The files hold the practice sheets before the chapters add a column, so an answer may not use one.
const sheets = { ...full.sheets, Bill: Object.fromEntries(Object.entries(full.sheets.Bill!).filter(([k]) => !/^D[2-6]$/.test(k))), Marks: Object.fromEntries(Object.entries(full.sheets.Marks!).filter(([k]) => placeOf(k)[1] < 5)) };
let bad = 0; const x = open({ ...full, sheets });
for (const [no, c] of Object.entries(all)) for (const t of c.tasks) {
  if (!t.f.startsWith("=")) { t.value = /^-?[\d.]+$/.test(t.f) ? Number(t.f) : t.f; continue; }
  const v = x.ask(t.f, "Nowhere"), one = Array.isArray(v) ? null : v; for (const m of t.f.matchAll(/([A-Z]\w+)!/g)) if (!c.sheets.includes(m[1]!)) { bad++; console.error(`${no}: ${t.f} needs the sheet ${m[1]}`); }
  if (one === null || one instanceof Err) { bad++; console.error(`${no}: ${t.f} gives ${one instanceof Err ? one.code : "nothing, or many cells"}`); } t.value = typeof one === "number" ? Number(one.toPrecision(12)) : one;
}
writeFileSync(path, `${JSON.stringify(all, null, 1)}\n`); if (bad) process.exit(1);
