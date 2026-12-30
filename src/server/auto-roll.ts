import "server-only";
import { send } from "@vercel/queue";
import { Types } from "mongoose";
import { after } from "next/server";
import { addDays, ASK_AFTER_MS, ASK_FOR_MS, askAt, isAttended, slotsOn, slotTime, weekdayOf, type Here } from "@/lib/attendance";
import { dayKey, fmtTimeShort } from "@/lib/format";
import { fault } from "@/lib/log";
import { AutoRoll, Batch, LiveSession, Register } from "@/lib/models";
import type { AutoRollDoc, BatchDoc, Id, LiveSessionDoc, RegisterDoc } from "@/lib/types";
import { TOPIC } from "./announcements";
import { registerId } from "./attendance";
import { EMPTY_MS, stillLive } from "./classes";
import { writersAmong } from "./community";
import { endEmpty } from "./live";
import { poke } from "./live-hub";
import { push } from "./push";
import { openRoll } from "./roll";

/**
 * Attendance that takes itself. Ten minutes after a class begins, its students get the card they already know: "Are you in class?".
 * Ten minutes later it closes, and whoever didn't answer is marked absent. A class begins when the teacher goes live, or when the
 * timetable says so. The teacher hears how it went, and can change every mark afterwards.
 *
 * There is one row for each class and day, and it says what happens next and when. Vercel's queue comes back at that time. Open pages
 * look as well, so nothing stays behind when the queue doesn't come. Each step goes through once, however many try.
 */
type Class = Pick<BatchDoc, "_id" | "name" | "students" | "teacherId" | "slots" | "archivedAt" | "autoRoll">;
const FIELDS = "name students teacherId slots archivedAt autoRoll", STUCK_MS = 2 * 60_000, KEPT_DAYS = 8, ACTIVE = { $in: ["waiting" as const, "open" as const] };
const isTwin = (e: unknown) => (e as { code?: number } | null)?.code === 11000;
const idToday = (classId: string) => registerId(classId, dayKey(new Date()));

/* ---- When ---- */
async function wake(id: string, at: Date) {
  // On your own computer there is no queue. Pages that are open do it there, see `sweepRolls`.
  if (!process.env.VERCEL) return;
  const delaySeconds = Math.max(0, Math.ceil((+at - Date.now()) / 1000));
  try { await send(TOPIC, { roll: id }, { delaySeconds, retentionSeconds: delaySeconds + 3600 }); } catch (e) { await fault("attendance queue", e); }
}
/** Writes down when this class is asked today, by its timetable. A class that is live, asked or done already keeps what it has. */
export async function planClass(b: Pick<BatchDoc, "_id" | "slots" | "autoRoll">) {
  const day = dayKey(new Date()), _id = registerId(String(b._id), day), free = { _id, status: "waiting" as const, session: null };
  // The register has one page a day, so of two classes on one day the first that is still to come counts.
  const at = b.autoRoll === false ? undefined : slotsOn(b.slots, day).map((s) => new Date(+slotTime(day, s.start) + ASK_AFTER_MS)).find((d) => +d > Date.now() - 60_000);
  if (!at) return void (await AutoRoll.deleteOne(free));
  try {
    const r = await AutoRoll.updateOne(free, { $set: { at }, $setOnInsert: { batch: b._id, key: "", marks: [], shut: [] } }, { upsert: true });
    if (r.upsertedCount || r.modifiedCount) await wake(_id, at);
  } catch (e) { if (!isTwin(e)) throw e; }
}
/** The teacher took back "No class today", so today's plan stands again if its time is still to come. */
export async function planAgain(b: Pick<BatchDoc, "_id" | "slots" | "autoRoll">) { await AutoRoll.deleteOne({ _id: idToday(String(b._id)), session: null }); await planClass(b); }
export async function planToday() {
  const all = await Batch.find({ archivedAt: null, autoRoll: { $ne: false }, "slots.day": weekdayOf(dayKey(new Date())), "students.0": { $exists: true } } as object).select("slots autoRoll").lean<BatchDoc[]>();
  for (const b of all) await planClass(b);
}
/** The teacher has gone live. That is the beginning now, whatever the timetable says. */
export async function planLive(b: Pick<BatchDoc, "_id" | "slots" | "autoRoll">, session: Pick<LiveSessionDoc, "_id" | "startedAt">) {
  if (b.autoRoll === false) return;
  const _id = idToday(String(b._id)), at = askAt(b.slots, new Date(session.startedAt));
  try {
    // Asked by the timetable a moment ago, because the class started late: the card goes, and comes again when they are all there. What was tapped stays.
    await AutoRoll.updateOne({ _id, status: { $ne: "done" } }, { $set: { status: "waiting", at, session: session._id }, $unset: { claimedAt: 1 }, $setOnInsert: { batch: b._id, key: "", marks: [], shut: [] } }, { upsert: true });
  } catch (e) { if (isTwin(e)) return; throw e; }
  // In the room nobody opens the live class at all. It mustn't end for being empty before they have been asked.
  await LiveSession.updateOne({ _id: session._id }, { $set: { rollDue: at }, $max: { emptyAt: new Date(+at + ASK_FOR_MS + EMPTY_MS / 2) } });
  await wake(_id, at);
}

