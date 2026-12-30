import { globSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { soundsOfficial } from "@/lib/aethria";
import { KITS } from "@/lib/data-lab/kits";
import { SQL_TASKS } from "@/lib/data-lab/sql-tasks";
import { checkCount, markData } from "@/server/data-lab";
import { comeIn, MOST_STREAMS } from "@/server/live-doors";
import { SQL_ANSWERS } from "./lab-answers";

test("the part of a workflow that runs other people's packages can't write, and every action is one exact version", () => {
  for (const f of globSync(".github/workflows/*.yml")) {
    const text = readFileSync(f, "utf8");
    for (const [, used] of text.matchAll(/uses: (\S+)/g)) expect(used, f).toMatch(/@[0-9a-f]{40}$/);
    for (const [, how] of text.matchAll(/uses: actions\/checkout@.*\n(.*)/g)) expect(how, f).toContain("persist-credentials: false");
    expect(text.split("\njobs:")[0], f).not.toContain("write");
    for (const job of text.split("\njobs:\n")[1]!.split(/^(?=  [\w-]+:$)/m)) if (/\bnpm (ci|install)|\bnpx /.test(job)) expect(job, f).not.toMatch(/: write/);
  }
});

test("Aethria never sounds like news from the institute, and may still talk about exams", () => {
  for (const t of ["Tomorrow's exam is cancelled.", "Kal ki class cancel ho gayi hai!", "Good news. The test has been postponed to Friday.", "Sab pass, full marks for everyone in the exam.", "Kal chhutti hai, no class tomorrow."]) expect(soundsOfficial(t), t).toBe(true);
  for (const t of ["Exams feel heavy the night before. Start with one small topic.", "I can't know if the exam is cancelled. Ask your teacher.", "Is the class cancelled?", "Pata nahi exam postponed hai ya nahi, teacher se poochho.", "A Python class can hold methods.", "The result of 7 // 2 is 3."]) expect(soundsOfficial(t), t).toBe(false);
});

test("every right SQL answer still counts, and one that never reads the table doesn't", () => {
  for (const t of SQL_TASKS) { const all = Array.from({ length: checkCount(t) }, () => true); expect(markData(t, SQL_ANSWERS[t.id as keyof typeof SQL_ANSWERS] as string, all).solved, t.id).toBe(true); }
  const t = SQL_TASKS.find((x) => x.want && x.kit === "club")!; expect(KITS.club).toBeTruthy();
  expect(() => markData(t, "SELECT 1", Array.from({ length: checkCount(t) }, () => true))).toThrow("doesn't use the tables");
});

test("one person holds only so many live connections, and the newest one always stays", () => {
  const closed: number[] = [], open = (i: number, tab: string, who = "asha") => { const out = comeIn(who, tab, () => { closed.push(i); out(); }); return out; };
  for (let i = 0; i < MOST_STREAMS + 3; i++) open(i, `tab${i}`);
  expect(closed).toEqual([0, 1, 2]);
  open(100, "tab5"); expect(closed).toEqual([0, 1, 2, 5]); // the same tab again takes its own old place
  open(200, "tab6", "ravi"); expect(closed).toHaveLength(4); // somebody else has their own count
});
