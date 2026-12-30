"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional } from "@/lib/action";
import { addDays, BACK_DAYS, isDay, slotProblem } from "@/lib/attendance";
import { dayKey, plural } from "@/lib/format";
import { Batch, LiveSession, Register } from "@/lib/models";
import type { RegisterDoc } from "@/lib/types";
import { clashes, registerId } from "../attendance";
import { planAgain, planClass } from "../auto-roll";
import { classForAction } from "../classes";
import { dropRoll, teacherMarked } from "../roll";

const STAFF = ["teacher", "management", "management_plus", "admin"] as const;
const refresh = (id: string) => { revalidatePath(`/classes/${id}`, "layout"); revalidatePath("/dashboard"); revalidatePath("/timetable"); };
const zTime = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choose a start and an end time.");

export async function saveTimings(input: unknown) {
  return run([...STAFF], z.object({ id: zId, slots: z.array(z.object({ day: z.number().int().min(0).max(6), start: zTime, end: zTime })).max(28) }), input, async ({ id, slots }, user) => {
    const { batch } = await classForAction(id, user, true), wrong = slotProblem(slots);
    if (wrong) throw new UserError(wrong);
    await Batch.updateOne({ _id: id }, { $set: { slots } });
    await planClass({ ...batch, slots });
    refresh(id);
    // A clash is worth saying but not refusing: two batches do sometimes sit together.
    const [clash, ...more] = await clashes(batch, slots);
    if (!clash) return { message: slots.length ? "Timings saved" : "Timings removed" };
    return { message: `Saved, but ${clash.name} ${clash.same === "room" ? `uses room ${batch.room}` : "has the same teacher"} at the same time${more.length ? `, and ${plural(more.length, "other class", "other classes")} too` : ""}.` };
  });
}

/** Whether the card comes up by itself, ten minutes into the class. */
export async function setAutoRoll(input: unknown) {
  return run([...STAFF], z.object({ id: zId, on: z.boolean() }), input, async ({ id, on }, user) => {
    const { batch } = await classForAction(id, user, true);
    await Batch.updateOne({ _id: id }, { $set: { autoRoll: on } });
    await planClass({ ...batch, autoRoll: on });
    if (!on) await LiveSession.updateOne({ batch: id, status: "live" }, { $unset: { rollDue: 1 } });
    refresh(id);
    return { message: on ? "Attendance will take itself" : "You take attendance yourself now" };
  });
}

const zDay = z.string().refine(isDay, "Choose a valid date.");
function checkDay(day: string) {
  const now = dayKey(new Date());
  if (day > now) throw new UserError("You can't take attendance for a day that hasn't come yet.");
  if (day < addDays(now, -BACK_DAYS)) throw new UserError(`Attendance can be changed for ${BACK_DAYS} days.`);
}

export async function saveAttendance(input: unknown) {
  const schema = z.object({
    id: zId,
    day: zDay,
    kind: z.enum(["class", "test"]).default("class"),
    marks: z.array(z.object({ student: zId, mark: z.enum(["offline", "online", "absent", "off", "present", "late"]) })).min(1, "Mark at least one student.").max(500),
  });
  return run([...STAFF], schema, input, async ({ id, day, kind, marks }, user) => {
    const { batch } = await classForAction(id, user, true); checkDay(day);
    const members = new Set(batch.students.map(String)), given = new Map(marks.filter((m) => members.has(m.student.toLowerCase())).map((m) => [m.student.toLowerCase(), m.mark]));
    if (!given.size) throw new UserError("Those students are no longer in this class.");
    const _id = registerId(id, day), old = await Register.findById(_id).lean<RegisterDoc>();
    // Marks of people who have since left stay, so their record isn't lost when a day is corrected.
    const kept = (old?.held ? old.marks : []).filter((m) => !given.has(String(m.student)));
    await Register.updateOne({ _id }, { $set: { held: true, kind, note: "", by: user.id, marks: [...kept, ...[...given].map(([student, mark]) => ({ student, mark }))] } }, { upsert: true });
    if (day === dayKey(new Date())) await teacherMarked(id, given);
    refresh(id);
    const absent = [...given.values()].filter((m) => m === "absent").length;
    return { message: absent ? `${kind === "test" ? "Test" : "Class"} attendance saved. ${absent} absent.` : `${kind === "test" ? "Test" : "Class"} attendance saved.` };
  });
}
export async function markNoClass(input: unknown) {
  return run([...STAFF], z.object({ id: zId, day: zDay, note: zOptional(120) }), input, async ({ id, day, note }, user) => {
    await classForAction(id, user, true); checkDay(day);
    await Register.updateOne({ _id: registerId(id, day) }, { $set: { held: false, note, by: user.id, marks: [] } }, { upsert: true });
    if (day === dayKey(new Date())) await dropRoll(id);
    refresh(id);
    return { message: "Marked as no class. It won't count in anyone's attendance." };
  });
}
export async function clearAttendance(input: unknown) {
  return run([...STAFF], z.object({ id: zId, day: zDay }), input, async ({ id, day }, user) => {
    const { batch } = await classForAction(id, user, true); checkDay(day);
    await Register.deleteOne({ _id: registerId(id, day) });
    if (day === dayKey(new Date())) { await dropRoll(id); await planAgain(batch); }
    refresh(id);
    return { message: "Attendance removed for this day" };
  });
}