/* ---- What ---- */
interface Next { set: Partial<AutoRollDoc>; /** Said once it is written down, so nobody comes to a card that isn't there yet. */ tell?: () => void }
const OFF: Next = { set: { status: "off" } };
const statusOf = (r: RegisterDoc | null) => new Map(r?.held ? r.marks.map((m) => [String(m.student), m.mark]) : []);
const askPush = (b: Class, to: (Id | string)[], until: Date) => push(to, { title: "Mark your attendance", body: `${b.name}: one tap if you are in class. Open until ${fmtTimeShort(until)}.`, href: `/classes/${String(b._id)}?attendance=1`, channel: "reminders", tag: `roll:${String(b._id)}`, card: true });
const tellTeacher = (b: Class, title: string, body: string) => push([b.teacherId], { title, body, href: `/classes/${String(b._id)}/attendance`, channel: "reminders", tag: `roll-done:${String(b._id)}`, card: true });

async function open(p: AutoRollDoc, b: Class, now: Date): Promise<Next> {
  const register = await Register.findById(p._id).lean<RegisterDoc>(), given = statusOf(register), id = String(b._id);
  const left = b.students.map(String).filter((s) => !given.has(s)); // whoever came into the live class has their mark already
  if ((register && !register.held) || !left.length) return OFF;
  const session = await LiveSession.findOne({ batch: b._id, ...stillLive(+now) } as object).lean<LiveSessionDoc>(), until = new Date(+now + ASK_FOR_MS);
  const here = [...given].filter(([, m]) => isAttended(m)).map(([student, m]) => ({ student, at: now, how: (m === "online" ? "online" : "offline") as Here })), shut = [...given].filter(([, m]) => !isAttended(m)).map(([s]) => s);
  if (session) {
    const due = askAt(b.slots, new Date(session.startedAt));
    if (+due > +now + 5000) return { set: { status: "waiting", at: due, session: session._id } };
    // The teacher has asked by hand. An open card gets its end, and one they closed themselves is theirs.
    if (session.roll) {
      if (session.roll.closedAt) return OFF;
      await LiveSession.updateOne({ _id: session._id, "roll.key": session.roll.key }, { $set: { "roll.until": until } });
      return { set: { status: "open", at: until, session: session._id }, tell: () => poke(id) };
    }
    if (!(await openRoll(session, String(session.teacher), { until, marks: here, shut }))) throw new Error("The card is being opened by somebody else.");
    return { set: { status: "open", at: until, session: session._id }, tell: () => { poke(id); askPush(b, left, until); } };
  }
  const time = +now, day = p._id.slice(-10), on = slotsOn(b.slots, day).find((s) => +slotTime(day, s.start) + ASK_AFTER_MS <= time + 5000 && +slotTime(day, s.end) > time);
  if (!on) return OFF; // the live class is over already, or the timetable was changed
  return {
    set: { status: "open", at: until, session: null, key: String(new Types.ObjectId()), openedAt: now, marks: here as unknown as AutoRollDoc["marks"], shut: shut as unknown as Id[] },
    tell: () => { askPush(b, left, until); tellTeacher(b, `Attendance is open in ${b.name}`, `Your students can mark themselves until ${fmtTimeShort(until)}. No class today? Say so here, and nobody is marked.`); },
  };
}

