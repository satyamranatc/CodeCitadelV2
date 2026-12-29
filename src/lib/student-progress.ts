import { pageUrl } from "@/components/teacher-picker";

export interface StudentProgressRow {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  photo?: string;
  classId: string;
  className: string;
  classIds: string[];
  teacherIds: string[];
  seconds: number;
  days: number;
  solved: number;
  week: number;
  stage: string;
  designs: number;
  last: string | null;
  quiet: boolean;
}

export interface ProgressClassOption {
  id: string;
  name: string;
  teacherId: string;
}

export interface ProgressTeacherOption {
  id: string;
  name: string;
  photo?: string;
}

export type ActivityFilter = "all" | "active" | "quiet" | "not_started";
export type ProgressSort = "attention" | "solved" | "week" | "coding" | "recent" | "name";
export type ProgressViewMode = "cards" | "list";

export interface ProgressFilterState {
  q: string;
  teacher: string;
  cls: string;
  status: ActivityFilter;
  stage: string;
  sort: ProgressSort;
  view: ProgressViewMode;
}

export interface IndexedStudentRow extends StudentProgressRow {
  /** Pre-normalized search string built once so keystroke filtering is O(N) with zero regex compilation. */
  searchText: string;
  notStarted: boolean;
}

export const NO_STAGE = "__none__";

export const SORT_OPTIONS: { value: ProgressSort; label: string }[] = [
  { value: "attention", label: "Needs attention" },
  { value: "week", label: "Most active this week" },
  { value: "solved", label: "Most solved overall" },
  { value: "coding", label: "Most coding time" },
  { value: "recent", label: "Recently active" },
  { value: "name", label: "Name (A–Z)" },
];

const VALID_STATUS = new Set<ActivityFilter>(["all", "active", "quiet", "not_started"]);
const VALID_SORT = new Set<ProgressSort>(SORT_OPTIONS.map((o) => o.value));

export function indexStudentRows(rows: StudentProgressRow[]): IndexedStudentRow[] {
  return rows.map((r) => ({
    ...r,
    searchText: `${r.name} ${r.rollNumber} ${r.email} ${r.className} ${r.stage}`.toLowerCase(),
    notStarted: r.solved === 0 && r.seconds === 0 && r.designs === 0,
  }));
}

export function tokenizeQuery(q: string): string[] {
  return q.trim().toLowerCase().split(/\s+/).filter(Boolean);
}

/** Filters rows by scope (teacher, class, search query, stage) — optionally skipping status so status pill counts stay live. */
export function matchStudents(
  rows: IndexedStudentRow[],
  state: Pick<ProgressFilterState, "q" | "teacher" | "cls" | "status" | "stage">,
  opts?: { skipStatus?: boolean; skipStage?: boolean },
): IndexedStudentRow[] {
  const tokens = tokenizeQuery(state.q);
  const { teacher, cls, status, stage } = state;
  const skipStatus = opts?.skipStatus ?? false;
  const skipStage = opts?.skipStage ?? false;

  const out: IndexedStudentRow[] = [];
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    if (teacher && !r.teacherIds.includes(teacher)) continue;
    if (cls && !r.classIds.includes(cls)) continue;
    if (!skipStage && stage) {
      if (stage === NO_STAGE ? r.stage !== "" : r.stage !== stage) continue;
    }
    if (!skipStatus) {
      if (status === "quiet" && !r.quiet) continue;
      if (status === "active" && r.quiet) continue;
      if (status === "not_started" && !r.notStarted) continue;
    }
    if (tokens.length > 0) {
      let ok = true;
      for (let t = 0; t < tokens.length; t++) {
        if (!r.searchText.includes(tokens[t]!)) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
    }
    out.push(r);
  }
  return out;
}

