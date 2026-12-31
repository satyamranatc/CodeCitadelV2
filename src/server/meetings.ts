import "server-only";
import { cache } from "react";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { fmtDay, fmtTimeShort } from "@/lib/format";
import { meetPath, readCode, type MeetingView } from "@/lib/meeting";
import { LiveSession, Meeting } from "@/lib/models";
import { seesInstitute } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import { SITE_URL } from "@/lib/site";
import type { AnyId, Id, MeetingDoc } from "@/lib/types";
import { activeSession } from "./live";
import { runsMeeting } from "./meeting-door";
import { facesOf } from "./once";
import { stillLive } from "./classes";

/** "Sat, 3 Jan, 5:00 PM", in India time like every time here. */
export const meetingTime = (at: Date | string) => `${new Intl.DateTimeFormat("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" }).format(new Date(at))}, ${fmtDay(at)}, ${fmtTimeShort(at)}`;
export const meetingUrl = (code: string) => `${SITE_URL}${meetPath(code)}`;

/** The meeting behind a link, or null when it was taken away or never was one. Asked by the page and by what WhatsApp shows of it. */
export const meetingBy = cache(async (raw: string) => { const code = readCode(raw); return code ? (await connectDb(), Meeting.findOne({ code, closedAt: null }).lean<MeetingDoc>()) : null; });
/** Whether it has started. Everybody who waits asks again and again, so one answer serves them all for a moment. */
export const meetingLive = (id: AnyId) => cached(`meeting-live:${id}`, 2000, async () => ({ on: Boolean(await activeSession(id)) })).then((r) => r.on);

/** Somebody's own meetings, or all of the institute's for whoever looks after it. The next one comes first, then those without a time, then the ones that are over. */
export async function listMeetings(user: ReadyUser): Promise<MeetingView[]> {
  await connectDb();
  const all = await Meeting.find({ closedAt: null, ...(!seesInstitute(user) && { $or: [{ teacherId: user.id }, { by: user.id }] }) } as object).sort({ _id: -1 }).limit(200).lean<MeetingDoc[]>(), ids = all.map((m) => m._id);
  const [faces, live, held] = await Promise.all([
    facesOf(all.map((m) => m.teacherId)),
    LiveSession.find({ batch: { $in: ids }, ...stillLive() } as object).select("batch").lean<{ batch: Id }[]>(),
    LiveSession.aggregate<{ _id: Id; at: Date }>([{ $match: { batch: { $in: ids }, status: "ended" } }, { $group: { _id: "$batch", at: { $max: "$startedAt" } } }]),
  ]);
  const on = new Set(live.map((l) => String(l.batch))), last = new Map(held.map((h) => [String(h._id), h.at])), now = Date.now();
  const rows = all.map((m) => { const id = String(m._id); return { id, code: m.code, title: m.title, url: meetingUrl(m.code), teacherId: String(m.teacherId), teacher: faces.get(String(m.teacherId))?.name ?? "Teacher", at: m.at ? new Date(m.at).toISOString() : null, large: m.large, live: on.has(id), last: last.has(id) ? new Date(last.get(id)!).toISOString() : null, mine: runsMeeting(m, user) }; });
  const place = (m: MeetingView) => (m.live ? 0 : m.at && !isOver(m.at, now) ? 1 : m.at ? 3 : 2);
  return rows.sort((a, b) => place(a) - place(b) || (place(a) === 1 ? +new Date(a.at!) - +new Date(b.at!) : place(a) === 3 ? +new Date(b.at!) - +new Date(a.at!) : 0));
}
/** A planned time counts as past two hours after it, so a meeting that starts late is still the next one. */
const OVER_MS = 2 * 3600_000;
export const isOver = (at: string | Date, now = Date.now()) => +new Date(at) + OVER_MS < now;
