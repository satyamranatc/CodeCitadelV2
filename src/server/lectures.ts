import "server-only";
import type { RecordingView } from "@/lib/app-api";
import { youtubeId } from "@/lib/format";
import { isLearnerRole } from "@/lib/rbac";
import { Batch, ClassPlan, Subject } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AnyId, BatchDoc, ClassPlanDoc, Id, SubjectDoc } from "@/lib/types";
import { listClasses } from "./classes";
import { classWatch, missedDays, myWatch, nameOf } from "./recordings";

export interface SyllabusSection { title: string; topics: string[] }

/** One thing to watch. A recording of a class counts who has seen it. A lecture added by a teacher has a YouTube link and date. */
export interface LectureView {
  id: string; classId: string; className: string; title: string; about: string; at: string; missed: boolean; size: number;
  recording: RecordingView | null; video: string; link: string; notes: string; moduleTitle: string; tags: string[]; editable?: boolean;
}
const MOST = 300;

/** Extracts syllabus sections & topics for a class (from its attached Subject modules, falling back to ClassPlan days). */
export async function syllabusSectionsFor(classId: string, subjectId?: AnyId | null): Promise<SyllabusSection[]> {
  const subject = subjectId ? await Subject.findById(subjectId).select("modules").lean<Pick<SubjectDoc, "modules"> | null>() : null;
  if (subject?.modules?.length) {
    return [...subject.modules]
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0))
      .map((m) => ({ title: m.title.trim(), topics: (m.roadmapSteps ?? []).map((t) => t.trim()).filter(Boolean) }))
      .filter((s) => s.title && s.topics.length > 0);
  }
  const plan = await ClassPlan.findById(classId).select("days.part days.title days.order").lean<Pick<ClassPlanDoc, "days"> | null>();
  if (!plan?.days?.length) return [];
  const grouped = new Map<string, string[]>();
  for (const d of [...plan.days].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
    const part = (d.part || "Syllabus").trim();
    const list = grouped.get(part) ?? [];
    if (d.title?.trim()) list.push(d.title.trim());
    grouped.set(part, list);
  }
  return [...grouped.entries()].map(([title, topics]) => ({ title, topics })).filter((s) => s.topics.length > 0);
}

/** Everything there is to watch in somebody's own classes, the newest first. */
export async function lecturesFor(user: ReadyUser): Promise<{ classes: { id: string; name: string; count: number }[]; allClasses: { id: string; name: string }[]; list: LectureView[] }> {
  const own = await listClasses(user), name = new Map(own.map((c) => [c.id, c.name])), ids = own.map((c) => c.id), student = isLearnerRole(user.role);
  const [batches, plans] = await Promise.all([
    Batch.find({ _id: { $in: ids } }).select("students lectures").lean<Pick<BatchDoc, "_id" | "students" | "lectures">[]>(),
    ClassPlan.find({ _id: { $in: ids }, "days.videos.0": { $exists: true } }).select("days._id days.title days.part days.videos days.startedAt days.doneAt").lean<(Pick<ClassPlanDoc, "days"> & { _id: Id })[]>(),
  ]);
  const people = new Map(batches.map((b) => [String(b._id), b.students.map(String)]));
  const added = batches.flatMap((b) => (b.lectures ?? []).map((l): LectureView => {
    const video = youtubeId(l.youtubeUrl ?? "") ?? "", classId = String(b._id);
    return {
      id: String(l._id), classId, className: name.get(classId)!, title: l.title, about: l.description ?? "",
      at: new Date(l.date).toISOString(), missed: false, size: b.students.length, recording: null,
      video, link: video ? "" : (l.youtubeUrl ?? ""), notes: l.notesUrl ?? "",
      moduleTitle: l.moduleTitle ?? "", tags: l.tags ?? [], editable: !student,
    };
  }));
  const recorded = await Promise.all(plans.map(async (p) => {
    const classId = String(p._id), days = p.days.filter((d) => d.videos?.length), here = people.get(classId) ?? [];
    const [mine, all, missed] = await Promise.all([student ? myWatch(classId, days.flatMap((d) => d.videos!.map((v) => String(v._id))), user.id) : null, student ? null : classWatch(classId, new Set(here)), student ? missedDays(classId, days, user.id) : null]);
    return days.flatMap((d) => d.videos!.map((v, i, list): LectureView => {
      const id = String(v._id), me = mine?.get(id), n = all?.get(id), at = new Date(v.at).toISOString();
      return {
        id, classId, className: name.get(classId)!, title: d.title, about: "",
        at: new Date(d.startedAt ?? d.doneAt ?? v.at).toISOString(), missed: missed?.has(String(d._id)) ?? false,
        size: here.length, video: v.video, link: "", notes: "", moduleTitle: d.part ?? "", tags: [],
        recording: { id, video: v.video, name: nameOf(v, i, list.length), at, percent: me?.percent ?? 0, place: me?.place ?? 0, watched: n?.watched ?? 0, opened: n?.opened ?? 0 },
      };
    }));
  }));
  const list = [...added, ...recorded.flat()].sort((a, b) => b.at.localeCompare(a.at)), count = Map.groupBy(list, (l) => l.classId);
  return { classes: own.filter((c) => count.has(c.id)).map((c) => ({ id: c.id, name: c.name, count: count.get(c.id)!.length })), allClasses: own.map((c) => ({ id: c.id, name: c.name })), list: list.slice(0, MOST) };
}
