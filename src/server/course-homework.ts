import "server-only";
import { revalidatePath } from "next/cache";
import { connectDb } from "@/lib/db";
import { percentOf } from "@/lib/courses";
import { progressId } from "./courses";
import { Batch, Classwork, Course, CourseProgress, Submission } from "@/lib/models";
import type { BatchDoc, ClassworkDoc, CourseDoc, CourseProgressDoc, Id, SubmissionDoc } from "@/lib/types";

export interface CourseOption {
  id: string;
  title: string;
  topic: string;
  summary: string;
  level: 1 | 2 | 3;
  lessonCount: number;
}

export async function publishedCoursesCatalogue(): Promise<CourseOption[]> {
  await connectDb();
  const rows = await Course.find({ published: true })
    .select("title topic summary level lessons.id")
    .sort({ topic: 1, title: 1 })
    .lean<CourseDoc[]>();
  return rows.map((c) => ({
    id: String(c._id),
    title: c.title,
    topic: c.topic,
    summary: c.summary,
    level: c.level,
    lessonCount: c.lessons?.length ?? 0,
  }));
}

export interface StudentCourseState {
  done: number;
  total: number;
  percent: number;
  all: boolean;
  late: boolean;
  doneAt: Date | null;
  marks: number | null;
}

export async function courseProgressFor(work: ClassworkDoc, students: string[]) {
  if (!work.courseId) return null;
  await connectDb();
  const cid = String(work.courseId);
  const [course, rows] = await Promise.all([
    Course.findById(cid).select("title topic summary level published lessons.id lessons.title lessons.section").lean<CourseDoc | null>(),
    students.length
      ? CourseProgress.find({ _id: { $in: students.map((s) => progressId(cid, s)) } })
          .select("user done doneAt at")
          .lean<CourseProgressDoc[]>()
      : [],
  ]);
  if (!course) return null;
  const total = course.lessons.length;
  const byStudent = new Map(rows.map((r) => [String(r.user), r]));
  const due = work.dueAt ? +new Date(work.dueAt) : null;

  const of = (studentId: string): StudentCourseState => {
    const p = byStudent.get(studentId);
    const doneIds = p?.done ?? [];
    const percent = percentOf(doneIds, course.lessons);
    const validIds = new Set(course.lessons.map((l) => l.id));
    const done = doneIds.filter((id) => validIds.has(id)).length;
    const all = total > 0 && percent === 100;
    const doneAt = p?.doneAt ? new Date(p.doneAt) : null;
    const late = Boolean(all && due !== null && doneAt && +doneAt > due);
    const marks = work.points !== null ? Math.round((percent / 100) * work.points) : null;
    return { done, total, percent, all, late, doneAt, marks };
  };

  return {
    course: {
      id: cid,
      title: course.title,
      topic: course.topic,
      summary: course.summary,
      level: course.level,
      lessonCount: total,
      lessons: course.lessons.map((l) => ({ id: l.id, title: l.title, section: l.section })),
    },
    of,
  };
}

/** For the Homeworks & Assignments list: each student's progress on every course homework in the class. */
export async function courseDoneIn(works: ClassworkDoc[], studentId: string) {
  const courseWorks = works.filter((w) => w.courseId);
  if (!courseWorks.length) return new Map<string, { done: number; total: number; percent: number; all: boolean; late: boolean }>();
  await connectDb();
  const cids = [...new Set(courseWorks.map((w) => String(w.courseId)))];
  const [courses, rows] = await Promise.all([
    Course.find({ _id: { $in: cids } }).select("lessons.id").lean<CourseDoc[]>(),
    CourseProgress.find({ _id: { $in: cids.map((cid) => progressId(cid, studentId)) } })
      .select("course done doneAt")
      .lean<CourseProgressDoc[]>(),
  ]);
  const courseById = new Map(courses.map((c) => [String(c._id), c]));
  const progByCourse = new Map(rows.map((r) => [String(r.course), r]));

  return new Map(
    courseWorks.map((w) => {
      const cid = String(w.courseId);
      const course = courseById.get(cid);
      const p = progByCourse.get(cid);
      const lessons = course?.lessons ?? [];
      const total = lessons.length;
      const validIds = new Set(lessons.map((l) => l.id));
      const done = (p?.done ?? []).filter((id) => validIds.has(id)).length;
      const percent = percentOf(p?.done ?? [], lessons);
      const all = total > 0 && percent === 100;
      const due = w.dueAt ? +new Date(w.dueAt) : null;
      const late = Boolean(all && due !== null && p?.doneAt && +new Date(p.doneAt) > due);
      return [String(w._id), { done, total, percent, all, late }];
    }),
  );
}

/** Auto-marks course homework as returned once a student finishes 100% of lessons (never overwrites manual teacher grades). */
export async function syncCourseHomework(work: ClassworkDoc, students: string[]) {
  if (!students.length || work.status !== "published" || !work.courseId) return;
  const [progress, subs] = await Promise.all([
    courseProgressFor(work, students),
    Submission.find({ classwork: work._id, student: { $in: students } }).select("student status auto grade late").lean<SubmissionDoc[]>(),
  ]);
  if (!progress) return;
  const by = new Map(subs.map((s) => [String(s.student), s]));
  const now = new Date();

  await Promise.all(
    students.map(async (student) => {
      const old = by.get(student);
      const p = progress.of(student);
      if (old && old.status !== "draft" && !old.auto) return;
      if (!p.all) {
        if (old?.auto) {
          await Submission.updateOne(
            { _id: old._id, auto: true },
            { $set: { status: "draft", grade: null, late: false, turnedInAt: null, returnedAt: null, auto: false } },
          );
        }
        return;
      }
      if (old?.auto && old.grade === work.points && old.late === p.late) return;
      const finishedAt = p.doneAt && +p.doneAt > +new Date(work.createdAt) ? p.doneAt : now;
      const done = {
        status: "returned" as const,
        auto: true,
        grade: work.points,
        late: p.late,
        turnedInAt: finishedAt,
        returnedAt: old?.returnedAt ?? now,
      };
      if (old) await Submission.updateOne({ _id: old._id, $or: [{ status: "draft" }, { auto: true }] }, { $set: done });
      else await Submission.updateOne({ classwork: work._id, student }, { $setOnInsert: { ...done, batch: work.batch } }, { upsert: true });
    }),
  );
}

/** Called when a student toggles a lesson in a course; syncs any published course homework in their classes. */
export async function syncCourseHomeworkForStudent(courseId: string, studentId: string) {
  try {
    const classes = await Batch.find({ students: studentId, archivedAt: null }).select("_id").lean<BatchDoc[]>();
    if (!classes.length) return;
    const works = await Classwork.find({
      batch: { $in: classes.map((c) => c._id) },
      status: "published",
      type: "assignment",
      courseId,
    }).lean<ClassworkDoc[]>();
    if (!works.length) return;
    await Promise.all(works.map((w) => syncCourseHomework(w, [studentId])));
    for (const bid of new Set(works.map((w) => String(w.batch)))) {
      revalidatePath(`/classes/${bid}/classwork`);
    }
  } catch (e) {
    console.error("[course-homework]", e);
  }
}

/** Syncs any course homework when a student joins a class (in case they already finished the course). */
export async function joinedCourseHomework(batch: Id, studentId: string) {
  const works = await Classwork.find({
    batch,
    status: "published",
    type: "assignment",
    courseId: { $ne: null },
  }).lean<ClassworkDoc[]>();
  await Promise.all(works.map((w) => syncCourseHomework(w, [studentId])));
}
