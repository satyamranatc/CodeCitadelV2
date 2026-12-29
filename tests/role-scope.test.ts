import { expect, test } from "vitest";
import { classScope, roleAllowed, seesInstitute } from "@/lib/rbac";

const who = (role: "admin" | "management" | "management_plus" | "teacher" | "student" | "tester" | "fellowship") => ({ id: "me", role });
test("only The Architect and management list every class", () => {
  expect(classScope(who("admin"))).toEqual({}); expect(classScope(who("management"))).toEqual({}); expect(classScope(who("management_plus"))).toEqual({});
  expect(classScope(who("teacher"))).toEqual({ teacherId: "me" });
});
test("whoever is not staff only ever gets classes they joined", () => {
  for (const r of ["student", "tester", "fellowship"] as const) { expect(classScope(who(r))).toEqual({ students: "me" }); expect(seesInstitute(who(r))).toBe(false); }
});
test("the tester may do what a student may, and the fellowship may not", () => {
  expect(roleAllowed("tester", ["student"])).toBe(true); expect(roleAllowed("fellowship", ["student"])).toBe(false);
  expect(roleAllowed("tester", ["teacher", "admin"])).toBe(false); expect(roleAllowed("management", ["teacher", "admin"])).toBe(false); expect(roleAllowed("management_plus", ["management"])).toBe(true); expect(roleAllowed("management_plus", ["teacher", "admin"])).toBe(false); expect(roleAllowed("fellowship", [])).toBe(true);
});
