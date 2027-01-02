import "server-only";
import { isValidObjectId } from "mongoose";
import { isOpen, isUrgent, lettersReport, LETTER_STATES, OPEN_STATES, type LetterKind, type LetterTopic, type LetterView, type OfficeLetter } from "@/lib/letters";
import { Batch, Letter, User } from "@/lib/models";
import { can } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type { BatchDoc, LetterDoc, UserDoc } from "@/lib/types";
import { facesOf } from "./once";

type Faces = Awaited<ReturnType<typeof facesOf>>;
/** What both sides may see. The office's note and whether it still has to answer are never in here. */
const view = (l: LetterDoc, faces: Faces): LetterView => ({
  id: String(l._id), kind: l.kind, topic: l.topic, title: l.title, text: l.text, state: l.state, at: new Date(l.createdAt).toISOString(), news: l.news,
  steps: l.steps.map((s) => ({ office: s.office, name: (s.by && faces.get(String(s.by))?.name) || (s.office ? "The office" : "Student"), text: s.text, to: s.to ?? null, at: new Date(s.at).toISOString() })),
});
const people = (rows: LetterDoc[]) => facesOf(rows.flatMap((l) => [l.by, ...l.steps.flatMap((s) => s.by ?? [])]));

/** What one student wrote, the latest news first. */
export async function myLetters(user: ReadyUser): Promise<LetterView[]> {
  const rows = await Letter.find({ by: user.id }).select("-note").sort({ lastAt: -1 }).limit(100).lean<LetterDoc[]>(), faces = await people(rows);
  return rows.map((l) => view(l, faces));
}
export async function myLetter(user: ReadyUser, id: string) {
  const row = isValidObjectId(id) ? await Letter.findOne({ _id: id, by: user.id }).select("-note").lean<LetterDoc>() : null;
  return row && view(row, await people([row]));
}

/** What the inbox can be narrowed to. `waiting` is what somebody in the office has to do something about. */
export type InboxView = "waiting" | "open" | "done" | "all";
const WAITS = { $or: [{ state: "sent" }, { waits: true, state: { $in: OPEN_STATES } }] }, OPEN = { state: { $in: OPEN_STATES } }, DONE = { state: { $in: LETTER_STATES.filter((s) => !isOpen(s)) } };
const WHICH: Record<InboxView, object> = { waiting: WAITS, open: OPEN, done: DONE, all: {} };
export interface InboxQuery { show: InboxView; kind?: LetterKind; topic?: LetterTopic; q?: string; most: number }
const plain = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
export async function inbox({ show, kind, topic, q, most }: InboxQuery) {
  // A name is looked for as well, so "Aarav" finds what Aarav wrote.
  const like = q ? { $regex: plain(q), $options: "i" } : null, named = like ? await User.find({ name: like, role: { $in: ["student", "tester"] } } as object).select("_id").limit(200).lean<UserDoc[]>() : [];
  const narrow = { ...(kind && { kind }), ...(topic && { topic }), ...(like && { $and: [{ $or: [{ title: like }, { text: like }, { by: { $in: named.map((u) => u._id) } }] }] }) };
  const [rows, ...counts] = await Promise.all([
    Letter.find({ ...narrow, ...WHICH[show] } as object).sort(show === "waiting" ? { lastAt: 1 } : { lastAt: -1 }).limit(most + 1).lean<LetterDoc[]>(),
    ...(Object.keys(WHICH) as InboxView[]).map((w) => Letter.countDocuments({ ...narrow, ...WHICH[w] } as object)),
  ]);
  const shown = await forOffice(rows.slice(0, most)), count = Object.fromEntries((Object.keys(WHICH) as InboxView[]).map((w, i) => [w, counts[i]!])) as Record<InboxView, number>;
  // Somebody's safety comes before how long a letter has waited.
  return { rows: show === "waiting" ? [...shown].sort((a, b) => Number(isUrgent(b)) - Number(isUrgent(a))) : shown, more: rows.length > most, count };
}
async function forOffice(rows: LetterDoc[]): Promise<OfficeLetter[]> {
  const ids = [...new Set(rows.map((l) => String(l.by)))], [faces, classes] = await Promise.all([people(rows), ids.length ? Batch.find({ students: { $in: ids }, archivedAt: null }).select("name students").lean<BatchDoc[]>() : []]);
  return rows.map((l) => { const id = String(l.by), who = faces.get(id); return { ...view(l, faces), note: l.note, waits: l.waits, by: { id, name: who?.name ?? "Former student", photo: who?.photo, classes: classes.filter((c) => c.students.some((s) => String(s) === id)).map((c) => c.name) } }; });
}
export async function officeLetter(id: string) {
  const row = isValidObjectId(id) ? await Letter.findById(id).lean<LetterDoc>() : null;
  return row && (await forOffice([row]))[0]!;
}

const COUNTED = "kind topic state waits createdAt answeredAt doneAt";
/** The numbers for the last `days`, and who has waited longest. */
export async function deskNumbers(days: number) {
  const since = new Date(Date.now() - Math.max(days, 7) * 86_400_000);
  const [all, oldest] = await Promise.all([
    Letter.find({ $or: [{ createdAt: { $gte: since } }, { doneAt: { $gte: since } }, OPEN] } as object).select(COUNTED).lean<LetterDoc[]>(),
    inbox({ show: "waiting", most: 5 }),
  ]);
  return { ...lettersReport(all, days), oldest: oldest.rows };
}
/** The number beside the menu: answers a student hasn't read, or letters the office has to answer. */
export async function lettersNews(user: ReadyUser) {
  if (can(user, "letters:manage")) return Letter.countDocuments(WAITS as object);
  return user.role === "student" || user.role === "tester" ? Letter.countDocuments({ by: user.id, news: true }) : 0;
}
/** Everybody who looks after these. */
export const officePeople = async () => (await User.find({ role: { $in: ["admin", "management", "management_plus"] }, isApproved: { $ne: false } } as object).select("role permissions").lean<UserDoc[]>()).filter((u) => can({ role: u.role as never, permissions: u.permissions }, "letters:manage")).map((u) => u._id);
