"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { colorOf } from "@/components/cover";
import { ArrowRight, ChevronRight, Search, X } from "@/components/icons";
import Link from "@/components/link";
import { Avatar, Badge, Button, cx, Empty, FIRST, LinkButton, List, Meter, Panel, Row, TableWrap, td, th } from "@/components/ui";
import { fmtDay, plural } from "@/lib/format";
import { shiftDay, spent } from "@/lib/labs";
import {
  filterAndSortStudents,
  forcesListView,
  hasAnyFilter,
  indexStudentRows,
  matchStudents,
  NO_STAGE,
  progressUrl,
  SORT_OPTIONS,
  summarizeStudents,
  type ActivityFilter,
  type ProgressClassOption,
  type ProgressFilterState,
  type ProgressSort,
  type ProgressTeacherOption,
  type StudentProgressRow,
} from "@/lib/student-progress";

interface Props {
  rows: StudentProgressRow[];
  classes: ProgressClassOption[];
  teachers: ProgressTeacherOption[];
  initial: ProgressFilterState;
  looks: boolean;
  helps: boolean;
  today: string;
}

function ShareBar({ label, value }: { label: string; value: number | null }) {
  return (
    <div>
      <p className="mb-1.5 flex justify-between gap-3 text-sm">
        <span className="text-muted">{label}</span>
        <span className="num font-semibold">{value === null ? <span className="font-normal text-muted">None yet</span> : `${value}%`}</span>
      </p>
      <Meter value={value ?? 0} label={`${label}: ${value === null ? "none yet" : `${value}%`}`} />
    </div>
  );
}

