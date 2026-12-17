"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText } from "@/lib/action";
import { Group, Post, User } from "@/lib/models";
import { rateLimit } from "@/lib/rate-limit";
import { roleOf } from "@/lib/admins";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { GroupDoc, UserDoc } from "@/lib/types";
import { mayWrite } from "../community";
import { checkPost } from "../moderate";

const OWN = 3, ALL = 60;
const refresh = () => revalidatePath("/community", "layout");
const fields = { name: zText(40, "The name").refine((s) => s.length >= 3, "Use at least 3 letters for the name."), about: zOptional(200) };
const alike = (name: string) => ({ name: { $regex: `^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}$`, $options: "i" } });

export async function createGroup(input: unknown) {
  return run([], z.object(fields), input, async ({ name, about }, user) => {
    await mayWrite(user);
    await rateLimit("group", user.id, 6, 86_400);
    if (!isStaff(user) && (await Group.countDocuments({ owner: user.id })) >= OWN) throw new UserError(`You can run ${OWN} groups at a time.`);
    if ((await Group.estimatedDocumentCount()) >= ALL) throw new UserError("There are a lot of groups already. Join one of those.");
    if (await Group.exists(alike(name))) throw new UserError("A group with that name exists. Join it instead.");
    await checkPost(user, { texts: [`A new group in the community called "${name}".`, about], own: name });
    const g = await Group.create({ name, about, owner: user.id, members: [user.id] } as object);
    refresh();
    return { message: "Group created", data: String(g._id) };
  });
}
async function managed(id: string, user: ReadyUser) {
  const g = await Group.findById(id).select("owner name").lean<GroupDoc>();
  if (!g) throw new UserError("That group has been deleted.");
  if (String(g.owner) !== user.id && !isStaff(user)) throw new UserError("Only the person who made this group can change it.");
  return g;
}
export async function editGroup(input: unknown) {
  return run([], z.object({ id: zId, ...fields }), input, async ({ id, name, about }, user) => {
    await mayWrite(user);
    await managed(id, user);
    if (await Group.exists({ ...alike(name), _id: { $ne: id } })) throw new UserError("Another group has that name.");
    await checkPost(user, { texts: [`A group in the community called "${name}".`, about], own: name });
    await Group.updateOne({ _id: id }, { $set: { name, about } });
    refresh();
    return { message: "Saved" };
  });
}
export async function joinGroup(input: unknown) {
  return run([], z.object({ id: zId, on: z.boolean() }), input, async ({ id, on }, user) => {
    await rateLimit("react", user.id, 120, 600);
    const r = await Group.updateOne({ _id: id }, { [on ? "$addToSet" : "$pull"]: { members: user.id } });
    if (!r.matchedCount) throw new UserError("That group has been deleted.");
    refresh();
  });
}
export async function removeFromGroup(input: unknown) {
  return run(["teacher", "admin"], z.object({ groupId: zId, userId: zId }), input, async ({ groupId, userId }) => {
    const target = await User.findById(userId).select("role email").lean<UserDoc>();
    if (!target) throw new UserError("That person doesn't exist.");
    if (roleOf(target) !== "student") throw new UserError("Teachers cannot be removed from a group.");
    await Group.updateOne({ _id: groupId }, { $pull: { members: userId } });
    refresh();
    return { message: "Student removed from the group" };
  });
}
/** Posts outlive their group: they go back to being ordinary posts. */
export async function deleteGroup(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    await managed(id, user);
    await Group.deleteOne({ _id: id });
    await Post.updateMany({ group: id }, { $set: { group: null } }, { timestamps: false });
    refresh();
    return { message: "Group deleted" };
  });
}
