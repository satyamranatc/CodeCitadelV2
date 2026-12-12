import { expect, test } from "vitest";
import { checkProgram, forStudent, gradeRows, marksFor, readResults, sameOutput, testsKey } from "@/lib/checks";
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
  expect(sameOutput("7 \r\n\n", "7")).toBe(true); expect(sameOutput("7\n8", "7 8")).toBe(false); expect(sameOutput("Sum", "sum")).toBe(false); expect(sameOutput(" 7", "7")).toBe(false);
});
test("marks are shared between tests, and full marks need every test", () => {
  expect([0, 1, 2, 3].map((n) => marksFor(n, 3, 10))).toEqual([0, 3.5, 6.5, 10]); expect(marksFor(11, 12, 1)).toBe(0.5);
});
test("hidden tests tell a student only whether they passed", () => {
  const tests = [{ input: "1", output: "2", hidden: false }, { input: "secret", output: "answer", hidden: true }];
  const rows = gradeRows(tests, [{ out: "2", err: "", ended: "ok" }, { out: "x", err: "secret trace", ended: "failed" }]);
  expect(rows.map((r) => r.pass)).toEqual([true, false]); expect(JSON.stringify(forStudent(rows))).not.toMatch(/secret|answer/);
  expect(gradeRows(tests, [{ out: "2", err: "", ended: "slow" }, { out: "answer", err: "", ended: "ok" }]).map((r) => r.pass)).toEqual([false, true]);
  expect(testsKey(tests)).not.toBe(testsKey([tests[0]!, { ...tests[1]!, output: "other" }]));
});
