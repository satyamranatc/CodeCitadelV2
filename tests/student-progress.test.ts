import { describe, expect, it } from "vitest";
import {
  filterAndSortStudents,
  indexStudentRows,
  NO_STAGE,
  parseProgressParams,
  progressUrl,
  summarizeStudents,
  type ProgressClassOption,
  type ProgressFilterState,
  type StudentProgressRow,
} from "@/lib/student-progress";

const CLASSES: ProgressClassOption[] = [
  { id: "c1", name: "SQL — 6:15 PM", teacherId: "t1" },
  { id: "c2", name: "React — 2:30 PM", teacherId: "t1" },
  { id: "c3", name: "Core Java — 7:00 PM", teacherId: "t2" },
];

const ROWS: StudentProgressRow[] = [
  {
    id: "s1",
    name: "Asha Verma",
    email: "asha@example.com",
    rollNumber: "TPS-101",
    classId: "c1",
    className: "SQL — 6:15 PM, React — 2:30 PM",
    classIds: ["c1", "c2"],
    teacherIds: ["t1"],
    seconds: 3600,
    days: 12,
    solved: 45,
    week: 10,
    stage: "Functions",
    designs: 3,
    last: "2026-12-29",
    quiet: false,
  },
  {
    id: "s2",
    name: "Ravi Kumar",
    email: "ravi@example.com",
    rollNumber: "TPS-102",
    classId: "c1",
    className: "SQL — 6:15 PM",
    classIds: ["c1"],
    teacherIds: ["t1"],
    seconds: 900,
    days: 2,
    solved: 12,
    week: 0,
    stage: "Loops",
    designs: 1,
    last: "2026-12-10",
    quiet: true,
  },
  {
    id: "s3",
    name: "Neha Singh",
    email: "neha@example.com",
    rollNumber: "TPS-205",
    classId: "c3",
    className: "Core Java — 7:00 PM",
    classIds: ["c3"],
    teacherIds: ["t2"],
    seconds: 0,
    days: 0,
    solved: 0,
    week: 0,
    stage: "",
    designs: 0,
    last: null,
    quiet: true,
  },
  {
    id: "s4",
    name: "Kabir Patel",
    email: "kabir@example.com",
    rollNumber: "TPS-308",
    classId: "c2",
    className: "React — 2:30 PM",
    classIds: ["c2"],
    teacherIds: ["t1"],
    seconds: 7200,
    days: 20,
    solved: 30,
    week: 15,
    stage: "Arrays",
    designs: 5,
    last: "2026-12-30",
    quiet: false,
  },
];

const BASE: ProgressFilterState = {
  q: "",
  teacher: "",
  cls: "",
  status: "all",
  stage: "",
  sort: "attention",
  view: "list",
};

describe("student progress search, filter, and sort", () => {
  const indexed = indexStudentRows(ROWS);

  it("matches multi-token queries across name, roll number, email, class, and stage", () => {
    expect(filterAndSortStudents(indexed, { ...BASE, q: "tps-102" }).map((r) => r.id)).toEqual(["s2"]);
    expect(filterAndSortStudents(indexed, { ...BASE, q: "asha react" }).map((r) => r.id)).toEqual(["s1"]);
    expect(filterAndSortStudents(indexed, { ...BASE, q: "neha@example" }).map((r) => r.id)).toEqual(["s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, q: "functions" }).map((r) => r.id)).toEqual(["s1"]);
    expect(filterAndSortStudents(indexed, { ...BASE, q: "sql loops" }).map((r) => r.id)).toEqual(["s2"]);
  });

  it("filters accurately by teacher, class, activity status, and workbook stage", () => {
    expect(filterAndSortStudents(indexed, { ...BASE, teacher: "t2" }).map((r) => r.id)).toEqual(["s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, cls: "c1" }).map((r) => r.id)).toEqual(["s2", "s1"]);
    expect(filterAndSortStudents(indexed, { ...BASE, status: "active" }).map((r) => r.id)).toEqual(["s1", "s4"]);
    expect(filterAndSortStudents(indexed, { ...BASE, status: "quiet" }).map((r) => r.id)).toEqual(["s3", "s2"]);
    expect(filterAndSortStudents(indexed, { ...BASE, status: "not_started" }).map((r) => r.id)).toEqual(["s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, stage: NO_STAGE }).map((r) => r.id)).toEqual(["s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, stage: "Arrays" }).map((r) => r.id)).toEqual(["s4"]);
  });

  it("sorts consistently across all sort modes", () => {
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "attention" }).map((r) => r.id)).toEqual(["s3", "s2", "s1", "s4"]);
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "solved" }).map((r) => r.id)).toEqual(["s1", "s4", "s2", "s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "week" }).map((r) => r.id)).toEqual(["s4", "s1", "s2", "s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "coding" }).map((r) => r.id)).toEqual(["s4", "s1", "s2", "s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "recent" }).map((r) => r.id)).toEqual(["s4", "s1", "s2", "s3"]);
    expect(filterAndSortStudents(indexed, { ...BASE, sort: "name" }).map((r) => r.id)).toEqual(["s1", "s4", "s3", "s2"]);
  });

  it("computes live cohort summary metrics", () => {
    expect(summarizeStudents(indexed)).toEqual({
      total: 4,
      active: 2,
      quiet: 2,
      notStarted: 1,
      weekSolved: 25,
      totalSeconds: 11700,
    });
  });

  it("parses and serializes URL params while keeping backward compatibility", () => {
    const teachers = new Set(["t1", "t2"]);
    const mgmtDefault = parseProgressParams({}, true, teachers, CLASSES);
    expect(mgmtDefault.view).toBe("cards");

    const mgmtQuiet = parseProgressParams({ teacher: "t1", show: "quiet", q: "ravi", sort: "coding" }, true, teachers, CLASSES);
    expect(mgmtQuiet).toEqual({
      q: "ravi",
      teacher: "t1",
      cls: "",
      status: "quiet",
      stage: "",
      sort: "coding",
      view: "list",
    });
    expect(progressUrl(mgmtQuiet, true)).toBe("/students?teacher=t1&show=quiet&q=ravi&sort=coding");

    // A class belonging to another teacher is discarded when teacher=t2 is selected.
    const mismatch = parseProgressParams({ teacher: "t2", class: "c1" }, true, teachers, CLASSES);
    expect(mismatch.cls).toBe("");
    expect(mismatch.view).toBe("cards");
  });
});
