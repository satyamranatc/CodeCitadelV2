import "server-only";
import { createHash } from "node:crypto";
import mongoose, { isValidObjectId } from "mongoose";
import { AETHRIA } from "@/lib/aethria";
import { chatCutoff, CHAT_TTL_MS, isChatActive } from "@/lib/chat-retention";
import { Batch, Block, Chat, ChatMessage, ChatReport, Member, User } from "@/lib/models";
import { adminEmails, roleOf } from "@/lib/admins";
import type { Mention } from "@/lib/mentions";
import { seesInstitute } from "@/lib/rbac";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { BatchDoc, BlockDoc, ChatDoc, ChatImage, ChatMessageDoc, ChatReportDoc, Id, MemberDoc, UserDoc } from "@/lib/types";
import { apartFrom, canModerate, inExam, isAethria, isRemovedFromCommunity, type Person } from "./community";
import { facesOf, joinFirst, needsClass } from "./once";
import { onlineIds } from "./presence";

export const MESSAGE_PAGE = 40;
/** How many messages someone may send before the other person has answered. */
export const ASKS = 3;
export interface ChatRow { person: Person; last: string; mine: boolean; at: string; unread: number; isNew: boolean; online: boolean }
export interface FollowingContact { person: Person; /** True when this user can message them right away without waiting for a follow back. */ canChat: boolean; online: boolean }
export interface PhotoView { id: string; width: number; height: number }
export interface MessageView { id: string; mine: boolean; /** Aethria wrote it, in a chat between two other people. */ guest?: true; /** Empty when it is only a photo. */ text: string; mentions?: Mention[]; image?: PhotoView; at: string }
export interface ChatView {
  person: Person; messages: MessageView[]; /** There are older ones. */ more: boolean; gone: string[]; blocked: boolean; online: boolean;
  /** Why nothing can be written here, in words for the person reading. */ shut: string; /** They wrote first and haven't had an answer. */ asking: boolean;
  /** Two students who don't both follow each other yet, and which half is done. */ follow: { mine: boolean; theirs: boolean } | null;
  /** An AI answers here, and everyone who writes is told so. */ ai: boolean; /** They have to join a class before they can write. */ noClass?: true;
  /** Changes whenever anything in the chat does. An open screen sends it back to ask "anything new?". */ v: string;
}

/** The pair's id is worked out from who is signed in, never taken from the browser, so nobody can ask for a chat they aren't in. */
export const chatOf = (a: string, b: string) => [a, b].sort().join(":");
const person = (u: UserDoc): Person => ({ id: String(u._id), name: u.name, role: roleOf(u) ?? "student", photo: u.photo, ...(isAethria(u) && { ai: true as const }) });
export const PERSON_FIELDS = "name role photo isApproved email";
/** Someone who can be written to. Tester accounts are intentionally excluded. */
export const canBeFound = () => ({ $or: [{ role: { $in: ["student", "fellowship", "admin", "management", "management_plus"] as const } }, { role: "teacher" as const, isApproved: true }, { email: { $in: adminEmails() } }] });
export const reachable = (id: string) => (isValidObjectId(id) ? User.findOne({ _id: id, ...canBeFound() }).select(PERSON_FIELDS).lean<UserDoc>() : null);

/** Messages follow the community's rules: shut while an exam runs, for tester accounts, and for anyone a teacher removed. */
export async function messagesShut(user: ReadyUser): Promise<"exam" | "removed" | "tester" | null> {
  if (user.role === "tester") return "tester";
  const [exam, removed] = await Promise.all([inExam(user), isRemovedFromCommunity(user)]);
  return exam ? "exam" : removed ? "removed" : null;
}

/** Said to a student who is in no class yet. They can still read what the office or a teacher sends them. */
export const NEEDS_CLASS = joinFirst("send messages");

export { isAethria };
/** Two students can write to each other once both follow. Teachers, the office and Aethria are open to everyone. Null means nothing is missing. */
export async function followGap(user: ReadyUser, other: UserDoc): Promise<{ mine: boolean; theirs: boolean } | null> {
  if (isStaff(user) || user.role === "fellowship" || roleOf(other) !== "student" || isAethria(other)) return null;
  const [mine, theirs] = await Promise.all([Member.exists({ _id: user.id, following: other._id }), Member.exists({ _id: other._id, following: user.id })]);
  return mine && theirs ? null : { mine: Boolean(mine), theirs: Boolean(theirs) };
}
/** The AI friend, offered to anyone who may write and hasn't written to it or blocked it. */
export async function aethriaFor(user: ReadyUser, soon: ChatRow[] | Promise<ChatRow[]>): Promise<Person | null> {
  const [u, rows, apart, noClass] = await Promise.all([User.findOne({ email: AETHRIA.email }).select(PERSON_FIELDS).lean<UserDoc>(), soon, apartFrom(user.id), needsClass(user)]), id = u && String(u._id);
  return u && !noClass && id !== user.id && !rows.some((r) => r.person.id === id) && !apart.includes(id!) ? person(u) : null;
}