export function sortStudents(rows: IndexedStudentRow[], sort: ProgressSort): IndexedStudentRow[] {
  const copy = rows.slice();
  copy.sort((a, b) => {
    switch (sort) {
      case "solved":
        return b.solved - a.solved || b.week - a.week || a.name.localeCompare(b.name);
      case "week":
        return b.week - a.week || b.seconds - a.seconds || b.solved - a.solved || a.name.localeCompare(b.name);
      case "coding":
        return b.seconds - a.seconds || b.days - a.days || a.name.localeCompare(b.name);
      case "recent": {
        const la = a.last ?? "";
        const lb = b.last ?? "";
        return lb.localeCompare(la) || b.week - a.week || a.name.localeCompare(b.name);
      }
      case "name":
        return a.name.localeCompare(b.name);
      case "attention":
      default:
        return Number(b.quiet) - Number(a.quiet) || a.week - b.week || a.name.localeCompare(b.name);
    }
  });
  return copy;
}

export function filterAndSortStudents(rows: IndexedStudentRow[], state: ProgressFilterState): IndexedStudentRow[] {
  return sortStudents(matchStudents(rows, state), state.sort);
}

export interface StudentProgressSummary {
  total: number;
  active: number;
  quiet: number;
  notStarted: number;
  weekSolved: number;
  totalSeconds: number;
}

export function summarizeStudents(rows: Pick<IndexedStudentRow, "quiet" | "notStarted" | "week" | "seconds">[]): StudentProgressSummary {
  let quiet = 0;
  let notStarted = 0;
  let weekSolved = 0;
  let totalSeconds = 0;
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]!;
    if (r.quiet) quiet++;
    if (r.notStarted) notStarted++;
    weekSolved += r.week;
    totalSeconds += r.seconds;
  }
  return {
    total: rows.length,
    active: rows.length - quiet,
    quiet,
    notStarted,
    weekSolved,
    totalSeconds,
  };
}

export function forcesListView(state: Pick<ProgressFilterState, "q" | "cls" | "status" | "stage" | "sort">): boolean {
  return Boolean(state.q.trim() || state.cls || state.status !== "all" || state.stage || state.sort !== "attention");
}

export function hasAnyFilter(state: Pick<ProgressFilterState, "q" | "teacher" | "cls" | "status" | "stage" | "sort">): boolean {
  return Boolean(state.q.trim() || state.teacher || state.cls || state.status !== "all" || state.stage || state.sort !== "attention");
}

export function parseProgressParams(
  sp: Record<string, string | string[] | undefined>,
  looks: boolean,
  teacherIds: Set<string>,
  classes: ProgressClassOption[],
): ProgressFilterState {
  const str = (k: string) => (typeof sp[k] === "string" ? sp[k] : "");
  const rawTeacher = str("teacher");
  const teacher = looks && teacherIds.has(rawTeacher) ? rawTeacher : "";
  const rawCls = str("class");
  const validClasses = teacher ? classes.filter((c) => c.teacherId === teacher) : classes;
  const cls = validClasses.some((c) => c.id === rawCls) ? rawCls : "";

  const rawShow = str("show");
  const status: ActivityFilter = VALID_STATUS.has(rawShow as ActivityFilter) ? (rawShow as ActivityFilter) : "all";
  const q = str("q").slice(0, 80);
  const stage = str("stage").slice(0, 80);
  const rawSort = str("sort");
  const sort: ProgressSort = VALID_SORT.has(rawSort as ProgressSort) ? (rawSort as ProgressSort) : "attention";

  const forcedList = forcesListView({ q, cls, status, stage, sort }) || rawShow === "all";
  const view: ProgressViewMode = looks && !forcedList ? "cards" : "list";
  return { q, teacher, cls, status, stage, sort, view };
}

export function progressUrl(state: ProgressFilterState, looks: boolean): string {
  const show =
    state.status !== "all"
      ? state.status
      : looks && !state.cls && state.view === "list"
        ? "all"
        : "";
  return pageUrl("/students", {
    teacher: state.teacher,
    class: state.cls,
    show,
    q: state.q.trim(),
    stage: state.stage,
    sort: state.sort !== "attention" ? state.sort : "",
  });
}
