import type { KitId, KitTable } from ".";
import { INSTITUTE } from "./institute";

/** The tables a SQL question starts with. */
const CLUB = `CREATE TABLE students (
  id   INT PRIMARY KEY AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  city VARCHAR(30) DEFAULT 'Indore',
  fee  INT
);
CREATE TABLE old_notes (
  id   INT,
  note VARCHAR(100)
);
INSERT INTO students VALUES
  (1, 'Asha', 'Indore', 8000),
  (2, 'Ravi', 'Bhopal', 5000),
  (3, 'Meera', 'Indore', 9000),
  (4, 'Kabir', 'Dewas', 6000),
  (5, 'Dev', 'Dewas', 5000);
INSERT INTO old_notes VALUES
  (1, 'from last year');`;
export const KITS: Record<KitId, string> = { server: "", empty: "", club: CLUB, institute: INSTITUTE };

/** The tables as a reader sees them, read from the same SQL that makes them, so the two can't disagree. */
export function tablesOf(kit: KitId): KitTable[] {
  const sql = KITS[kit], out: KitTable[] = [];
  for (const [, name, body] of sql.matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g)) {
    const lines = body!.split("\n").map((l) => l.trim().replace(/,$/, "")).filter(Boolean), foreign = new Set([...body!.matchAll(/FOREIGN KEY \((\w+)\)/g)].map((m) => m[1]));
    out.push({
      name: name!,
      columns: lines.filter((l) => !l.startsWith("FOREIGN")).map((l) => { const [, col, type] = /^(\w+)\s+([A-Z]+(?:\([\d,]+\))?)/.exec(l)!; return { name: col!, type: type!, key: /PRIMARY KEY/.test(l) ? "primary" : foreign.has(col) ? "foreign" : "" }; }),
      rows: [...(new RegExp(`INSERT INTO ${name} VALUES([\\s\\S]*?);`).exec(sql)?.[1] ?? "").matchAll(/\(([^)]*)\)/g)].map((m) => m[1]!.split(",").map((c) => c.trim().replace(/^'|'$/g, ""))),
    });
  }
  return out;
}

/** Which column points at which, read from the same SQL. */
export const linksOf = (kit: KitId) => [...KITS[kit].matchAll(/CREATE TABLE (\w+) \(([\s\S]*?)\n\);/g)].flatMap(([, name, body]) => [...body!.matchAll(/FOREIGN KEY \((\w+)\)\s+REFERENCES\s+(\w+)\s*\((\w+)\)/g)].map(([, col, to, key]) => ({ from: `${name}.${col}`, to: `${to}.${key}` })));