const clearedAt = (c: ChatDoc, id: string) => +new Date(c.cleared?.[id] ?? 0);
/**
 * The list of chats, and a word for the state it is in. An open inbox sends that word back, and while it is still the same one read is
 * enough and `rows` is null. Reading a chat doesn't touch its `updatedAt`, so the unread number counts as well.
 */
export async function chatList(user: ReadyUser, seen?: string): Promise<{ rows: ChatRow[] | null; v: string }> {
  const now = Date.now(), chats = await Chat.find({ people: user.id, "last.at": { $gt: chatCutoff(now) } }).sort({ "last.at": -1 }).limit(80).lean<ChatDoc[]>();
  const v = createHash("sha256").update(JSON.stringify(chats.map((c) => [c._id, stamp(c), c.unread?.[user.id] ?? 0, clearedAt(c, user.id)]))).digest("base64url").slice(0, 16);
  return { rows: v === seen ? null : await rowsOf(user, chats, now), v };
}
export const chatRows = async (user: ReadyUser): Promise<ChatRow[]> => (await chatList(user)).rows!;
async function rowsOf(user: ReadyUser, chats: ChatDoc[], now: number): Promise<ChatRow[]> {
  const apart = await apartFrom(user.id);
  const shown = chats.filter((c) => isChatActive(c.last?.at, clearedAt(c, user.id), now)).map((c) => ({ c, other: String(c.people.find((p) => String(p) !== user.id)) })).filter((x) => !apart.includes(x.other));
  const otherIds = shown.map((x) => x.other);
  const [users, online] = await Promise.all([
    User.find({ _id: { $in: otherIds } }).select(PERSON_FIELDS).lean<UserDoc[]>(),
    onlineIds(otherIds),
  ]);
  const people = new Map(users.map((u) => [String(u._id), person(u)]));
  return shown.flatMap(({ c, other }) => { const p = people.get(other), mine = String(c.last!.from) === user.id; return p ? [{ person: p, last: c.last!.text, mine, at: new Date(c.last!.at).toISOString(), unread: c.unread?.[user.id] ?? 0, isNew: !c.open && String(c.startedBy) !== user.id, online: Boolean(p.ai || online.has(other)) }] : []; });
}
/** People this user follows in Community, offered when they start a new chat. The list itself shows only chats. */
export async function followingContacts(user: ReadyUser): Promise<FollowingContact[]> {
  if (user.role === "tester") return [];
  const [me, apart] = await Promise.all([Member.findById(user.id).select("following").lean<MemberDoc>(), apartFrom(user.id)]);
  const ids = [...new Set((me?.following ?? []).map(String))].filter((id) => id !== user.id && !apart.includes(id)).slice(0, 120);
  if (!ids.length) return [];
  const [users, members, online] = await Promise.all([
    User.find({ _id: { $in: ids }, ...canBeFound(), email: { $ne: AETHRIA.email } }).select(PERSON_FIELDS).lean<UserDoc[]>(),
    Member.find({ _id: { $in: ids } }).select("following removed").lean<MemberDoc[]>(),
    onlineIds(ids),
  ]);
  const byMember = new Map(members.map((m) => [String(m._id), m]));
  const openToStudents = isStaff(user) || user.role === "fellowship";
  return users
    .flatMap((u) => {
      const id = String(u._id), role = roleOf(u) ?? "student", mem = byMember.get(id);
      if (mem?.removed && role === "student") return [];
      const followsBack = Boolean(mem?.following?.some((f) => String(f) === user.id));
      const canChat = openToStudents || role !== "student" || followsBack;
      return [{ person: person(u), canChat, online: online.has(id) }];
    })
    .sort((a, b) => Number(b.canChat) - Number(a.canChat) || Number(b.online) - Number(a.online) || a.person.name.localeCompare(b.person.name));
}
/** How many people have written something this user hasn't read. Only active (non-expired) chats that chatRows shows count, or the menu has a number that nothing can clear. */
export async function unreadChats(user: ReadyUser) {
  const apart = await apartFrom(user.id), cutoff = chatCutoff();
  return Chat.countDocuments({ people: user.id, [`unread.${user.id}`]: { $gt: 0 }, "last.at": { $gt: cutoff }, $expr: { $gt: ["$last.at", { $ifNull: [`$cleared.${user.id}`, new Date(0)] }] }, ...(apart.length && { _id: { $nin: apart.map((id) => chatOf(user.id, id)) } }) });
}