async function settle(p: AutoRollDoc, b: Class, now: Date): Promise<Next> {
  if (p.session) {
    const s = await LiveSession.findOneAndUpdate({ _id: p.session, status: "live", "roll.closedAt": null, "roll.until": { $ne: null } } as object, { $set: { "roll.closedAt": now } }).select("_id").lean();
    // Closed by the teacher, asked again by hand, or the class ended before its time was up. Then nobody is judged by it. A step that broke off halfway finds its own end there.
    if (!s && !(await LiveSession.exists({ _id: p.session, "roll.until": { $ne: null }, "roll.closedAt": { $ne: null }, $expr: { $gte: ["$roll.closedAt", "$roll.until"] } } as object))) return OFF;
    poke(String(b._id));
  }
  const register = await Register.findById(p._id).lean<RegisterDoc>(), given = statusOf(register), all = b.students.map(String), left = all.filter((s) => !given.has(s)), came = all.filter((s) => given.has(s) && isAttended(given.get(s)!)).length;
  if (register && !register.held) return OFF;
  // With a live class there was a class for sure. A timetable can be wrong on a holiday, so there it takes a quarter of them.
  const enough = p.session ? Math.min(1, all.length) : Math.min(all.length, Math.max(2, Math.ceil(all.length / 4)));
  if (came < enough) return { set: { status: "off" }, tell: () => tellTeacher(b, `Was there a class in ${b.name}?`, `${came ? `Only ${came} of ${all.length}` : "Nobody"} marked attendance, so nobody was marked absent. Take it yourself, or choose No class today.`) };
  const busy = await writersAmong(left), absent = left.filter((s) => !busy.has(s));
  // Each on its own and only while they have no mark, so a tap in the same second always wins.
  if (absent.length) await Register.bulkWrite(absent.map((student) => ({ updateOne: { filter: { _id: p._id, held: true, "marks.student": { $ne: student } }, update: { $push: { marks: { student, mark: "absent" } } } } })) as never, { ordered: false });
  return { set: { status: "done" }, tell: () => {
    tellTeacher(b, `Attendance is done in ${b.name}`, `${[`${came} here`, absent.length && `${absent.length} absent`, busy.size && `${busy.size} not asked, because they are writing an exam`].filter(Boolean).join(", ")}. You can change any mark.`);
    if (absent.length) push(absent, { title: `You are marked absent in ${b.name}`, body: "Were you there? Tell your teacher, who can put it right.", href: `/classes/${String(b._id)}/attendance`, channel: "reminders", tag: `roll:${String(b._id)}` });
  } };
}

/** Does what is due for one class. Only one of those who try gets it, and a step that broke off is taken up again after two minutes. */
export async function stepRoll(id: string) {
  const now = new Date(), claim = { _id: id, claimedAt: now };
  const p = await AutoRoll.findOneAndUpdate({ _id: id, status: ACTIVE, at: { $lte: now }, $or: [{ claimedAt: null }, { claimedAt: { $lt: new Date(+now - STUCK_MS) } }] } as object, { $set: { claimedAt: now } }, { returnDocument: "after" }).lean<AutoRollDoc>();
  if (!p) return;
  const b = await Batch.findById(p.batch).select(FIELDS).lean<Class>();
  const next = !b || b.archivedAt || b.autoRoll === false || !b.students.length ? OFF : p.status === "waiting" ? await open(p, b, now) : await settle(p, b, now);
  // Nothing is written or said when the teacher has chosen No class in the meantime.
  if (!(await AutoRoll.updateOne(claim, { $set: next.set, $unset: { claimedAt: 1 } })).matchedCount) return;
  next.tell?.();
  if (next.set.at) await wake(id, next.set.at);
}
/** What the queue runs. It may come early or twice. */
export async function wokenRoll(id: string) {
  await stepRoll(id);
  const p = await AutoRoll.findOne({ _id: id, status: ACTIVE }).select("at").lean<AutoRollDoc>();
  if (p && +new Date(p.at) <= Date.now()) throw new Error("It is still on its way."); // the queue tries again a little later
}
/** Everything that is due, and once a day the plan for the day. A few rows for each class are all there ever is, so it needs no index. */
export async function rollsDue() {
  for (const p of await AutoRoll.find({ status: ACTIVE, at: { $lte: new Date() } }).select("_id").sort({ at: 1 }).limit(20).lean<AutoRollDoc[]>()) await stepRoll(p._id).catch((e) => fault("attendance", e));
}
export const forgetRolls = () => AutoRoll.deleteMany({ at: { $lt: new Date(`${addDays(dayKey(new Date()), -KEPT_DAYS)}T00:00:00+05:30`) } });
let looked = 0, planned = "";
/** The net under the queue, while anybody has CodeCitadel open. Two small reads, at most every 20 seconds. The second ends live classes that nobody is in. */
export function sweepRolls() {
  if (Date.now() - looked < 20_000) return;
  looked = Date.now();
  after(async () => {
    try { const day = dayKey(new Date()); if (planned !== day) { await planToday(); planned = day; } await rollsDue(); await endEmpty(); } catch (e) { console.warn("[attendance]", e instanceof Error ? e.message : e); }
  });
}

/** For the teacher's page: what happens by itself today, or nothing. */
export async function autoRollToday(b: Pick<BatchDoc, "_id" | "students" | "autoRoll">): Promise<{ state: "waiting" | "open"; at: number; marked: number; of: number } | null> {
  if (b.autoRoll === false) return null;
  const p = await AutoRoll.findOne({ _id: idToday(String(b._id)), status: ACTIVE }).lean<AutoRollDoc>(); if (!p) return null;
  const given = p.status === "open" ? statusOf(await Register.findById(p._id).lean<RegisterDoc>()) : new Map<string, never>(), all = b.students.map(String);
  return { state: p.status as "waiting" | "open", at: +new Date(p.at), marked: all.filter((s) => given.has(s) && isAttended(given.get(s)!)).length, of: all.length };
}