export function StudentProgressView({ rows, classes, teachers, initial, looks, helps, today }: Props) {
  const [state, setState] = useState<ProgressFilterState>(initial);
  const [limit, setLimit] = useState<number>(FIRST);
  const inputRef = useRef<HTMLInputElement>(null);

  // Pre-index lowercase search strings once so filtering stays instant even for 400+ students.
  const indexed = useMemo(() => indexStudentRows(rows), [rows]);
  const deferredQ = useDeferredValue(state.q);
  const isStale = deferredQ !== state.q;

  const effectiveState = useMemo<ProgressFilterState>(() => ({ ...state, q: deferredQ }), [state, deferredQ]);
  const showingCards = looks && state.view === "cards" && !forcesListView(state);

  // Sync URL query params quietly without triggering unnecessary server round-trips.
  useEffect(() => {
    const next = progressUrl(effectiveState, looks);
    const current = window.location.pathname + window.location.search;
    if (next !== current) {
      window.history.replaceState(null, "", next);
    }
  }, [effectiveState, looks]);

  // Press `/` anywhere (outside inputs) to jump straight to the student search box.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (e.target as HTMLElement | null)?.isContentEditable) return;
      e.preventDefault();
      inputRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const update = (patch: Partial<ProgressFilterState>) => {
    setLimit(FIRST);
    setState((prev) => {
      const next: ProgressFilterState = { ...prev, ...patch };
      if (forcesListView(next)) next.view = "list";
      return next;
    });
  };

  // Classes scoped to selected teacher (for Management/Architect).
  const visibleClasses = useMemo(
    () => (state.teacher ? classes.filter((c) => c.teacherId === state.teacher) : classes),
    [classes, state.teacher],
  );

  // Student counts per class (for clear dropdown labels).
  const classCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const r of indexed) {
      for (const cid of r.classIds) map.set(cid, (map.get(cid) ?? 0) + 1);
    }
    return map;
  }, [indexed]);

  // Rows matching teacher + class + search + stage (ignoring status) so status pill counts update live.
  const statusBase = useMemo(
    () => matchStudents(indexed, effectiveState, { skipStatus: true }),
    [indexed, effectiveState],
  );
  const statusCounts = useMemo(() => summarizeStudents(statusBase), [statusBase]);

  // Available workbook stages in the current teacher + class scope.
  const stageOptions = useMemo(() => {
    const scope = matchStudents(indexed, { ...effectiveState, q: "", status: "all", stage: "" }, { skipStatus: true, skipStage: true });
    const counts = new Map<string, number>();
    let none = 0;
    for (const r of scope) {
      if (!r.stage) none++;
      else counts.set(r.stage, (counts.get(r.stage) ?? 0) + 1);
    }
    return {
      none,
      stages: [...counts.entries()].sort((a, b) => a[0].localeCompare(b[0])),
    };
  }, [indexed, effectiveState]);

  // Final filtered & sorted student rows.
  const filtered = useMemo(() => filterAndSortStudents(indexed, effectiveState), [indexed, effectiveState]);
  const shown = useMemo(() => filtered.slice(0, limit), [filtered, limit]);

  // Live summary stats for the active scope/filter.
  const summary = useMemo(() => summarizeStudents(filtered), [filtered]);
  const scopeTotal = useMemo(
    () =>
      state.teacher || state.cls
        ? matchStudents(indexed, { q: "", teacher: state.teacher, cls: state.cls, status: "all", stage: "" }, { skipStatus: true, skipStage: true }).length
        : indexed.length,
    [indexed, state.teacher, state.cls],
  );

  // Cards for Management / Architect ("By teacher" or "By class").
  const places = useMemo(() => {
    if (!showingCards) return [];
    const summarizeIds = (ids: Set<string>) => {
      let students = 0;
      let busy = 0;
      let solved = 0;
      for (const r of indexed) {
        if (!r.classIds.some((c) => ids.has(c))) continue;
        students++;
        if (!r.quiet) busy++;
        solved += r.week;
      }
      return { students, busy, percent: students ? Math.round((busy / students) * 100) : null, solved };
    };
    const items = state.teacher
      ? visibleClasses.map((c) => ({
          id: c.id,
          name: c.name,
          photo: undefined as string | undefined,
          about: "",
          onOpen: () => update({ cls: c.id, view: "list" }),
          ...summarizeIds(new Set([c.id])),
        }))
      : teachers.map((t) => {
          const own = classes.filter((c) => c.teacherId === t.id);
          return {
            id: t.id,
            name: t.name,
            photo: t.photo,
            about: `${plural(own.length, "class", "classes")}, `,
            onOpen: () => update({ teacher: t.id, cls: "", view: "cards" }),
            ...summarizeIds(new Set(own.map((c) => c.id))),
          };
        });
    return items.sort((a, b) => (a.percent ?? 101) - (b.percent ?? 101) || a.name.localeCompare(b.name));
  }, [showingCards, indexed, state.teacher, visibleClasses, teachers, classes]);

  const yesterday = useMemo(() => shiftDay(today, -1), [today]);
  const when = (d: string | null) => (!d ? "Not yet" : d === today ? "Today" : d === yesterday ? "Yesterday" : fmtDay(d));

  const currentTeacher = teachers.find((t) => t.id === state.teacher);
  const currentClass = classes.find((c) => c.id === state.cls);
  const filteredActive = hasAnyFilter(state);
  const isFilteredSubset = filtered.length !== indexed.length;

  const clearAll = () => {
    setLimit(FIRST);
    setState({
      q: "",
      teacher: "",
      cls: "",
      status: "all",
      stage: "",
      sort: "attention",
      view: looks ? "cards" : "list",
    });
  };

  const facts: [string, string | number][] = [
    ["Practised this week", `${summary.active} of ${summary.total}`],
    ["Questions solved this week", summary.weekSolved],
    ["Coding time in 30 days", spent(summary.totalSeconds)],
  ];

  const statusTabs: { id: ActivityFilter; label: string; count: number; warn?: boolean }[] = [
    { id: "all", label: "Everyone", count: statusCounts.total },
    { id: "active", label: "Active this week", count: statusCounts.active },
    { id: "quiet", label: "Quiet this week", count: statusCounts.quiet, warn: statusCounts.quiet > 0 },
    ...(statusCounts.notStarted > 0 || state.status === "not_started"
      ? [{ id: "not_started" as const, label: "Not started", count: statusCounts.notStarted }]
      : []),
  ];

  const activeChips: { key: string; label: string; onClear: () => void }[] = [];
  if (state.q.trim()) activeChips.push({ key: "q", label: `Search: “${state.q.trim()}”`, onClear: () => update({ q: "" }) });
  if (currentTeacher) activeChips.push({ key: "teacher", label: `Teacher: ${currentTeacher.name}`, onClear: () => update({ teacher: "", cls: "" }) });
  if (currentClass) activeChips.push({ key: "cls", label: `Class: ${currentClass.name}`, onClear: () => update({ cls: "" }) });
  if (state.status !== "all") {
    const label = statusTabs.find((s) => s.id === state.status)?.label ?? state.status;
    activeChips.push({ key: "status", label: `Status: ${label}`, onClear: () => update({ status: "all" }) });
  }
  if (state.stage) {
    activeChips.push({ key: "stage", label: `Stage: ${state.stage === NO_STAGE ? "Not started" : state.stage}`, onClear: () => update({ stage: "" }) });
  }
  if (state.sort !== "attention") {
    const label = SORT_OPTIONS.find((s) => s.value === state.sort)?.label ?? state.sort;
    activeChips.push({ key: "sort", label: `Sort: ${label}`, onClear: () => update({ sort: "attention" }) });
  }

  return (
    <>
      {currentTeacher && (
        <nav aria-label="Where you are" className="mb-5">
          <ol className="flex flex-wrap items-center gap-x-1.5 text-sm">
            <li className="flex items-center gap-1.5">
              <button type="button" onClick={() => update({ teacher: "", cls: "", view: "cards" })} className="inline-flex min-h-9 items-center font-medium text-brand-strong hover:underline">
                All teachers
              </button>
            </li>
            <li className="flex min-w-0 items-center gap-1.5">
              <ChevronRight aria-hidden className="size-4 shrink-0 text-line-strong" />
              {currentClass ? (
                <button type="button" onClick={() => update({ cls: "", view: "cards" })} className="inline-flex min-h-9 items-center font-medium text-brand-strong hover:underline">
                  {currentTeacher.name}
                </button>
              ) : (
                <span aria-current="page" className="min-w-0 font-semibold wrap-anywhere">{currentTeacher.name}</span>
              )}
            </li>
            {currentClass && (
              <li className="flex min-w-0 items-center gap-1.5">
                <ChevronRight aria-hidden className="size-4 shrink-0 text-line-strong" />
                <span aria-current="page" className="min-w-0 font-semibold wrap-anywhere">{currentClass.name}</span>
              </li>
            )}
          </ol>
        </nav>
      )}

      {/* Cohort KPI summary */}
      <Panel className="mb-5 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-4 empty:hidden">
          {isFilteredSubset && (
            <p className="text-xs font-medium text-muted">
              Showing stats for <span className="num font-semibold text-ink">{filtered.length}</span> of{" "}
              <span className="num">{indexed.length}</span> students
            </p>
          )}
        </div>
        <dl className="grid grid-cols-1 gap-5 sm:grid-cols-3">
          {facts.map(([k, v]) => (
            <div key={k} className="flex flex-col-reverse">
              <dt className="text-muted">{k}</dt>
              <dd className="num text-2xl font-semibold [font-stretch:112%]">{v}</dd>
            </div>
          ))}
        </dl>
      </Panel>

      {/* Optimized Search & Filter Panel */}
      <Panel className="mb-5 p-4 sm:p-5">
        <div className="flex flex-col gap-3.5">
          {/* Search row + View switch */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4.5 -translate-y-1/2 text-muted" />
              <input
                ref={inputRef}
                type="search"
                value={state.q}
                maxLength={80}
                onChange={(e) => update({ q: e.target.value })}
                onKeyDown={(e) => {
                  if (e.key === "Escape" && state.q) {
                    e.preventDefault();
                    update({ q: "" });
                  }
                }}
                aria-label="Search students by name, roll number, email, class or stage"
                placeholder="Search student name, roll no., email, class or stage..."
                className="field w-full pr-16 pl-10"
              />
              {state.q ? (
                <button
                  type="button"
                  onClick={() => {
                    update({ q: "" });
                    inputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink"
                >
                  <X className="size-4" />
                </button>
              ) : (
                <kbd className="pointer-events-none absolute top-1/2 right-3 hidden -translate-y-1/2 rounded-md border border-line bg-sunken px-1.5 py-0.5 font-mono text-[11px] text-muted sm:inline-block">
                  /
                </kbd>
              )}
            </div>

            {looks && !state.cls && (
              <div role="group" aria-label="View mode" className="inline-flex shrink-0 self-start rounded-xl border border-line bg-sunken p-1 sm:self-auto">
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, q: "", status: "all", stage: "", sort: "attention", view: "cards" }))}
                  className={cx(
                    "min-h-9 rounded-lg px-3 text-sm font-medium transition-colors",
                    showingCards ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
                  )}
                >
                  {state.teacher ? "By class" : "By teacher"}
                </button>
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, view: "list" }))}
                  className={cx(
                    "min-h-9 rounded-lg px-3 text-sm font-medium transition-colors",
                    !showingCards ? "bg-surface text-ink shadow-xs" : "text-muted hover:text-ink",
                  )}
                >
                  Student list
                </button>
              </div>
            )}
          </div>

          {/* Filter controls: Teacher, Class, Stage, Sort */}
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {looks && teachers.length > 1 && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted">Teacher</span>
                <select
                  aria-label="Filter by teacher"
                  value={state.teacher}
                  onChange={(e) => update({ teacher: e.target.value, cls: "" })}
                  className="field"
                >
                  <option value="">All teachers ({teachers.length})</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {visibleClasses.length > 1 && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted">Class</span>
                <select
                  aria-label="Filter by class"
                  value={state.cls}
                  onChange={(e) => update({ cls: e.target.value })}
                  className="field"
                >
                  <option value="">All classes ({visibleClasses.length})</option>
                  {visibleClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({classCounts.get(c.id) ?? 0})
                    </option>
                  ))}
                </select>
              </label>
            )}

            {(stageOptions.stages.length > 0 || state.stage) && (
              <label className="flex flex-col gap-1">
                <span className="text-xs font-medium text-muted">Workbook stage</span>
                <select
                  aria-label="Filter by workbook stage"
                  value={state.stage}
                  onChange={(e) => update({ stage: e.target.value })}
                  className="field"
                >
                  <option value="">All stages</option>
                  {stageOptions.none > 0 && <option value={NO_STAGE}>Not started ({stageOptions.none})</option>}
                  {stageOptions.stages.map(([stage, count]) => (
                    <option key={stage} value={stage}>
                      {stage} ({count})
                    </option>
                  ))}
                </select>
              </label>
            )}

            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-muted">Sort by</span>
              <select
                aria-label="Sort students"
                value={state.sort}
                onChange={(e) => update({ sort: e.target.value as ProgressSort })}
                className="field"
              >
                {SORT_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Activity status pills + live result count */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line/70 pt-3">
            <div role="group" aria-label="Activity status" className="flex flex-wrap items-center gap-1.5">
              {statusTabs.map((tab) => {
                const on = !showingCards && state.status === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => update({ status: tab.id, view: "list" })}
                    aria-pressed={on}
                    className={cx(
                      "inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-colors",
                      on
                        ? "border-brand bg-brand-soft text-brand-strong"
                        : "border-line bg-surface text-ink hover:bg-sunken",
                    )}
                  >
                    {tab.warn && <span aria-hidden className="size-1.5 rounded-full bg-warn" />}
                    <span>{tab.label}</span>
                    <span className={cx("num text-xs", on ? "text-brand-strong/80" : "text-muted")}>{tab.count}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-3 text-sm text-muted">
              <span className={cx("num transition-opacity", isStale && "opacity-60")}>
                {showingCards
                  ? `${plural(places.length, state.teacher ? "class" : "teacher", state.teacher ? "classes" : "teachers")}`
                  : filtered.length === scopeTotal
                    ? plural(filtered.length, "student")
                    : `${filtered.length} of ${plural(scopeTotal, "student")}`}
              </span>
              {filteredActive && (
                <button
                  type="button"
                  onClick={clearAll}
                  className="tap font-medium text-brand-strong hover:underline"
                >
                  Reset
                </button>
              )}
            </div>
          </div>

          {/* Removable active filter chips */}
          {activeChips.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {activeChips.map((chip) => (
                <span
                  key={chip.key}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-sunken py-1 pr-1.5 pl-2.5 text-xs font-medium text-ink"
                >
                  <span>{chip.label}</span>
                  <button
                    type="button"
                    onClick={chip.onClear}
                    aria-label={`Remove ${chip.label}`}
                    className="grid size-4.5 place-items-center rounded-full text-muted transition-colors hover:bg-surface hover:text-ink"
                  >
                    <X className="size-3" />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      </Panel>

      {/* Main Content: Cards overview (Management) OR Student Table/List */}
      {showingCards ? (
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {places.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                onClick={p.onOpen}
                className="group flex h-full w-full flex-col rounded-2xl border border-line bg-surface p-5 text-left transition-colors hover:bg-sunken"
              >
                <span className="flex w-full items-center gap-3">
                  {!state.teacher ? (
                    <Avatar name={p.name} photo={p.photo} className="size-12 text-base" />
                  ) : (
                    <span aria-hidden className="h-11 w-1.5 shrink-0 rounded-full" style={{ background: colorOf(p.id) }} />
                  )}
                  <span className="min-w-0 flex-1 leading-snug">
                    <span className="block font-semibold break-words">{p.name}</span>
                    <span className="num block text-sm text-muted">{p.about + plural(p.students, "student")}</span>
                  </span>
                  <ArrowRight aria-hidden className="size-5 shrink-0 text-brand-strong transition-transform group-hover:translate-x-1" />
                </span>
                <div className="mt-5 w-full space-y-3.5">
                  <ShareBar label="Practised this week" value={p.percent} />
                </div>
                <span className="num mt-auto block pt-4 text-sm text-muted">{`${plural(p.solved, "question")} solved this week`}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : !filtered.length ? (
        <Empty
          title={
            state.q.trim()
              ? "No matching students"
              : state.status === "quiet"
                ? "Everyone practised this week"
                : state.status === "not_started"
                  ? "Everyone has started"
                  : "No students match these filters"
          }
          action={
            filteredActive && (
              <Button variant="secondary" onClick={clearAll}>
                Clear filters
              </Button>
            )
          }
        >
          {state.q.trim()
            ? "Try a different name, roll number, email, or clear a filter."
            : "Adjust your filters to see more students."}
        </Empty>
      ) : (
        <>
          <List className="sm:hidden">
            {shown.map((r) => (
              <Row
                key={r.id}
                href={`/classes/${state.cls || r.classId}/people/${r.id}`}
                lead={<Avatar name={r.name} photo={r.photo} />}
                title={r.name}
                sub={`${r.rollNumber ? `${r.rollNumber} · ` : ""}${plural(r.solved, "question")} solved, ${r.seconds ? spent(r.seconds) : "no"} coding`}
                end={<span className={cx("text-sm", r.quiet ? "text-warn" : "text-muted")}>{when(r.last)}</span>}
              />
            ))}
          </List>

          <div className="max-sm:hidden">
            <TableWrap pin>
              <thead>
                <tr>
                  {(
                    [
                      ["Student", "name"],
                      ["Last practised", "recent"],
                      ["Solved", "solved"],
                      ["This week", "week"],
                      ["Reached", null],
                      ["Designs", null],
                      ["Coding time", "coding"],
                      ["Days coded", null],
                    ] as [string, ProgressSort | null][]
                  ).map(([label, sortKey]) => (
                    <th key={label} className={th}>
                      {sortKey ? (
                        <button
                          type="button"
                          onClick={() => update({ sort: sortKey })}
                          className={cx(
                            "tap inline-flex items-center gap-1 transition-colors hover:text-ink",
                            state.sort === sortKey && "font-semibold text-brand-strong",
                          )}
                        >
                          {label}
                        </button>
                      ) : (
                        label
                      )}
                    </th>
                  ))}
                  {helps && (
                    <th className={th}>
                      <span className="sr-only">Share</span>
                    </th>
                  )}
                </tr>
              </thead>
              <tbody className={cx("transition-opacity", isStale && "opacity-70")}>
                {shown.map((r) => (
                  <tr key={r.id}>
                    <th scope="row" className={`${td} text-left font-medium`}>
                      <Link
                        href={`/classes/${state.cls || r.classId}/people/${r.id}`}
                        className="flex min-h-11 items-center gap-3 hover:text-brand-strong"
                      >
                        <Avatar name={r.name} photo={r.photo} className="size-9 text-sm" />
                        <span className="min-w-0 leading-tight">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <span>{r.name}</span>
                            {r.rollNumber && <span className="num text-xs font-normal text-muted">{r.rollNumber}</span>}
                          </span>
                          {!state.cls && visibleClasses.length > 1 && (
                            <span className="block truncate text-sm font-normal text-muted">{r.className}</span>
                          )}
                        </span>
                      </Link>
                    </th>
                    <td className={`${td} whitespace-nowrap`}>
                      {r.quiet ? <Badge tone="warn">{when(r.last)}</Badge> : when(r.last)}
                    </td>
                    <td className={`${td} num font-semibold`}>{r.solved}</td>
                    <td className={`${td} num`}>{r.week}</td>
                    <td className={td}>{r.stage || <span className="text-muted">Not started</span>}</td>
                    <td className={`${td} num`}>{r.designs}</td>
                    <td className={`${td} num whitespace-nowrap`}>
                      {r.seconds ? spent(r.seconds) : <span className="text-muted">None</span>}
                    </td>
                    <td className={`${td} num whitespace-nowrap`}>{r.days} of 30</td>
                    {helps && (
                      <td className={td}>
                        <LinkButton size="sm" variant="quiet" href={`/share?to=${r.id}`} aria-label={`Share something with ${r.name}`}>
                          Share
                        </LinkButton>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          </div>

          {shown.length < filtered.length && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
              <Button variant="secondary" onClick={() => setLimit((n) => n + FIRST)}>
                Show {Math.min(FIRST, filtered.length - shown.length)} more ({filtered.length - shown.length} left)
              </Button>
              {filtered.length - shown.length > FIRST && (
                <Button variant="quiet" onClick={() => setLimit(filtered.length)}>
                  Show all {filtered.length}
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </>
  );
}