/** Purges chat messages and stale chat summaries older than 6 hours so expired history doesn't linger in the database. */
let lastSweep = 0;
export async function dropExpiredChats(force = false) {
  const now = Date.now();
  if (!force && now - lastSweep < 15 * 60_000) return { messages: 0, chats: 0 };
  lastSweep = now;
  const cutoff = chatCutoff(now);
  const [msgs, chats] = await Promise.all([
    ChatMessage.deleteMany({ createdAt: { $lte: cutoff } }),
    Chat.updateMany({ "last.at": { $lte: cutoff } }, { $set: { last: null, unread: {} } }),
  ]);
  return { messages: msgs.deletedCount ?? 0, chats: chats.modifiedCount ?? 0 };
}

const photo = (i: ChatImage | null | undefined): { image?: PhotoView } => (i ? { image: { id: String(i.id), width: i.width, height: i.height } } : {});
/** What the list of chats says about a message. */
export const lineOf = (m: Pick<ChatMessageDoc, "text" | "image">) => (m.text || (m.image ? "Photo" : "")).slice(0, 120);
const view = (m: ChatMessageDoc, me: string): MessageView => ({ id: String(m._id), mine: String(m.from) === me, ...(!m.chat.includes(String(m.from)) && { guest: true as const }), text: m.text, ...(m.mentions?.length && { mentions: m.mentions }), ...photo(m.image), at: new Date(m.createdAt).toISOString() });
const stamp = (c: Pick<ChatDoc, "updatedAt"> | null) => String(c ? +new Date(c.updatedAt ?? 0) : 0);
/** The one small read behind "anything new?". Most of the time nothing is, and then nothing else is read. */
export const chatStamp = async (user: ReadyUser, otherId: string) => stamp(await Chat.findById(chatOf(user.id, otherId)).select("updatedAt").lean<ChatDoc>());

/**
 * Ids made on two servers in the same second don't have to be in order, so a look for new messages starts a little before the
 * last one seen. Whoever asks puts them together by id, so a message that comes twice shows once.
 */
const OVERLAP_S = 30;
const since = (after: string) => ({ $gt: mongoose.Types.ObjectId.createFromTime(parseInt(after.slice(0, 8), 16) - OVERLAP_S), $ne: new mongoose.Types.ObjectId(after) });
/** One chat. `after` brings only what is new, `before` the page above. Null when there is nobody by that id. */
export async function chatWith(user: ReadyUser, otherId: string, at: { after?: string; before?: string } = {}): Promise<ChatView | null> {
  if (user.role === "tester" || otherId === user.id) return null;
  const other = await reachable(otherId);
  if (!other) return null;
  const id = chatOf(user.id, otherId), [chat, mine, apart, them, me, gap, online, noClass] = await Promise.all([
    Chat.findById(id).lean<ChatDoc>(), Block.exists({ _id: `${user.id}:${otherId}` }), apartFrom(user.id),
    Member.findById(otherId).select("removed").lean<MemberDoc>(), Member.findById(user.id).select("paused").lean<MemberDoc>(), followGap(user, other),
    isAethria(other) ? Promise.resolve(new Set([otherId])) : onlineIds([otherId]), needsClass(user),
  ]);
  // Following each other wouldn't open the chat yet, so it isn't asked for until they are in a class.
  const follow = noClass ? null : gap;
  const name = other.name.split(" ")[0]!, waiting = chat && !chat.open && String(chat.startedBy) === user.id && chat.asks >= ASKS;
  const shut = mine ? `You blocked ${name}.` : apart.includes(otherId) || (them?.removed && roleOf(other) === "student") ? `You can’t message ${name}.` : me?.paused ? "A teacher has paused your posting, so you can’t send messages." : noClass ? NEEDS_CLASS : follow ? (follow.mine ? `You can chat as soon as ${name} follows you back.` : follow.theirs ? `${name} follows you. Follow back to chat.` : `You can chat once you and ${name} follow each other.`) : waiting ? `You can write more once ${name} answers.` : "";
  const cleared = chat ? clearedAt(chat, user.id) : 0, floor = new Date(Math.max(cleared, Date.now() - CHAT_TTL_MS)), oid = (s: string) => new mongoose.Types.ObjectId(s);
  const range = { ...(at.after && since(at.after)), ...(at.before && { $lt: oid(at.before) }) };
  const rows = chat ? await ChatMessage.find({ chat: id, gone: { $ne: true }, ...(Object.keys(range).length && { _id: range }), createdAt: { $gt: floor } }).sort({ _id: -1 }).limit(MESSAGE_PAGE + 1).lean<ChatMessageDoc[]>() : [];
  const isOnline = !mine && !apart.includes(otherId) && (isAethria(other) || online.has(otherId));
  return { person: person(other), messages: rows.slice(0, MESSAGE_PAGE).reverse().map((m) => view(m, user.id)), more: rows.length > MESSAGE_PAGE, gone: chat?.gone ?? [], blocked: Boolean(mine), online: isOnline, shut, asking: Boolean(chat && !chat.open && String(chat.startedBy) !== user.id), follow: mine || apart.includes(otherId) || them?.removed || me?.paused ? null : follow, ai: isAethria(other), ...(noClass && !mine && { noClass: true as const }), v: stamp(chat) };
}

