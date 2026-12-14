"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText, zUrl } from "@/lib/action";
import { Member, Notice, Post, PostImage, Reply, User } from "@/lib/models";
import { KINDS } from "@/lib/post-kinds";
import { rateLimit } from "@/lib/rate-limit";
import type { ReadyUser } from "@/lib/session";
import type { Id, MemberDoc, PostDoc, ReplyDoc, UserDoc } from "@/lib/types";
import { counts } from "@/lib/unlock";
import { checkPost } from "../moderate";
import { canModerate, onePost, refuseInExam, repliesTo } from "../community";

const refresh = () => revalidatePath("/community", "layout");
const MAX_PHOTO = 200_000;
/** Photos share the free 512 MB database with everything else, so together they may use about 240 MB. */
const MAX_PHOTOS = 1200;
const tagsIn = (text: string) => [...new Set([...text.matchAll(/(?:^|\s)#([\p{L}\p{N}_]{2,30})/gu)].map((m) => m[1]!.toLowerCase()))].slice(0, 5);

async function mayWrite(user: ReadyUser) {
  const [me] = await Promise.all([Member.findById(user.id).select("paused").lean<MemberDoc>(), refuseInExam(user)]);
  if (me?.paused) throw new UserError("A teacher has paused your posting. Talk to them about it.");
}
/** One notice per person, kind and post. Liking twice moves the first one up instead of adding another. */
async function tell(to: Id | string, user: ReadyUser, kind: "like" | "reply" | "follow", post: string | null = null) {
  if (String(to) === user.id) return;
  await Notice.updateOne({ to: String(to), from: user.id, kind, post } as object, { $set: { at: new Date() } }, { upsert: true });
}

const postSchema = z.object({
  kind: z.enum(KINDS).default("talk"),
  text: zOptional(1000), code: z.string().max(4000, "Code can be at most 4000 characters.").default(""),
  image: z.object({ data: z.string().max(280_000, "That photo is too large."), width: z.number().int().min(1).max(4000), height: z.number().int().min(1).max(4000) }).nullish(),
});
export async function createPost(input: unknown) {
  return run([], postSchema, input, async ({ kind, text, code, image }, user) => {
    if (!text && !code.trim() && !image) throw new UserError("Write something, or add a photo or some code.");
    await mayWrite(user);
    await rateLimit("post", user.id, 12, 3600);
    let saved: PostDoc["image"] = null, data: Buffer | null = null;
    if (image) {
      data = Buffer.from(image.data, "base64");
      if (data.length > MAX_PHOTO || data.length < 100 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw new UserError("That photo couldn't be read. Try another one.");
      await rateLimit("photo", user.id, 10, 86_400);
      if ((await PostImage.estimatedDocumentCount()) >= MAX_PHOTOS) throw new UserError("There's no space left for photos. Post without one, and tell the office.");
    }
    await checkPost(user, { texts: [text, code], photo: data });
    if (image && data) {
      const made = await PostImage.create({ owner: user.id, data });
      saved = { id: made._id as PostDoc["_id"], width: image.width, height: image.height };
    }
    const post = await Post.create({ author: user.id, kind, text, code: code.trimEnd(), tags: tagsIn(text), image: saved });
    refresh();
    // The menu on every page shows what is locked, so it has to be drawn again.
    const opened = user.role === "student" && counts({ text, code, image });
    if (opened) revalidatePath("/", "layout");
    return { message: opened ? "Posted 🎉 Labs, notes, interviews and practice are open" : "Posted", data: await onePost(String(post._id), user) };
  });
}

const toggle = z.object({ id: zId, on: z.boolean() });
async function setMark(input: unknown, field: "likes" | "saves") {
  return run([], toggle, input, async ({ id, on }, user) => {
    await rateLimit("react", user.id, 120, 600);
    const before = await Post.findOneAndUpdate({ _id: id }, { [on ? "$addToSet" : "$pull"]: { [field]: user.id } }, { timestamps: false }).select("author").lean<PostDoc>();
    if (!before) throw new UserError("That post has been removed.");
    if (field === "likes" && on) await tell(before.author, user, "like", id);
  });
}
export async function likePost(input: unknown) { return setMark(input, "likes"); }
export async function savePost(input: unknown) { return setMark(input, "saves"); }

export async function replyTo(input: unknown) {
  return run([], z.object({ id: zId, text: zText(600, "Your reply") }), input, async ({ id, text }, user) => {
    await mayWrite(user);
    await rateLimit("reply", user.id, 40, 3600);
    await checkPost(user, { texts: [text] });
    const post = await Post.findOneAndUpdate({ _id: id }, { $inc: { replies: 1 } }).select("author").lean<PostDoc>();
    if (!post) throw new UserError("That post has been removed.");
    await Reply.create({ post: id, author: user.id, text });
    await tell(post.author, user, "reply", id);
    refresh();
    return { data: await repliesTo(id, user) };
  });
}

async function mayRemove(authorId: unknown, user: ReadyUser) {
  if (String(authorId) === user.id) return;
  const author = await User.findById(authorId).select("role").lean<UserDoc>();
  if (!canModerate(user, author?.role ?? "student")) throw new UserError("You can only delete your own posts.");
}
export async function deletePost(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    const post = await Post.findById(id).select("author image").lean<PostDoc>();
    if (!post) return;
    await mayRemove(post.author, user);
    await Post.deleteOne({ _id: id });
    await Promise.all([Reply.deleteMany({ post: id }), Notice.deleteMany({ post: id }), post.image && PostImage.deleteOne({ _id: post.image.id })]);
    refresh();
    return { message: "Post deleted" };
  });
}
export async function deleteReply(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    const reply = await Reply.findById(id).select("author post").lean<ReplyDoc>();
    if (!reply) return;
    await mayRemove(reply.author, user);
    if ((await Reply.deleteOne({ _id: id })).deletedCount) await Post.updateOne({ _id: reply.post }, { $inc: { replies: -1 } });
    refresh();
  });
}
export async function report(input: unknown) {
  return run([], z.object({ id: zId, what: z.enum(["post", "reply"]) }), input, async ({ id, what }, user) => {
    await rateLimit("report", user.id, 20, 3600);
    const add = { $addToSet: { reports: user.id } };
    await (what === "post" ? Post.updateOne({ _id: id }, add, { timestamps: false }) : Reply.updateOne({ _id: id }, add, { timestamps: false }));
    return { message: "Thanks. A teacher will look at it." };
  });
}
export async function clearReports(input: unknown) {
  return run(["teacher", "admin"], z.object({ id: zId, what: z.enum(["post", "reply"]) }), input, async ({ id, what }, user) => {
    const row = what === "post" ? await Post.findById(id).select("author").lean<PostDoc>() : await Reply.findById(id).select("author").lean<ReplyDoc>();
    if (!row) return;
    const author = await User.findById(row.author).select("role").lean<UserDoc>();
    if (!canModerate(user, author?.role ?? "student")) throw new UserError("Only the office can review this one.");
    await (what === "post" ? Post.updateOne({ _id: id }, { $set: { reports: [] } }) : Reply.updateOne({ _id: id }, { $set: { reports: [] } }));
    refresh();
    return { message: "Kept" };
  });
}

export async function follow(input: unknown) {
  return run([], toggle, input, async ({ id, on }, user) => {
    if (id === user.id) throw new UserError("You can't follow yourself.");
    await rateLimit("react", user.id, 120, 600);
    if (on && !(await User.exists({ _id: id, role: { $ne: null } }))) throw new UserError("That person has left.");
    await Member.updateOne({ _id: user.id }, on ? { $addToSet: { following: id } } : { $pull: { following: id } }, { upsert: true });
    if (on) await tell(id, user, "follow");
    refresh();
  });
}
export async function saveBio(input: unknown) {
  return run([], z.object({ bio: zOptional(160), link: z.union([z.literal(""), zUrl.max(200, "That link is too long.")]).default("") }), input, async ({ bio, link }, user) => {
    await mayWrite(user);
    await rateLimit("bio", user.id, 10, 3600);
    if (bio || link) await checkPost(user, { texts: [bio, link] });
    await Member.updateOne({ _id: user.id }, { $set: { bio, link } }, { upsert: true });
    refresh();
    return { message: "Profile saved" };
  });
}
export async function pausePosting(input: unknown) {
  return run(["teacher", "admin"], toggle, input, async ({ id, on }, user) => {
    const target = await User.findById(id).select("role").lean<UserDoc>();
    if (!target || id === user.id || !canModerate(user, target.role)) throw new UserError("You can't change this person's access.");
    await Member.updateOne({ _id: id }, { $set: { paused: on, strikes: [] } }, { upsert: true });
    refresh();
    return { message: on ? "Posting paused" : "Posting allowed again" };
  });
}
export async function markSeen() {
  return run([], z.object({}), {}, async (_d, user) => {
    await Member.updateOne({ _id: user.id }, { $set: { seenAt: new Date() } }, { upsert: true });
  });
}
