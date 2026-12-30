import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PRACTICE_DB, PRACTICE_FILE, PRACTICE_MADE, PRACTICE_SETS } from "@/lib/data-lab/practice-file";
import { makePractice } from "../scripts/practice-sql";

const file = readFileSync(`public${PRACTICE_FILE}`, "utf8"), again = makePractice();
describe("the practice file for a student's own MySQL", () => {
  it("is the newest one, and comes out the same every time", () => { expect(again.sql === file, "run npm run practice:sql").toBe(true); expect(again.made).toEqual(JSON.parse(JSON.stringify(PRACTICE_MADE))); });
  it("has five tables with enough rows, and every question has an answer that fits the page", () => {
    expect(PRACTICE_SETS.length).toBe(5);
    for (const s of PRACTICE_SETS) { const m = PRACTICE_MADE.tables[s.table]!; expect(m.count, s.table).toBeGreaterThanOrEqual(200); expect(s.columns.length).toBeGreaterThan(11); expect(m.answers.length).toBe(s.questions.length); expect(m.answers.every((a) => a.rows > 0)).toBe(true); expect(new Set(s.questions.map((q) => q.ask)).size).toBe(s.questions.length); for (const q of s.questions) expect(q.sql, q.ask).toMatch(new RegExp(`^SELECT[\\s\\S]*FROM ${s.table}\\b[\\s\\S]*;$`)); }
    const topics = new Set(PRACTICE_SETS.flatMap((s) => s.questions.map((q) => q.topic))); expect(topics.size).toBe(11);
  });
  it("only touches its own database, and has no names or addresses of real people", () => {
    expect(file.match(/^(DROP|CREATE|USE|DELETE|ALTER|TRUNCATE|GRANT)\b.*/gm)!.every((l) => /^(DROP TABLE IF EXISTS|CREATE TABLE) \w+/.test(l) || l.includes(PRACTICE_DB))).toBe(true); expect(file).not.toMatch(/DROP DATABASE/i);
    expect((file.match(/@[\w.]+/g) ?? []).every((a) => /^@(mail\.)?example\.(com|org|net)$/.test(a))).toBe(true); expect(/^[\x20-\x7e\n]*$/.test(file)).toBe(true);
  });
});
