import "server-only";
import type { PlanChoice, PlanView } from "@/lib/app-api";
import { cached } from "@/lib/cached";
import { ClassPlan, User } from "@/lib/models";
import { PLANS } from "@/lib/plans";
import type { ReadyUser } from "@/lib/session";
import { classWatch, missedDays, myWatch, nameOf as recordingName } from "./recordings";
import type { ClassPlanDoc, Id, PlanDayDoc, UserDoc } from "@/lib/types";
import { isLearnerRole } from "@/lib/rbac";

const DAY = 86_400_000;
/** A class nobody ended still counts as taught once it is clearly over. */
const OVER_MS = 3 * 3600_000;
export const dayState = (d: Pick<PlanDayDoc, "state" | "startedAt">) => (d.state === "now" && d.startedAt && Date.now() - +new Date(d.startedAt) > OVER_MS ? "done" : d.state);
const inOrder = (p: ClassPlanDoc) => [...p.days].sort((a, b) => a.order - b.order);

/** When the last class would be at the speed of the classes so far. Needs a few of them to mean anything. */
export function finishDate(dates: number[], left: number) {
  const days = [...new Set(dates.map((d) => Math.floor(d / DAY)))].sort((a, b) => a - b);
  if (dates.length < 3 || days.length < 3 || !left) return null;
  const perDay = dates.length / (days.at(-1)! - days[0]! + 1);
  return new Date(Math.max(Date.now(), days.at(-1)! * DAY) + (left / perDay) * DAY).toISOString();
}

/** Call only after checking that this person belongs to the class. */
export async function planView(classId: Id | string, students: Id[], user: ReadyUser, canTeach: boolean, shared = false): Promise<PlanView | null> {
  // An open syllabus asks every few seconds. A whole class asking at once shares one read of a large document.
  const read = () => ClassPlan.findById(classId).lean<ClassPlanDoc>().exec();
  const plan = await (shared ? cached(`plan:${classId}`, 4000, read) : read());
  if (!plan) return null;
  const here = new Set(students.map(String)), has = (ids: Id[]) => ids.some((x) => String(x) === user.id);
  const people = canTeach ? await User.find({ _id: { $in: students } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>() : [];
  const nameOf = new Map(people.map((p) => [String(p._id), p.name])), days = inOrder(plan), taught = days.filter((d) => dayState(d) !== "todo");
  const recorded = days.filter((d) => d.videos?.length), student = isLearnerRole(user.role), videos = recorded.flatMap((d) => d.videos!.map((v) => String(v._id)));
  const [mine, all, missed] = await Promise.all([student ? myWatch(String(classId), videos, user.id) : null, canTeach && videos.length ? classWatch(String(classId), here) : null, student ? missedDays(String(classId), recorded, user.id) : null]);
  return {
    name: plan.name, canTeach, canEdit: user.role === "admin", isStudent: isLearnerRole(user.role), classSize: students.length,
    finish: finishDate(taught.flatMap((d) => (d.startedAt ?? d.doneAt ? [+new Date((d.startedAt ?? d.doneAt)!)] : [])), days.length - taught.length),
    days: days.map((d) => ({
      id: String(d._id), part: d.part, title: d.title, goal: d.goal, points: d.points, practice: d.practice, note: d.note, link: d.link, state: dayState(d),
      at: d.startedAt ?? d.doneAt ? new Date((d.startedAt ?? d.doneAt)!).toISOString() : null, mark: has(d.clear) ? "clear" : has(d.stuck) ? "stuck" : "",
      clear: canTeach ? d.clear.filter((x) => here.has(String(x))).length : 0, stuck: canTeach ? d.stuck.flatMap((x) => nameOf.get(String(x)) ?? []) : [],
      missed: missed?.has(String(d._id)) ?? false,
      videos: (d.videos ?? []).map((v, i, list) => { const id = String(v._id), own = mine?.get(id), n = all?.get(id); return { id, video: v.video, name: recordingName(v, i, list.length), at: new Date(v.at).toISOString(), percent: own?.percent ?? 0, place: own?.place ?? 0, watched: n?.watched ?? 0, opened: n?.opened ?? 0 }; }),
    })),
    students: people.map((p) => ({ id: String(p._id), name: p.name, photo: p.photo, clear: taught.filter((d) => d.clear.some((x) => String(x) === String(p._id))).length, stuck: taught.filter((d) => d.stuck.some((x) => String(x) === String(p._id))).length })),
  };
}

/** How far each class has come, for lists of classes. */
export async function planProgress(ids: Id[]) {
  const plans = await ClassPlan.find({ _id: { $in: ids } }).select("days._id days.order days.state days.startedAt days.title").lean<ClassPlanDoc[]>();
  return new Map(plans.map((p) => { const days = inOrder(p), done = days.filter((d) => dayState(d) === "done").length; return [String(p._id), { done, total: days.length, next: days.find((d) => dayState(d) !== "done")?.title ?? "" }]; }));
}

/** The ready syllabuses, with just enough to look through one before adding it. */
export const planChoices = (): PlanChoice[] => PLANS.map(({ key, name, about, days }) => ({ key, name, about, days: days.length, parts: [...Map.groupBy(days, (d) => d.part)].map(([part, list]) => ({ name: part, titles: list.map((d) => d.title) })) }));
export const readyPlans = PLANS.map(({ key, name, days }) => ({ key, name, days: days.length }));
