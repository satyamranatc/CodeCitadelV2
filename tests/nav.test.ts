import { expect, test } from "vitest";
import { isWide, readMenu, writeMenu } from "@/lib/nav";

test("the menu folds where the page needs the room, and nowhere else", () => {
  for (const p of ["/labs", "/labs/new", "/problems", "/problems/5-average-of-a-list", "/data-lab/sql/x", "/design/card", "/messages/abc", "/exams/1/monitor", "/exams/new", "/classes/1/grades", "/classes/1/live", "/career/resume/1"]) expect(isWide(p), p).toBe(true);
  for (const p of ["/dashboard", "/classes", "/classes/1", "/classes/1/notes", "/exams", "/exams/1", "/community", "/career", "/career/resume", "/settings", "/labsomething"]) expect(isWide(p), p).toBe(false);
});
test("a choice is remembered, and a broken one is ignored", () => {
  expect(readMenu()).toEqual({ wide: true, rest: false }); expect(readMenu("x9")).toEqual({ wide: true, rest: false });
  for (const wide of [true, false]) for (const rest of [true, false]) expect(readMenu(writeMenu({ wide, rest }))).toEqual({ wide, rest });
});
