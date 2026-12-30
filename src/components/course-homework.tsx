"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { toast } from "sonner";
import type { CourseOption, StudentCourseState } from "@/server/course-homework";
import { listAssignableCourses, saveClasswork } from "@/server/actions/classes";
import { Modal, useAction } from "./client";
import { Play } from "./icons";
import Link from "./link";
import { Avatar, Badge, Button, buttonClass, Check, Field, cx } from "./ui";

const LEVELS: Record<1 | 2 | 3, string> = { 1: "Beginner", 2: "Intermediate", 3: "Advanced" };

export interface CourseWorkValues {
  classworkId?: string;
  title: string;
  instructions: string;
  topic: string;
  points: number | null;
  dueAt: string;
  allowLate: boolean;
  status: "draft" | "published";
  courseId: string;
}

const BLANK_COURSE: CourseWorkValues = {
  title: "",
  instructions: "",
  topic: "",
  points: 100,
  dueAt: "",
  allowLate: true,
  status: "published",
  courseId: "",
};

export function CourseHomeworkModal({
  classId,
  topics,
  value,
  trigger,
}: {
  classId: string;
  topics: string[];
  value?: CourseWorkValues;
  trigger: ReactNode;
}) {
  const { pending, run } = useAction();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [courses, setCourses] = useState<CourseOption[] | null>(null);
  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState("");
  const [w, setW] = useState<CourseWorkValues>(value ?? BLANK_COURSE);
  const [autoTitle, setAutoTitle] = useState(!value);
  const loading = open && courses === null;

  const set = (p: Partial<CourseWorkValues>) => setW((x) => ({ ...x, ...p }));

  useEffect(() => {
    if (!open || courses !== null) return;
    let cancelled = false;
    listAssignableCourses().then((r) => {
      if (!cancelled) setCourses(r.ok && r.data ? r.data : []);
    });
    return () => {
      cancelled = true;
    };
  }, [open, courses]);

  const courseTopics = useMemo(
    () => [...new Set((courses ?? []).map((c) => c.topic).filter(Boolean))],
    [courses],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (courses ?? []).filter((c) => {
      if (topicFilter && c.topic !== topicFilter) return false;
      if (!q) return true;
      return `${c.title} ${c.topic} ${c.summary}`.toLowerCase().includes(q);
    });
  }, [courses, query, topicFilter]);

  const pickCourse = (c: CourseOption) => {
    set({
      courseId: c.id,
      ...(autoTitle || !w.title.trim() ? { title: `Finish course: ${c.title}` } : {}),
      ...(!w.topic ? { topic: c.topic } : {}),
    });
  };

  return (
    <Modal
      wide
      open={open}
      onOpenChange={setOpen}
      title={value ? "Edit course homework" : "Assign a course as homework"}
      trigger={trigger}
    >
      {(close) => {
        const save = (status: "draft" | "published") => {
          if (!w.courseId) return toast.error("Pick a course for students to finish.");
          if (!w.title.trim()) return toast.error("Enter a title for this homework.");
          run(
            () =>
              saveClasswork({
                id: classId,
                classworkId: w.classworkId,
                type: "assignment",
                title: w.title,
                instructions: w.instructions,
                topic: w.topic,
                links: [],
                points: w.points,
                dueAt: w.dueAt,
                allowLate: w.allowLate,
                status,
                practice: [],
                code: null,
                notebook: null,
                courseId: w.courseId,
              }),
            () => {
              close();
              if (!value) {
                setW(BLANK_COURSE);
                setAutoTitle(true);
              }
              router.refresh();
            },
          );
        };

        return (
          <form
            className="space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              save("published");
            }}
          >
            <div className="rounded-2xl border border-brand-pale/70 bg-brand-soft/50 px-4 py-3 text-sm text-ink">
              Pick a published course from <strong>Courses</strong>. Student progress is tracked automatically lesson-by-lesson, and full marks are awarded as soon as they finish 100% of the course.
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  className="field flex-1"
                  placeholder="Search published courses..."
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>

              {courseTopics.length > 1 && (
                <div className="flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTopicFilter("")}
                    className={cx(
                      "rounded-full border px-3 py-1 text-xs font-medium transition",
                      !topicFilter ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-muted hover:text-ink",
                    )}
                  >
                    All topics
                  </button>
                  {courseTopics.map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTopicFilter(t)}
                      className={cx(
                        "rounded-full border px-3 py-1 text-xs font-medium transition",
                        topicFilter === t ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface text-muted hover:text-ink",
                      )}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              )}

              {loading ? (
                <p className="rounded-xl bg-sunken p-4 text-sm text-muted">Loading published courses...</p>
              ) : filtered.length === 0 ? (
                <p className="rounded-xl bg-sunken p-4 text-sm text-muted">
                  {courses?.length ? "No courses match your search." : "No published courses are available yet. Publish a course under Courses first."}
                </p>
              ) : (
                <div className="grid grid-cols-1 max-h-64 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
                  {filtered.map((c) => {
                    const selected = w.courseId === c.id;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => pickCourse(c)}
                        className={cx(
                          "flex flex-col justify-between rounded-2xl border p-3.5 text-left transition active:scale-[0.99]",
                          selected
                            ? "border-brand bg-brand-soft/60 ring-1 ring-brand"
                            : "border-line bg-surface hover:border-brand/60",
                        )}
                      >
                        <div>
                          <div className="mb-1.5 flex items-center justify-between gap-2">
                            <span className="text-[11px] font-semibold text-muted">{c.topic}</span>
                            <span className="rounded-full bg-sunken px-2 py-0.5 text-[11px] font-medium text-ink/80">
                              {LEVELS[c.level]}
                            </span>
                          </div>
                          <p className="font-semibold text-ink">{c.title}</p>
                          {c.summary && <p className="mt-1 line-clamp-2 text-xs text-muted">{c.summary}</p>}
                        </div>
                        <div className="mt-3 flex items-center justify-between border-t border-line/80 pt-2 text-xs">
                          <span className="num text-muted">{c.lessonCount} {c.lessonCount === 1 ? "lesson" : "lessons"}</span>
                          <span className={cx("font-semibold", selected ? "text-brand-strong" : "text-muted")}>
                            {selected ? "✓ Selected" : "Select"}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <Field label="Homework title">
              <input
                className="field"
                required
                maxLength={200}
                placeholder="e.g. Finish course: Python Fundamentals"
                value={w.title}
                onChange={(e) => {
                  setAutoTitle(false);
                  set({ title: e.target.value });
                }}
              />
            </Field>

            <Field label="Instructions (optional)">
              <textarea
                className="field"
                rows={3}
                maxLength={10000}
                placeholder="Add any extra notes, e.g. Watch every video and tick each lesson before Sunday."
                value={w.instructions}
                onChange={(e) => set({ instructions: e.target.value })}
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Field label="Topic group (optional)">
                <input className="field" list="course-hw-topics" maxLength={80} value={w.topic} onChange={(e) => set({ topic: e.target.value })} />
                <datalist id="course-hw-topics">{topics.map((t) => <option key={t} value={t} />)}</datalist>
              </Field>
              <Field label="Points" hint="Awarded automatically at 100%.">
                <input
                  className="field"
                  type="number"
                  min={1}
                  max={1000}
                  value={w.points ?? ""}
                  onChange={(e) => set({ points: e.target.value ? Number(e.target.value) : null })}
                />
              </Field>
              <Field label="Due date (optional)" hint="India time.">
                <input className="field" type="datetime-local" value={w.dueAt} onChange={(e) => set({ dueAt: e.target.value })} />
              </Field>
            </div>

            <Check
              label="Accept late completion"
              hint="Completing the course after the due date is marked as finished late."
              checked={w.allowLate}
              onChange={(e) => set({ allowLate: e.target.checked })}
            />

            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" disabled={pending || !w.courseId} onClick={() => save("draft")}>
                Save draft
              </Button>
              <Button type="submit" disabled={pending || !w.courseId}>
                {value ? "Save changes" : "Assign course"}
              </Button>
            </div>
          </form>
        );
      }}
    </Modal>
  );
}

export function CourseHomeworkCard({
  course,
  mine,
}: {
  course: { id: string; title: string; topic: string; summary: string; level: 1 | 2 | 3; lessonCount: number };
  mine?: StudentCourseState;
}) {
  const pct = mine?.percent ?? 0;
  return (
    <div className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="mb-1.5 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{course.topic}</Badge>
            <Badge>{LEVELS[course.level]}</Badge>
            <span className="num text-xs text-muted">{course.lessonCount} {course.lessonCount === 1 ? "lesson" : "lessons"}</span>
          </div>
          <h3 className="text-xl text-ink">{course.title}</h3>
          {course.summary && <p className="mt-1.5 text-sm text-muted">{course.summary}</p>}
        </div>
        <Link href={`/learn/${course.id}`} className={buttonClass("primary")}>
          <Play className="size-4" aria-hidden />
          {mine?.all ? "Review course" : mine && mine.done > 0 ? "Continue course" : "Start course"}
        </Link>
      </div>

      {mine && (
        <div className="mt-5 rounded-xl bg-sunken/70 p-4">
          <div className="flex items-center justify-between text-sm font-medium">
            <span className="text-ink">
              {mine.done} of {mine.total} {mine.total === 1 ? "lesson" : "lessons"} completed
            </span>
            <span className="num font-semibold text-brand-strong">{pct}%</span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-line">
            <div className="grow-x h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
          </div>
        </div>
      )}
    </div>
  );
}

export function CourseHomeworkBoard({
  people,
  chosen,
}: {
  people: { id: string; name: string; photo?: string; state: StudentCourseState; grade: string }[];
  chosen?: string;
}) {
  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <ul>
        {people.map((p) => (
          <li key={p.id} className="border-t border-line first:border-0">
            <Link
              scroll={false}
              replace
              href={`?student=${p.id}`}
              aria-current={chosen === p.id || undefined}
              className={cx(
                "flex flex-wrap items-center justify-between gap-4 px-4 py-3.5 transition",
                chosen === p.id ? "bg-brand-soft/60" : "hover:bg-sunken/70",
              )}
            >
              <span className="flex min-w-0 items-center gap-3">
                <Avatar name={p.name} photo={p.photo} className="size-9 text-xs" />
                <span className="min-w-0">
                  <span className="block truncate font-medium text-ink">{p.name}</span>
                  <span className="num text-xs text-muted">
                    {p.state.done} of {p.state.total} lessons{p.state.late ? " · finished late" : ""}
                  </span>
                </span>
              </span>
              <span className="flex items-center gap-3">
                <span className="hidden h-1.5 w-28 overflow-hidden rounded-full bg-line sm:block">
                  <span className="grow-x block h-full rounded-full bg-brand" style={{ width: `${p.state.percent}%` }} />
                </span>
                <span className="num w-10 text-right text-xs font-semibold text-brand-strong">{p.state.percent}%</span>
                {p.grade ? (
                  <Badge tone="brand">{p.grade}</Badge>
                ) : p.state.all ? (
                  <Badge tone="brand">Finished</Badge>
                ) : p.state.done > 0 ? (
                  <Badge tone="warn">In progress</Badge>
                ) : (
                  <Badge>Not started</Badge>
                )}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
