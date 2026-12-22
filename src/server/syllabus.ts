import "server-only";
import { Batch, ClassPlan, Subject } from "@/lib/models";
import { isLearnerRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import { linksFor, type SyllabusPart } from "@/lib/syllabus";
import type { BatchDoc, ClassPlanDoc, Id, SubjectDoc } from "@/lib/types";
import { dayState } from "./plan";

type AnyId = Id | string;
export interface ClassSyllabus { classId: string; subject: string; /** The plan's name, or the subject's. */ name: string; parts: SyllabusPart[]; done: number; total: number }
const inOrder = <T extends { order?: number }>(rows: T[] = []) => [...rows].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));

/**
 * The one syllabus of a class. Its day-by-day plan when it has one, and otherwise the subject the admin wrote.
 * The class, the roadmap, lectures, exams and practice all read it here, so they can never show different topics.
 */
export async function syllabusOf(classes: { id: string; subjectId?: AnyId | null }[], user?: ReadyUser): Promise<Map<string, ClassSyllabus>> {
  if (!classes.length) return new Map();
  const student = user && isLearnerRole(user.role) ? user.id : null, ids = classes.map((c) => c.id);
  const [subjects, plans, ticks] = await Promise.all([
    Subject.find({ _id: { $in: classes.flatMap((c) => c.subjectId ?? []) } }).select("name modules").lean<Pick<SubjectDoc, "_id" | "name" | "modules">[]>(),
    ClassPlan.find({ _id: { $in: ids } }).select("name days.part days.title days.order days.state days.startedAt").lean<ClassPlanDoc[]>(),
    student ? Batch.find({ _id: { $in: ids } }).select({ studentProgress: { $elemMatch: { studentId: student } } }).lean<Pick<BatchDoc, "_id" | "studentProgress">[]>() : [],
  ]);
  const subjectBy = new Map(subjects.map((s) => [String(s._id), s])), planBy = new Map(plans.map((p) => [String(p._id), p])), ticked = new Map(ticks.map((b) => [String(b._id), new Set((b.studentProgress ?? []).filter((p) => String(p.studentId) === student).flatMap((p) => p.completedSteps ?? []))]));
  return new Map(classes.map(({ id, subjectId }) => {
    const s = subjectBy.get(String(subjectId)), plan = planBy.get(id), days = inOrder(plan?.days).filter((d) => d.title?.trim()), subject = s?.name ?? plan?.name ?? "", own = ticked.get(id);
    const raw = days.length
      ? [...Map.groupBy(days, (d) => (d.part || "Syllabus").trim())].map(([title, list]) => ({ title, about: "", topics: list.map((d) => ({ title: d.title.trim(), done: dayState(d) === "done" })) }))
      : inOrder(s?.modules).map((m) => ({ title: m.title.trim(), about: m.description ?? "", topics: (m.roadmapSteps ?? []).map((t) => ({ title: t.trim(), done: own?.has(t) ?? false })).filter((t) => t.title) }));
    const parts = raw.filter((p) => p.title && p.topics.length).map((p) => ({ ...p, done: p.topics.filter((t) => t.done).length, links: linksFor(subject, p.title, p.topics.map((t) => t.title)) }));
    return [id, { classId: id, subject, name: days.length ? plan!.name : subject, parts, done: parts.reduce((n, p) => n + p.done, 0), total: parts.reduce((n, p) => n + p.topics.length, 0) }];
  }));
}
/** Where a class has got to: the first part that isn't finished. */
export const partNow = (s: Pick<ClassSyllabus, "parts">) => s.parts.find((p) => p.done < p.topics.length) ?? null;
