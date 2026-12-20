import "server-only";
import type { WatchRow } from "@/lib/app-api";
import { UserError } from "@/lib/action";
import { cached } from "@/lib/cached";
import { dayKey } from "@/lib/format";
import { ClassPlan, Register, User, Watch } from "@/lib/models";
import { percentSeen, PIECE, WATCHED } from "@/lib/recording";
import type { BatchDoc, ClassPlanDoc, PlanDayDoc, RecordingDoc, RegisterDoc, UserDoc, WatchDoc } from "@/lib/types";
import { registerId } from "./attendance";

export const MAX_PER_DAY = 5;
const key = (classId: string, recording: string, student = "") => `${classId}:${recording}:${student}`.toLowerCase();
/** "~" sorts after any id. */
const under = (start: string) => ({ _id: { $gte: start, $lt: `${start}~` } });
export const nameOf = (v: Pick<RecordingDoc, "name">, i: number, of: number) => v.name || (of > 1 ? `Recording, part ${i + 1}` : "Class recording");

/** Whether YouTube refuses to show a video to others. When YouTube can't be asked, the teacher is trusted. */
export async function isClosed(video: string) {
  try { return [400, 401, 403, 404].includes((await fetch(`https://www.youtube.com/oembed?format=json&url=${encodeURIComponent(`https://www.youtube.com/watch?v=${video}`)}`, { signal: AbortSignal.timeout(5000), cache: "no-store" })).status); }
  catch { return false; }
}
export const forgetWatch = (classId: string, recording?: string) => Watch.deleteMany(under(recording ? key(classId, recording) : `${classId.toLowerCase()}:`));

/** One student's own progress. Nobody else's is read. */
export async function myWatch(classId: string, recordings: string[], student: string) {
  const rows = recordings.length ? await Watch.find({ _id: { $in: recordings.map((r) => key(classId, r, student)) } }).select("percent place").lean<WatchDoc[]>() : [];
  return new Map(rows.map((r) => [r._id.split(":")[1]!, r]));
}
/** How many of the class opened and finished each recording. The open page asks every few seconds, so it is remembered for a moment. */
export async function classWatch(classId: string, students: Set<string>) {
  const rows = await cached(`watch:${classId}`, 10_000, () => Watch.find(under(`${classId.toLowerCase()}:`)).select("percent").lean<WatchDoc[]>().exec()), out = new Map<string, { opened: number; watched: number }>();
  for (const r of rows) { const [, rec, who] = r._id.split(":") as [string, string, string]; if (!students.has(who)) continue; const n = out.get(rec) ?? { opened: 0, watched: 0 }; n.opened++; if (r.percent >= WATCHED) n.watched++; out.set(rec, n); }
  return out;
}
const heldOn = (d: Pick<PlanDayDoc, "startedAt" | "doneAt">) => { const at = d.startedAt ?? d.doneAt; return at ? dayKey(at) : null; };
/** The recorded classes this student was marked absent from. */
export async function missedDays(classId: string, days: PlanDayDoc[], student: string) {
  if (!days.length) return new Set<string>();
  const ids = [...new Set(days.flatMap((d) => heldOn(d) ?? []))].map((d) => registerId(classId, d));
  const rows = await cached(`missed:${classId}:${student}:${ids.length}`, 60_000, () => Register.find({ _id: { $in: ids }, held: true, marks: { $elemMatch: { student, mark: "absent" } } }).select("_id").lean<RegisterDoc[]>().exec()), away = new Set(rows.map((r) => r._id));
  return new Set(days.filter((d) => { const on = heldOn(d); return on && away.has(registerId(classId, on)); }).map((d) => String(d._id)));
}

/** Adds the pieces that just played. Playing the same part again changes nothing, and progress never goes down. */
export async function addWatch(classId: string, recording: string, student: string, w: { pieces: number[]; length: number; place: number }) {
  if (!(await ClassPlan.exists({ _id: classId, "days.videos._id": recording }))) throw new UserError("This recording was removed.");
  const _id = key(classId, recording, student), last = Math.ceil(w.length / PIECE), pieces = w.pieces.filter((p) => p < last);
  // Someone who got to the end starts from the beginning next time.
  const place = w.place > w.length * 0.95 ? 0 : Math.floor(w.place);
  const write = () => Watch.findOneAndUpdate({ _id }, { $addToSet: { seen: { $each: pieces } }, $max: { length: w.length }, $set: { place, at: new Date() }, $setOnInsert: { user: student } }, { upsert: true, returnDocument: "after" }).lean<WatchDoc>();
  // Two first reports at once both try to make the row. The one that came second finds it there.
  const row = await write().catch((e: { code?: number }) => { if (e.code !== 11000) throw e; return write(); }), percent = percentSeen(row!.seen.length, row!.length);
  await Watch.updateOne({ _id }, { $max: { percent } });
  return { percent };
}

export async function whoWatched(batch: Pick<BatchDoc, "_id" | "students">, recording: string): Promise<WatchRow[]> {
  const id = String(batch._id), day = (await ClassPlan.findById(id).lean<ClassPlanDoc>())?.days.find((d) => d.videos?.some((v) => String(v._id) === recording)), on = day && heldOn(day);
  if (!day) throw new UserError("This recording was removed.");
  const [people, rows, register] = await Promise.all([
    User.find({ _id: { $in: batch.students } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>(), Watch.find(under(key(id, recording))).select("percent at").lean<WatchDoc[]>(),
    on ? Register.findOne({ _id: registerId(id, on), held: true }).lean<RegisterDoc>() : null,
  ]);
  const seen = new Map(rows.map((r) => [r._id.split(":")[2]!, r])), away = new Set(register?.marks.filter((m) => m.mark === "absent").map((m) => String(m.student)));
  return people.map((p) => { const own = seen.get(String(p._id)); return { id: String(p._id), name: p.name, photo: p.photo, percent: own?.percent ?? 0, opened: Boolean(own), at: own ? new Date(own.at).toISOString() : null, absent: away.has(String(p._id)) }; })
    .sort((a, b) => Number(b.absent && b.percent < WATCHED) - Number(a.absent && a.percent < WATCHED) || a.percent - b.percent);
}
