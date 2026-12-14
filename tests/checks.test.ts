import { expect, test } from "vitest";
import { checkProgram, forStudent, gradeRows, readResults, shares, testsKey, earned, fairOutput } from "@/lib/checks";
const b64 = (s: string) => Buffer.from(s).toString("base64");

test("only lines with this run's own mark count as results", () => {
  const ok = `M1 0 0 o${b64("योग 7\n")} e`, fake = `M0 1 0 o${b64("30")} e`;
  expect(readResults(`${ok}\n${fake}`, "M1", 2)).toBeNull();
  expect(readResults(`noise\n${ok}\nM1 1 124 o e`, "M1", 2)).toEqual([{ out: "योग 7\n", err: "", ended: "ok" }, { out: "", err: "", ended: "slow" }]);
  expect(readResults(`M1 build 1 o e${b64("line 2")}`, "M1", 2)!.map((r) => [r.ended, r.err])).toEqual([["failed", "line 2"], ["failed", "line 2"]]);
});
test("a file name can't slip a command into the check", () => {
  const s = checkProgram("python", [{ name: "main.py", content: "'; rm -rf /" }, { name: "a;ls", content: "" }, { name: "../x", content: "" }], ["$(ls)"], "M")[1]!.content;
  expect(s).not.toContain("rm -rf"); expect(s).not.toContain("a;ls"); expect(s).not.toContain("../x"); expect(s).not.toContain("$(ls)");
});
test("spaces at the ends of lines don't cost marks, anything else does", () => {
  expect(fairOutput("7 \r\n\n", "7")).toBe(true); expect(fairOutput("7.0", "7")).toBe(true); expect(fairOutput("7\n8", "7 8")).toBe(false); expect(fairOutput("Sum", "sum")).toBe(false); expect(fairOutput(" 7", "7")).toBe(false);
});
test("what the tests are worth always adds up to the points", () => {
  expect(shares(10, 3)).toEqual([3, 3.5, 3.5]); expect(shares(10, 4)).toEqual([2.5, 2.5, 2.5, 2.5]); expect(shares(1, 12).every((n) => n > 0)).toBe(true);
  for (let p = 1; p <= 40; p++) for (let n = 1; n <= 12; n++) expect(Math.round(shares(p, n).reduce((a, b) => a + b, 0) * 100) / 100, `${p} over ${n}`).toBe(p);
  const t = [1, 2, 3].map((n) => ({ input: "", output: String(n), hidden: false })), run = (...o: string[]) => earned(gradeRows(t, o.map((out) => ({ out, err: "", ended: "ok" as const })), 10));
  expect([run("1", "2", "3"), run("1", "2", "x"), run("x", "x", "x")]).toEqual([10, 6.5, 0]);
});
test("a right answer followed by a crash isn't a pass, and a forgotten return 0 is", () => {
  const t = [{ input: "", output: "5", hidden: false }], end = (err: string) => gradeRows(t, [{ out: "5\n", err, ended: "failed" }])[0]!.pass;
  expect([end("Traceback: ZeroDivisionError"), end("")]).toEqual([false, true]);
});
test("hidden tests tell a student only whether they passed", () => {
  const tests = [{ input: "1", output: "2", hidden: false }, { input: "secret", output: "answer", hidden: true }];
  const rows = gradeRows(tests, [{ out: "2", err: "", ended: "ok" }, { out: "x", err: "secret trace", ended: "failed" }]);
  expect(rows.map((r) => r.pass)).toEqual([true, false]); expect(JSON.stringify(forStudent(rows))).not.toMatch(/secret|answer/);
  expect(gradeRows(tests, [{ out: "2", err: "", ended: "slow" }, { out: "answer", err: "", ended: "ok" }]).map((r) => r.pass)).toEqual([false, true]);
  expect(testsKey(tests)).not.toBe(testsKey([tests[0]!, { ...tests[1]!, output: "other" }]));
});