/** The phone app shows words only, so a photo there says what it is and where to see it, and a line from Aethria says that it is hers. */
export const inWords = <C extends { messages: MessageView[] } | null | undefined>(c: C): C => (c ? { ...c, messages: c.messages.map((m) => (m.image ? { ...m, text: `[Photo: open the website to see it] ${m.text}`.trim() } : m.guest ? { ...m, text: `Aethria: ${m.text}` } : m)) } : c);

/** People to write to, by any part of their name. The same names the community already shows. */
export async function findPeople(user: ReadyUser, words: string): Promise<Person[]> {
  if (user.role === "tester") return [];
  const apart = await apartFrom(user.id), safe = words.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return (await User.find({ ...canBeFound(), name: { $regex: safe, $options: "i" }, _id: { $nin: [user.id, ...apart] } }).sort({ name: 1 }).limit(12).select(PERSON_FIELDS).lean<UserDoc[]>()).map(person);
}
export interface ChatClass { id: string; name: string; teacher: string }
/** The office looks for somebody by class. Every open class is there, whoever teaches it. Null for everyone else: they only search by name. */
export async function chatClasses(user: ReadyUser): Promise<ChatClass[] | null> {
  if (!seesInstitute(user)) return null;
  const rows = await Batch.find({ archivedAt: null }).select("name teacherId").sort({ name: 1 }).lean<BatchDoc[]>(), faces = await facesOf(rows.map((b) => b.teacherId));
  return rows.map((b) => ({ id: String(b._id), name: b.name, teacher: faces.get(String(b.teacherId))?.name || "Teacher" }));
}
/** Everyone in one class who can be written to, the teacher first. Null when it isn't theirs to see, or has closed. */
export async function classPeople(user: ReadyUser, classId: string): Promise<Person[] | null> {
  const b = seesInstitute(user) && isValidObjectId(classId) ? await Batch.findOne({ _id: classId, archivedAt: null }).select("teacherId students").lean<BatchDoc>() : null;
  if (!b) return null;
  const hidden = new Set([user.id, ...(await apartFrom(user.id))]), ids = [b.teacherId, ...b.students].filter((id) => !hidden.has(String(id)));
  const people = (await User.find({ $and: [{ _id: { $in: ids } }, canBeFound()] }).select(PERSON_FIELDS).lean<UserDoc[]>()).map(person), leads = (p: Person) => Number(p.id === String(b.teacherId));
  return people.sort((x, y) => leads(y) - leads(x) || x.name.localeCompare(y.name));
}
export async function blockedPeople(user: ReadyUser): Promise<Person[]> {
  const ids = (await Block.find({ by: user.id }).sort({ createdAt: -1 }).limit(200).lean<BlockDoc[]>()).map((b) => b.who);
  return ids.length ? (await User.find({ _id: { $in: ids } }).select(PERSON_FIELDS).lean<UserDoc[]>()).map(person) : [];
}

export interface ReportedMessage { id: string; author: Person; by: Person; text: string; image?: PhotoView; before: { mine: boolean; text: string; image?: PhotoView }[]; at: string }
/** What people reported, for the staff who may look after its writer. Nothing else in a chat is ever shown to staff. */
export async function reportedMessages(user: ReadyUser): Promise<ReportedMessage[]> {
  if (!isStaff(user)) return [];
  const rows = await ChatReport.find().sort({ createdAt: -1 }).limit(100).lean<ChatReportDoc[]>(), ids: Id[] = rows.flatMap((r) => [r.by, r.author]);
  const people = new Map((await User.find({ _id: { $in: ids } }).select(PERSON_FIELDS).lean<UserDoc[]>()).map((u) => [String(u._id), person(u)]));
  return rows.flatMap((r) => { const author = people.get(String(r.author)), by = people.get(String(r.by)); return author && by && author.id !== user.id && canModerate(user, author.role) ? [{ id: r._id, author, by, text: r.text, ...photo(r.image), before: r.before.map((b) => ({ mine: b.mine, text: b.text, ...photo(b.image) })), at: new Date(r.sentAt).toISOString() }] : []; });
}
