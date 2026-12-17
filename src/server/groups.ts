import "server-only";
import mongoose, { isValidObjectId } from "mongoose";
import { Group, Member, User } from "@/lib/models";
import { roleOf } from "@/lib/admins";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { GroupDoc, Id, MemberDoc, Role, UserDoc } from "@/lib/types";

export interface GroupView { id: string; name: string; about: string; members: number; joined: boolean; owns: boolean; canManage: boolean }
export interface GroupMemberView { id: string; name: string; role: Role; photo?: string; isMe: boolean; isFollowed: boolean; canRemove: boolean }
/** Counted in the database, so the list of members never leaves it. */
const rows = (user: ReadyUser, match: object, limit: number) => { const me = new mongoose.Types.ObjectId(user.id); return Group.aggregate<{ _id: unknown; name: string; about: string; owner: unknown; n: number; joined: boolean }>([{ $match: match }, { $project: { name: 1, about: 1, owner: 1, n: { $size: "$members" }, joined: { $in: [me, "$members"] } } }, { $sort: { joined: -1, n: -1, _id: -1 } }, { $limit: limit }]); };
const shape = (user: ReadyUser) => (g: Awaited<ReturnType<typeof rows>>[number]): GroupView => ({ id: String(g._id), name: g.name, about: g.about, members: g.n, joined: g.joined, owns: String(g.owner) === user.id, canManage: String(g.owner) === user.id || isStaff(user) });
export const groupsFor = async (user: ReadyUser) => (await rows(user, {}, 60)).map(shape(user));
export const groupFor = async (id: string, user: ReadyUser) => (isValidObjectId(id) ? ((await rows(user, { _id: new mongoose.Types.ObjectId(id) }, 1)).map(shape(user))[0] ?? null) : null);
export async function groupMembers(id: string, user: ReadyUser): Promise<GroupMemberView[]> {
  if (!isValidObjectId(id)) return [];
  const g = await Group.findById(id).select("members").lean<GroupDoc>();
  if (!g?.members.length) return [];
  const [users, me] = await Promise.all([
    User.find({ _id: { $in: g.members } }).select("name role email photo").sort({ name: 1 }).lean<UserDoc[]>(),
    Member.findById(user.id).select("following").lean<MemberDoc>(),
  ]);
  const followed = new Set((me?.following ?? []).map(String));
  return users.map((u) => {
    const uid = String(u._id), role = roleOf(u) ?? "student";
    return { id: uid, name: u.name, role, photo: u.photo, isMe: uid === user.id, isFollowed: followed.has(uid), canRemove: isStaff(user) && role === "student" && uid !== user.id };
  });
}
export const groupNames = async (ids: Id[]) => new Map(ids.length ? (await Group.find({ _id: { $in: ids } }).select("name").lean<GroupDoc[]>()).map((g) => [String(g._id), g.name]) : []);
export const groupMeta = async (ids: Id[], userId: string) => new Map(ids.length ? (await Group.find({ _id: { $in: ids } }).select("name members").lean<GroupDoc[]>()).map((g) => [String(g._id), { name: g.name, joined: g.members.some((m) => String(m) === userId) }]) : []);
/** Staff can post anywhere. Everyone else joins first. */
export const mayPostIn = async (id: string, user: ReadyUser) => Boolean(await Group.exists({ _id: id, ...(!isStaff(user) && { members: user.id }) }));
