import "server-only";
import type { RecordingView } from "@/lib/app-api";
import { youtubeId } from "@/lib/format";
import { isLearnerRole } from "@/lib/rbac";
import { Batch, ClassPlan } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, ClassPlanDoc, Id } from "@/lib/types";
import { listClasses } from "./classes";
import { classWatch, missedDays, myWatch, nameOf } from "./recordings";

/** One thing to watch. A recording of a class counts who has seen it. A lecture added by a teacher has a YouTube link and date. */
export interface LectureView { id: string; classId: string; className: string; title: string; about: string; at: string; missed: boolean; size: number; recording: RecordingView | null; video: string; link: string; notes: string; editable?: boolean }
const MOST = 300;

/** Everything there is to watch in somebody's own classes, the newest first. */
export async function lecturesFor(user: ReadyUser): Promise<{ classes: { id: string; name: string; count: number }[]; allClasses: { id: string; name: string }[]; list: LectureView[] }> {
  const own = await listClasses(user), name = new Map(own.map((c) => [c.id, c.name])), ids = own.map((c) => c.id), student = isLearnerRole(user.role);
  const [batches, plans] = await Promise.all([
    Batch.find({ _id: { $in: ids } }).select("students lectures").lean<Pick<BatchDoc, "_id" | "students" | "lectures">[]>(),
    ClassPlan.find({ _id: { $in: ids }, "days.videos.0": { $exists: true } }).select("days._id days.title days.videos days.startedAt days.doneAt").lean<(Pick<ClassPlanDoc, "days"> & { _id: Id })[]>(),
  ]);
  const people = new Map(batches.map((b) => [String(b._id), b.students.map(String)]));
  const added = batches.flatMap((b) => (b.lectures ?? []).map((l): LectureView => { const video = youtubeId(l.youtubeUrl ?? "") ?? "", classId = String(b._id); return { id: String(l._id), classId, className: name.get(classId)!, title: l.title, about: l.description ?? "", at: new Date(l.date).toISOString(), missed: false, size: b.students.length, recording: null, video, link: video ? "" : (l.youtubeUrl ?? ""), notes: l.notesUrl ?? "", editable: !student }; }));
  const recorded = await Promise.all(plans.map(async (p) => {
    const classId = String(p._id), days = p.days.filter((d) => d.videos?.length), here = people.get(classId) ?? [];
    const [mine, all, missed] = await Promise.all([student ? myWatch(classId, days.flatMap((d) => d.videos!.map((v) => String(v._id))), user.id) : null, student ? null : classWatch(classId, new Set(here)), student ? missedDays(classId, days, user.id) : null]);
    return days.flatMap((d) => d.videos!.map((v, i, list): LectureView => { const id = String(v._id), me = mine?.get(id), n = all?.get(id), at = new Date(v.at).toISOString(); return { id, classId, className: name.get(classId)!, title: d.title, about: "", at: new Date(d.startedAt ?? d.doneAt ?? v.at).toISOString(), missed: missed?.has(String(d._id)) ?? false, size: here.length, video: v.video, link: "", notes: "", recording: { id, video: v.video, name: nameOf(v, i, list.length), at, percent: me?.percent ?? 0, place: me?.place ?? 0, watched: n?.watched ?? 0, opened: n?.opened ?? 0 } }; }));
  }));
  const list = [...added, ...recorded.flat()].sort((a, b) => b.at.localeCompare(a.at)), count = Map.groupBy(list, (l) => l.classId);
  return { classes: own.filter((c) => count.has(c.id)).map((c) => ({ id: c.id, name: c.name, count: count.get(c.id)!.length })), allClasses: own.map((c) => ({ id: c.id, name: c.name })), list: list.slice(0, MOST) };
}
