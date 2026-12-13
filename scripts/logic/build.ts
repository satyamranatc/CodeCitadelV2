/** Works out the answer to every test and writes the workbook the site uses: `npm run logic`. Change questions here, never in the JSON. */
import { writeFileSync } from "node:fs";
import type { Stage } from "./kit";
import { BASICS, DECISIONS } from "./s0-1";
import { LOOPS, MIXED, TEXT } from "./s2-4";
import { FUNCTIONS, GRIDS, KEEPERS, LISTS, RECURSION } from "./s5-9";

const STAGES: Stage[] = [BASICS, DECISIONS, LOOPS, MIXED, TEXT, LISTS, GRIDS, KEEPERS, FUNCTIONS, RECURSION], ids = new Set<string>(), titles = new Map<string, string>();
const out = STAGES.map((s, i) => ({ name: s.name, goal: s.goal, levels: s.levels.map((l, j) => ({ name: l.name, tip: l.tip, problems: l.list.map(([title, ask, solve, ...inputs]) => {
  // The id is in saved work, so it comes from the stage and the title and not from the position: questions can be added without moving the rest.
  const id = `${i}-${title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`, at = `${i}.${j + 1} ${title}`;
  if (ids.has(id)) throw new Error(`Two questions are called ${id}`); ids.add(id);
  if (titles.has(title)) console.warn(`"${title}" is also the title in ${titles.get(title)}`); titles.set(title, at);
  const tests = inputs.map((x, k) => {
    const input = x.replaceAll("|", "\n"), ans = [solve(input.split("\n"))].flat().join("\n");
    if (/undefined|NaN|Infinity|null/.test(ans)) throw new Error(`${at}: "${x}" gives ${ans}`);
    return { input, output: ans, hidden: k > 1 };
  });
  if (tests.length > 1 && new Set(tests.map((t) => t.output)).size === 1) throw new Error(`${at}: every test has the same answer`);
  return { id, title, ask, tests };
}) })) }));
writeFileSync("src/lib/logic/workbook.json", JSON.stringify(out));
console.log(out.map((s, i) => `${i} ${s.name}: ${s.levels.map((l) => l.problems.length).join("+")}`).join("\n"), "\n", ids.size, "questions,", out.flatMap((s) => s.levels.flatMap((l) => l.problems.flatMap((p) => p.tests))).length, "tests");
