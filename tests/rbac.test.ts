import { describe, expect, test } from "vitest";
import {
  can,
  canAll,
  canAny,
  effectivePermissions,
  hasMinRole,
  isFellowshipRole,
  isLearnerRole,
  isManagementRole,
  isStaffRole,
  PERMISSIONS,
  roleLabel,
} from "@/lib/rbac";

describe("CodeCitadel 4-role RBAC", () => {
  test("branded role labels and hierarchy ranks", () => {
    expect(roleLabel("admin", "full")).toBe("The Architect");
    expect(roleLabel("management", "full")).toBe("The Prime Step Management");
    expect(roleLabel("management", "short")).toBe("Management");
    expect(roleLabel("management_plus", "full")).toBe("ManagementPlus");
    expect(roleLabel("management_plus", "short")).toBe("ManagementPlus");
    expect(roleLabel("teacher", "full")).toBe("The Educator");
    expect(roleLabel("student", "full")).toBe("The Learner");
    expect(roleLabel("tester", "full")).toBe("The Tester");
    expect(roleLabel("fellowship", "full")).toBe("The Fellowship");
    expect(roleLabel("fellowship", "short")).toBe("Fellowship");
    expect(roleLabel(null)).toBe("Not finished");

    expect(hasMinRole("admin", "management_plus")).toBe(true);
    expect(hasMinRole("management_plus", "management")).toBe(true);
    expect(hasMinRole("management", "management_plus")).toBe(false);
    expect(hasMinRole("admin", "management")).toBe(true);
    expect(hasMinRole("management", "teacher")).toBe(true);
    expect(hasMinRole("teacher", "student")).toBe(true);
    expect(hasMinRole("teacher", "management")).toBe(false);
    expect(hasMinRole("student", "teacher")).toBe(false);

    expect(isStaffRole("admin")).toBe(true);
    expect(isStaffRole("management_plus")).toBe(true);
    expect(isStaffRole("management")).toBe(true);
    expect(isManagementRole("management")).toBe(true);
    expect(isManagementRole("management_plus")).toBe(true);
    expect(isManagementRole("admin")).toBe(false);
    expect(isManagementRole("teacher")).toBe(false);
    expect(isStaffRole("teacher")).toBe(true);
    expect(isStaffRole("student")).toBe(false);
    expect(isStaffRole("tester")).toBe(false);
    expect(isLearnerRole("student")).toBe(true);
    expect(isLearnerRole("tester")).toBe(true);
    expect(isLearnerRole("fellowship")).toBe(false);
    expect(isStaffRole("fellowship")).toBe(false);
    expect(isFellowshipRole("fellowship")).toBe(true);
    expect(isFellowshipRole("student")).toBe(false);
    expect(isLearnerRole("teacher")).toBe(false);
    expect(isStaffRole(null)).toBe(false);
  });

  test("default permission matrix per role", () => {
    const fellowship = { role: "fellowship" as const };
    expect(effectivePermissions(fellowship)).toEqual([]);
    expect(can(fellowship, "classes:manage")).toBe(false);
    expect(can(fellowship, "exams:manage")).toBe(false);
    expect(can(fellowship, "courses:manage")).toBe(false);
    expect(can(fellowship, "announcements:official")).toBe(false);
    expect(can(fellowship, "users:manage")).toBe(false);

    const learner = { role: "student" as const };
    expect(effectivePermissions(learner)).toEqual([]);
    expect(can(learner, "exams:manage")).toBe(false);
    expect(can(learner, "announcements:official")).toBe(false);

    const educator = { role: "teacher" as const };
    expect(canAll(educator, ["classes:manage", "exams:manage", "reports:view:assigned", "announcements:class"])).toBe(true);
    expect(can(educator, "announcements:official")).toBe(false);
    expect(can(educator, "courses:manage")).toBe(false);
    expect(can(educator, "users:manage:limited")).toBe(false);

    const management = { role: "management" as const };
    expect(canAll(management, ["announcements:official", "reports:view:institute", "users:manage:limited", "classes:manage"])).toBe(true);
    expect(can(management, "exams:manage")).toBe(false);
    expect(can(management, "courses:manage")).toBe(false);
    expect(can(management, "permissions:manage")).toBe(false);

    const managementPlus = { role: "management_plus" as const };
    expect(canAll(managementPlus, ["announcements:official", "reports:view:institute", "users:manage:limited", "classes:manage"])).toBe(true);
    expect(can(managementPlus, "exams:manage")).toBe(false);
    expect(can(managementPlus, "permissions:manage")).toBe(false);

    const architect = { role: "admin" as const };
    for (const p of PERMISSIONS) expect(can(architect, p), p).toBe(true);
  });

  test("per-user grant and revoke overrides work, while The Architect cannot be revoked", () => {
    const expandedMgmt = {
      role: "management" as const,
      permissions: { grant: ["certificates:manage" as const], revoke: ["announcements:official" as const] },
    };
    expect(can(expandedMgmt, "certificates:manage")).toBe(true);
    expect(can(expandedMgmt, "announcements:official")).toBe(false);
    expect(canAny(expandedMgmt, ["courses:manage", "certificates:manage"])).toBe(true);
    expect(effectivePermissions(expandedMgmt)).toContain("certificates:manage");
    expect(effectivePermissions(expandedMgmt)).not.toContain("announcements:official");

    const architectWithRevoke = {
      role: "admin" as const,
      permissions: { revoke: ["permissions:manage" as const] },
    };
    expect(can(architectWithRevoke, "permissions:manage")).toBe(true);
    expect(effectivePermissions(architectWithRevoke)).toEqual([...PERMISSIONS]);
  });

  test("null/anonymous actors have no permissions", () => {
    expect(can(null, "classes:manage")).toBe(false);
    expect(can({ role: null }, "classes:manage")).toBe(false);
    expect(effectivePermissions(null)).toEqual([]);
  });
});

describe("no lock without a door", () => {
  test("asks for every permission somewhere", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const code = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((f) => /\.tsx?$/.test(f) && !f.endsWith("lib/rbac.ts")).map((f) => readFileSync(`src/${f}`, "utf8")).join("\n") + readFileSync("src/lib/rbac.ts", "utf8").split("export type Actor")[1];
    expect(PERMISSIONS.filter((p) => !code.includes(`"${p}"`))).toEqual([]);
  });
});
