import { expect, test } from "vitest";
import { isWide, readMenu, safeReturnTo, withReturnTo, writeMenu } from "@/lib/nav";

test("the menu folds where the page needs the room, and nowhere else", () => {
  for (const p of ["/labs", "/labs/new", "/problems", "/problems/5-average-of-a-list", "/data-lab/sql/x", "/design/card", "/messages/abc", "/exams/1/monitor", "/exams/new", "/classes/1/grades", "/classes/1/live", "/career/resume/1"]) expect(isWide(p), p).toBe(true);
  for (const p of ["/dashboard", "/classes", "/classes/1", "/classes/1/notes", "/exams", "/exams/1", "/community", "/career", "/career/resume", "/settings", "/labsomething"]) expect(isWide(p), p).toBe(false);
});
test("a choice is remembered, and a broken one is ignored", () => {
  expect(readMenu()).toEqual({ wide: true, rest: false }); expect(readMenu("x9")).toEqual({ wide: true, rest: false });
  for (const wide of [true, false]) for (const rest of [true, false]) expect(readMenu(writeMenu({ wide, rest }))).toEqual({ wide, rest });
});
test("returnTo only allows safe internal non-auth paths", () => {
  expect(safeReturnTo("/exams/6b23a885ba3279ce598c300f")).toBe("/exams/6b23a885ba3279ce598c300f");
  expect(safeReturnTo("/exams/123?tab=info")).toBe("/exams/123?tab=info");
  for (const bad of ["", null, undefined, "https://evil.com", "//evil.com", "/\\evil.com", "/login", "/login?as=student", "/onboarding", "/name", "/verify-email", "/pending", "/auth/login", "/exams/1\r\nSet-Cookie: a=b", "/\t/evil.com", "/\t\\evil.com", "/a/..//evil.com", "/./\\evil.com", "/a/../login", "/login#x", " /x"]) {
    expect(safeReturnTo(bad), String(bad)).toBe("/dashboard");
  }
  for (const fine of ["/live/abc?tab=lab", "/community?tag=%E0%A4%86", "/problems/5-average-of-a-list#top", "/verify?id=A//B"]) expect(safeReturnTo(fine)).toBe(fine);
  expect(withReturnTo("/login", "/exams/abc")).toBe("/login?returnTo=%2Fexams%2Fabc");
  expect(withReturnTo("/onboarding?as=student", "/exams/abc")).toBe("/onboarding?as=student&returnTo=%2Fexams%2Fabc");
  expect(withReturnTo("/login", "/login")).toBe("/login");
});
