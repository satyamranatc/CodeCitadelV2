"use server";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { run, UserError, zId, zOptional, zText, zUrl } from "@/lib/action";
import { REACTION_KEYS, REACTIONS } from "@/lib/comments";
import { deed } from "@/lib/log";
import { Member, Notice, OUR_POST, Post, PostImage, Reply, User } from "@/lib/models";
import { KINDS } from "@/lib/post-kinds";
import { MAX_POST_IMAGES } from "@/lib/post-format";
import { cleanLink, LIMIT, linkProblem, PICKS, wordsOf } from "@/lib/picks";
import { dayLimit, rateLimit } from "@/lib/rate-limit";
import { zMentions } from "@/lib/mentions";
import { photoBytes, zPhoto, type SentPhoto } from "@/lib/sent-photo";
import { roleOf } from "@/lib/admins";
import { withJi } from "@/lib/names";
import { isManagementRole, isStaffRole, type Role } from "@/lib/rbac";
import { isStaff, type ReadyUser } from "@/lib/session";
import type { Id, PostDoc, ReplyDoc, UserDoc } from "@/lib/types";
import { quality, untilLabel } from "@/lib/unlock";
import { aethriaAnswersReply, aethriaPosts, aethriaReads } from "../aethria";
import { tellTeacherPost } from "../email-notify";
import { forgetReply, noteReply, sendReplyNews } from "../reply-news";
import { checkAgain, checkPost, Unchecked } from "../moderate";
import { keepOpen, unlockOf } from "../unlock";
import { claimVideo, forgetVideo, placeForVideo, readVideo } from "../videos";
import { cloudPhotos, dropMedia, putPhoto, readyVideo } from "@/lib/cloud-photos";
import { mayPostIn } from "../groups";
import { forgetMentions, keepMentions, kept as named, tellMentioned } from "../mentions";
import { push } from "../push";
import { apartFrom, canModerate, commentsOf, mayDelete, mayPost, mayWrite, onePost, repliesTo } from "../community";

const refresh = () => revalidatePath("/community", "layout");
/** Photos share the free 512 MB database with everything else, so together they may use about 240 MB. */
const MAX_PHOTOS = 1200;
const tagsIn = (text: string) => [...new Set([...text.matchAll(/(?:^|\s)#([\p{L}\p{N}_]{2,30})/gu)].map((m) => m[1]!.toLowerCase()))].slice(0, 10);
const cleanTag = (t: string) => t.replace(/^#+/, "").toLowerCase().replace(/[^\p{L}\p{N}_]/gu, "").slice(0, 30);

const DID = { like: "liked your post", repost: "reposted your post", follow: "follows you", react: "reacted to your comment" };
/** One notice per person, kind and post. Liking twice moves the first one up instead of adding another, and only the first one is worth a notification. Of many likes or reactions on one post, one an hour is. For a reaction, `text` is the emoji. */
async function tell(to: Id | string, user: ReadyUser, kind: keyof typeof DID, post: { id: string; text: string } | null = null) {
  if (String(to) === user.id || (await apartFrom(user.id)).includes(String(to))) return;
  const first = (await Notice.updateOne({ to: String(to), from: user.id, kind, post: post?.id ?? null } as object, { $set: { at: new Date(), ...(kind === "react" && { text: post!.text }) } }, { upsert: true })).upsertedCount > 0;
  if (!first || ((kind === "like" || kind === "react") && !(await rateLimit(`${kind}-news`, post!.id, 1, 3600).then(() => true, () => false)))) return;
  push([to], { title: `${user.name} ${DID[kind]}`, body: post ? post.text.trim() || "Open it in Community." : "See their profile, or follow them back.", href: post ? `/community/${post.id}` : `/community/people/${user.id}`, channel: "community", card: true, ...(post && { tag: `${kind}:${post.id}` }) });
}

/** Every photo counts, because each one is looked at by the AI. Teachers may add pictures to a whole list of recommendations in one sitting. */
async function photosToday(user: ReadyUser, n: number) {
  const most = isStaff(user) ? 60 : 10;
  await dayLimit("photo", user.id, most, `You can add ${most} photos a day, and this would be more. Use fewer photos, or add the rest tomorrow.`, n);
}
/** The photos as bytes, once they are sure to be photos and there is room for them. */
async function openPhotos(user: ReadyUser, images: SentPhoto[]) {
  if (!images.length) return [];
  const data = images.map(photoBytes);
  await photosToday(user, data.length);
  if (!cloudPhotos() && (await PostImage.estimatedDocumentCount()) + data.length > MAX_PHOTOS) throw new UserError("There's no space left for photos. Post without one, and tell the office.");
  return data;
}
/** Keeps a photo that has been checked. */
async function keepPhoto(user: ReadyUser, { width, height }: SentPhoto, data: Buffer): Promise<PostDoc["image"]> {
  const made = new PostImage({ owner: user.id }), id = String(made._id);
  // If Cloudinary is down the photo is kept here, and moves over the first time someone looks at it.
  const cloud = cloudPhotos() && (await putPhoto(id, data).then(() => true, (err: Error) => { console.warn("[photo]", err.message); return false; }));
  await PostImage.create({ _id: made._id, owner: user.id, cloud, ...(!cloud && { data }) } as object);
  return { id: made._id as PostDoc["_id"], width, height, cloud };
}
async function dropImage(image: PostDoc["image"] | undefined) {
  if (!image) return;
  await Promise.all([PostImage.deleteOne({ _id: image.id }), (image.cloud || image.video) && dropMedia(image).catch((err: Error) => console.warn("[photo]", err.message))]);
}

/** Before a video: where the browser may send it. It goes straight to Cloudinary, and nobody can see it until it is posted. */
export async function startVideo() {
  return run([], z.object({}), {}, async (_, user) => {
    await mayPost(user);
    await rateLimit("video", user.id, 8, 86_400);
    return { data: await placeForVideo(user.id) };
  });
}
/** Somebody changed their mind before posting. */
export async function dropDraftVideo(input: unknown) { return run([], z.object({ id: zId }), input, async ({ id }, user) => { await forgetVideo(id, user.id); }); }

const postSchema = z.object({
  kind: z.enum(KINDS).default("talk"), group: z.union([z.literal(""), zId]).nullish(),
  /** The post these words are about. */ quote: zId.nullish(),
  text: zOptional(1000), mentions: zMentions, code: z.string().max(4000, "Code can be at most 4000 characters.").default(""),
  tags: z.array(z.string().trim().min(1).max(32)).max(10).default([]),
  image: zPhoto.nullish(), images: z.array(zPhoto).max(MAX_POST_IMAGES, `You can add at most ${MAX_POST_IMAGES} photos per post.`).optional(),
  /** From startVideo, after the video was sent. */ video: zId.nullish(),
  placement: z.object({
    company: z.string().trim().max(120).default(""),
    subject: z.string().trim().max(100).default(""),
    link: z.string().trim().max(500).default(""),
  }).nullish(),
});
export async function createPost(input: unknown) {
  return run([], postSchema, input, async ({ kind, group, text, mentions, code, tags: extraTags, image, images, video, placement, quote }, user) => {
    const sentPhotos = images?.length ? images : image ? [image] : [];
    if (!text && !code.trim() && !sentPhotos.length && !video) throw new UserError("Write something, or add a photo, a video or some code.");
    if (sentPhotos.length && video) throw new UserError("Add photos or a video, not both.");
    let placementDoc: { company: string; subject: string; link?: string } | null = null;
    if (kind === "placement") {
      if (!isManagementRole(user.role) && user.role !== "admin") {
        throw new UserError("Only Management and The Architect can post in Placement.");
      }
      const company = placement?.company?.trim() ?? "";
      const subject = placement?.subject?.trim() ?? "";
      if (!company) throw new UserError("Enter the company name for this placement post.");
      if (!subject) throw new UserError("Enter the subject or skill for this placement post.");
      let cleanLink = placement?.link?.trim() ?? "";
      if (cleanLink) {
        if (!/^https?:\/\//i.test(cleanLink)) cleanLink = `https://${cleanLink}`;
        try {
          const parsed = new URL(cleanLink);
          if (parsed.protocol !== "http:" && parsed.protocol !== "https:") throw new Error();
        } catch {
          throw new UserError("Enter a valid apply or reference link (starting with https://).");
        }
      }
      placementDoc = { company, subject, ...(cleanLink ? { link: cleanLink } : {}) };
    }
    const original = quote ? await toPassOn(quote, user) : null;
    if (original && !text) throw new UserError("Add your words, or choose Repost to share it as it is.");
    await mayPost(user);
    if (user.role !== "fellowship") await rateLimit("post", user.id, 12, 3600);
    if (group && !(await mayPostIn(group, user))) throw new UserError("Join this group first, then post in it.");
    const tags = [...new Set([...tagsIn(text), ...extraTags.map(cleanTag).filter((t) => t.length >= 2)])].slice(0, 10);
    const photoBuffers = await openPhotos(user, sentPhotos);
    const clip = video ? await readVideo(video, user.id) : null;
    // Everything people will be able to read is checked, so nothing can hide in a topic or a company's name.
    const around = [tags.map((t) => `#${t}`).join(" "), placementDoc ? [placementDoc.company, placementDoc.subject, placementDoc.link].filter(Boolean).join("\n") : ""];
    await checkPost(user, { texts: [text, code, ...around], own: [text, code].filter((t) => t.trim()).join("\n\n"), photos: photoBuffers, video: clip }).catch(async (err) => {
      // Nobody could look at them just now, and the person is asked to try again, so these photos don't count for today.
      if (err instanceof Unchecked && sentPhotos.length) await photosToday(user, -sentPhotos.length);
      if (!(err instanceof Unchecked) || user.role !== "student" || !quality({ text, code, image: sentPhotos.length > 0 || video }).ok) throw err;
      await keepOpen(user.id); revalidatePath("/(app)", "layout");
      throw new UserError(`${err.message} Meanwhile, Labs, notes, interviews and practice stay open for a day.`);
    });
    const savedPhotos: NonNullable<PostDoc["image"]>[] = sentPhotos.length
      ? (await Promise.all(sentPhotos.map((p, i) => keepPhoto(user, p, photoBuffers[i]!)))).filter((x): x is NonNullable<PostDoc["image"]> => Boolean(x))
      : [];
    let saved: PostDoc["image"] = savedPhotos[0] ?? null;
    if (video && clip) {
      await claimVideo(video, user.id);
      saved = { id: video as unknown as PostDoc["_id"], width: clip.width, height: clip.height, cloud: true, video: Math.max(1, clip.seconds) };
      after(() => readyVideo(video).catch((err: Error) => console.warn("[video]", err.message)));
    }
    const names = await keepMentions(user, text, mentions);
    const post = await Post.create({ author: user.id, kind, text, ...named(names), code: code.trimEnd(), group: group || null, placement: placementDoc, checkedAt: new Date(), tags, image: saved, ...(savedPhotos.length > 1 && { images: savedPhotos }), ...(original && { repost: original._id }) });
    if (original) await tell(original.author, user, "repost", { id: String(original._id), text: original.text });
    after(async () => {
      await tellMentioned({ from: user, post: String(post._id), text, mentions: names, told: original ? [String(original.author)] : [] });
      // Somebody who called Aethria is waiting for her, so she doesn't wait for the emails. A teacher's post goes to every student, unless it was meant for one group.
      const mails = isStaff(user) && !group ? tellTeacherPost(user, String(post._id), text).catch((err: Error) => console.warn("[teacher post]", err.message)) : null;
      await aethriaReads({ _id: post._id, author: user.id, text, code: code.trimEnd(), kind, tags, image: saved }, { photo: photoBuffers[0] ?? clip?.sheets[0], spoken: clip?.spoken });
      await mails;
      await aethriaPosts();
    });
    refresh();
    // The menu on every page shows what is locked, so it has to be drawn again.
    const good = quality({ text, code, image: saved }), now = user.role === "student" ? await unlockOf(user) : null;
    if (now && good.ok) revalidatePath("/(app)", "layout");
    const message = now?.open && now.until && good.ok ? `Posted. Everything is open, and your next post is due by ${untilLabel(now.until)}` : now && !now.open && !good.ok ? `Posted, but it doesn't open your tools yet. ${good.why}` : "Posted";
    return { message, data: await onePost(String(post._id), user) };
  });
}

const pickSchema = z.object({
  /** Set when a recommendation is changed instead of added. */ id: zId.nullish(), type: z.enum(PICKS),
  title: zText(LIMIT.title, "The title"), link: z.string().trim().max(LIMIT.link, "That link is too long.").default(""), why: zText(LIMIT.why, "Why it is worth it"),
  /** A poster or a cover. Left out it stays as it is, and null takes it away. */ image: zPhoto.nullish(),
});
/** A teacher recommends something, or changes what they recommended. Only its writer may change it; anyone who may delete posts can take it down. */
export async function savePick(input: unknown) {
  return run(["teacher", "management", "management_plus", "admin"], pickSchema, input, async ({ id, type, link, image, ...words }, user) => {
    const problem = linkProblem(type, link);
    if (problem) throw new UserError(problem);
    const mine = { _id: id, author: user.id, kind: "pick" as const };
    if (id && !(await Post.exists(mine))) throw new UserError("You can only change your own recommendations.");
    await mayWrite(user);
    await rateLimit(id ? "edit-post" : "post", user.id, id ? 30 : 12, 3600);
    const pick = { type, title: words.title.replace(/\s+/g, " "), link: cleanLink(link) ?? "", why: words.why }, text = wordsOf(pick), tags = tagsIn(pick.why);
    const [data = null] = image ? await openPhotos(user, [image]) : [];
    await checkPost(user, { texts: [text], photo: data, kind: "pick" });
    const picture = image && data ? await keepPhoto(user, image, data) : null, set = { text, pick, tags, checkedAt: new Date(), ...(image !== undefined && { image: picture }) };
    if (id) {
      const was = await Post.findOneAndUpdate(mine, { $set: set }).select("image").lean<PostDoc>();
      if (!was) { await dropImage(picture); throw new UserError("That post has been removed."); }
      if (image !== undefined) await dropImage(was.image);
      refresh();
      return { message: "Saved", data: await onePost(id, user) };
    }
    const post = await Post.create({ author: user.id, kind: "pick", ...set });
    // No email: a teacher's posts are mailed once a day at most, and a movie shouldn't use up the one that tells students something they need.
    after(async () => { await aethriaReads({ _id: post._id, author: user.id, text, code: "", kind: "pick", tags, image: picture }, { photo: data }); await aethriaPosts(); });
    refresh();
    return { message: "Shared", data: await onePost(String(post._id), user) };
  });
}

/** The heading over someone's own recommendations. Without a title there is no heading. */
export async function savePicksHeading(input: unknown) {
  return run(["teacher", "management", "management_plus", "admin"], z.object({ title: zOptional(LIMIT.heading), about: zOptional(LIMIT.about) }), input, async ({ title, about }, user) => {
    if (!title && about) throw new UserError("Add a title too, or clear both.");
    await mayWrite(user);
    await rateLimit("bio", user.id, 10, 3600);
    if (title) await checkPost(user, { texts: [title, about], kind: "bio" });
    await Member.updateOne({ _id: user.id }, title ? { $set: { picks: { title, about } } } : { $unset: { picks: 1 } }, { upsert: true });
    refresh();
    return { message: "Saved" };
  });
}

const toggle = z.object({ id: zId, on: z.boolean(), /** Whether Aethria would like to ask them for a comment as well. */ nudge: z.boolean().optional() });
async function setMark(input: unknown, field: "likes" | "saves") {
  return run([], toggle, input, async ({ id, on, nudge }, user) => {
    await rateLimit("react", user.id, 120, 600);
    const before = await Post.findOneAndUpdate({ _id: id }, { [on ? "$addToSet" : "$pull"]: { [field]: user.id } }, { timestamps: false }).select("author text").lean<PostDoc>();
    if (!before) throw new UserError("That post has been removed.");
    if (field === "likes" && on) await tell(before.author, user, "like", { id, text: before.text });
    if (nudge && field === "likes" && on && (await mayAddWords(before, user))) return { data: { ji: isStaffRole(user.role) ? withJi(user.name) : "" } };
  });
}
/** Whether a comment from them would be new and welcome: on somebody else's post, where they haven't written yet, and only from somebody who may write now. */
const mayAddWords = async (post: PostDoc, user: ReadyUser) => String(post.author) !== user.id && !(await Reply.exists({ post: post._id, author: user.id })) && !(await apartFrom(user.id)).includes(String(post.author)) && mayPost(user).then(() => true, () => false);
/** The post somebody wants to pass on. Passing on a repost passes on what is inside it, so credit always stays with the writer. */
async function toPassOn(id: string, user: ReadyUser) {
  const found = await Post.findById(id).select("author repost plain text").lean<PostDoc>(), post = found?.plain ? await Post.findById(found.repost).select("author text").lean<PostDoc>() : found;
  if (!post || !(await onePost(String(post._id), user))) throw new UserError("That post has been removed.");
  return post;
}
/** Shares a post again under this person's name, once, or takes that back. */
export async function repost(input: unknown) {
  return run([], toggle, input, async ({ id, on }, user) => {
    if (!on) {
      if ((await Post.deleteOne({ author: user.id, plain: true, repost: id })).deletedCount) await Post.updateOne({ _id: id }, { $inc: { reposts: -1 } }, { timestamps: false });
      refresh(); return { message: "Repost removed" };
    }
    const post = await toPassOn(id, user), key = { author: user.id, plain: true, repost: post._id };
    await mayPost(user);
    await rateLimit("repost", user.id, 30, 3600);
    // Written in one step, so pressing twice can't make two.
    if ((await Post.updateOne(key as object, { $setOnInsert: { text: "", code: "", tags: [], kind: "talk", checkedAt: new Date() } }, { upsert: true })).upsertedCount) {
      await Post.updateOne({ _id: post._id }, { $inc: { reposts: 1 } }, { timestamps: false });
      await tell(post.author, user, "repost", { id: String(post._id), text: post.text });
    }
    refresh(); return { message: "Reposted" };
  });
}
export async function likePost(input: unknown) { return setMark(input, "likes"); }
export async function savePost(input: unknown) { return setMark(input, "saves"); }
/** One emoji on a comment. Another one takes its place, and null takes it back. */
export async function reactTo(input: unknown) {
  return run([], z.object({ id: zId, kind: z.enum(REACTION_KEYS).nullable() }), input, async ({ id, kind }, user) => {
    await rateLimit("react", user.id, 120, 600);
    const mine = `reacts.${user.id}`, on = await Reply.findOneAndUpdate({ _id: id }, kind ? { $set: { [mine]: kind } } : { $unset: { [mine]: 1 } }, { timestamps: false }).select("author post").lean<ReplyDoc>();
    if (!on) throw new UserError("That comment has been deleted.");
    if (kind) await tell(on.author, user, "react", { id: String(on.post), text: REACTIONS[kind][0] });
  });
}

export async function replyTo(input: unknown) {
  return run([], z.object({ id: zId, text: zText(600, "Your comment"), /** The comment being answered. */ to: zId.optional(), /** The first comment on the screen. The phone app sends none and gets them all. */ from: zId.optional(), mentions: zMentions }), input, async ({ id, text, to, from, mentions }, user) => {
    await mayPost(user);
    await rateLimit("reply", user.id, 40, 3600);
    await checkPost(user, { texts: [text], kind: "reply" });
    const [found, asked] = await Promise.all([Post.findById(id).select("author").lean<PostDoc>(), to ? Reply.findOne({ _id: to, post: id }).select("author under").lean<ReplyDoc>() : null]), kept = user.role === "student" ? await apartFrom(user.id) : [], apart = found && kept.includes(String(found.author));
    if (to && (!asked || kept.includes(String(asked.author)))) throw new UserError("That comment has been deleted.");
    const post = !apart && (await Post.findOneAndUpdate({ _id: id }, { $inc: { replies: 1 } }).select("author text").lean<PostDoc>());
    if (!post) throw new UserError("That post has been removed.");
    const under = asked && String(asked.under ?? asked._id), whom = asked?.under && String(asked.author) !== user.id ? asked.author : undefined;
    const names = await keepMentions(user, text, mentions);
    const made = await Reply.create({ post: id, author: user.id, text, ...named(names), ...(under && { under }), ...(whom && { whom }) } as object) as unknown as ReplyDoc;
    // The writer of the post hears of it, and so does whoever is answered. When that is one person, they hear it once.
    const told = [...new Set([String(post.author), ...(asked ? [String(asked.author)] : [])])];
    for (const who of told) {
      const news = { to: who, from: user, post: id, postText: post.text, text, answer: who !== String(post.author) };
      if (await noteReply(news)) after(() => sendReplyNews(news));
    }
    after(() => tellMentioned({ from: user, post: id, text, mentions: names, told }));
    after(() => aethriaAnswersReply(id, { id: user.id, name: user.name }, text, { under: under ?? String(made._id), to: asked ? String(asked.author) : null }));
    refresh();
    return { data: from ? (await commentsOf(id, user, { from })).list : await repliesTo(id, user) };
  });
}

function refuseOthers(authorId: unknown, user: ReadyUser) {
  if (!mayDelete(user, String(authorId))) throw new UserError("You can only delete your own posts.");
}
export async function deletePost(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    const post = await Post.findById(id).select("author image images kind").lean<PostDoc>();
    if (!post) return;
    refuseOthers(post.author, user);
    await Post.deleteOne({ _id: id });
    await Post.deleteMany({ repost: id, plain: true });
    // Aethria's thoughts about a recommendation stay, without a link that leads to nothing.
    if (post.kind === "pick") await Post.updateMany({ kind: "reflection", "reflection.sourcePostId": id }, { $unset: { "reflection.sourcePostId": 1 } }, { timestamps: false });
    const media = post.images?.length ? post.images : post.image ? [post.image] : [];
    await Promise.all([Reply.deleteMany({ post: id }), Notice.deleteMany({ post: id }), ...media.map(dropImage)]);
    refresh();
    return { message: "Post deleted" };
  });
}
export async function deleteReply(input: unknown) {
  return run([], z.object({ id: zId }), input, async ({ id }, user) => {
    const reply = await Reply.findById(id).select("author post text").lean<ReplyDoc>();
    if (!reply) return;
    refuseOthers(reply.author, user);
    // Its answers go with it: on their own they would be answers to nothing.
    const answers = await Reply.find({ post: reply.post, under: id }).select("author post text").lean<ReplyDoc[]>(), gone = (await Reply.deleteMany({ $or: [{ _id: id }, { under: id }] })).deletedCount;
    if (gone) await Promise.all([Post.updateOne({ _id: reply.post }, { $inc: { replies: -gone } }), forgetMentions([reply, ...answers]), ...new Map([reply, ...answers].map((r) => [String(r.author), r])).values().map(forgetReply)]);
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
    const author = await User.findById(row.author).select("role email").lean<UserDoc>();
    if (!canModerate(user, (author && roleOf(author)) ?? "student")) throw new UserError("Only the office can review this one.");
    await (what === "post" ? Post.updateOne({ _id: id }, { $set: { reports: [] } }) : Reply.updateOne({ _id: id }, { $set: { reports: [] } }));
    refresh();
    return { message: "Kept" };
  });
}

/** Reads older posts with today's rules, 20 at a time. What fails waits under Reported posts for a person to decide; nothing is deleted here. */
export async function checkOldPosts() {
  return run(["admin"], z.object({}), {}, async (_d, user) => {
    await rateLimit("recheck", user.id, 12, 3600);
    const rows = await Post.find({ checkedAt: null, ...OUR_POST }).sort({ _id: -1 }).limit(20).select("text code").lean<PostDoc[]>();
    let found = 0, done = 0;
    for (let i = 0; i < rows.length; i += 4) await Promise.all(rows.slice(i, i + 4).map(async (p) => {
      const ok = await checkAgain([p.text, p.code].filter(Boolean).join("\n\n"));
      if (ok === null) return;
      done++; if (!ok) found++;
      await Post.updateOne({ _id: p._id }, { $set: { checkedAt: new Date() }, ...(!ok && { $addToSet: { reports: user.id } }) }, { timestamps: false });
    }));
    const left = await Post.countDocuments({ checkedAt: null, ...OUR_POST });
    if (rows.length && !done) throw new UserError("The AI is busy. Try again in a minute.");
    refresh();
    return { message: `${done} checked, ${found} to review${left ? `, ${left} older ones left` : ""}` };
  });
}

export async function follow(input: unknown) {
  return run([], toggle, input, async ({ id, on }, user) => {
    if (user.role === "tester") throw new UserError("Testing accounts cannot follow people.");
    if (id === user.id) throw new UserError("You can't follow yourself.");
    await rateLimit("react", user.id, 120, 600);
    const target = on ? await User.findById(id).select("role email").lean<UserDoc>() : null;
    if (on && !target?.role) throw new UserError("That person has left.");
    if (on && target && roleOf(target) === "tester") throw new UserError("Testing accounts cannot be followed.");
    if (on && (await apartFrom(user.id)).includes(id)) throw new UserError("You can't follow this person.");
    await Member.updateOne({ _id: user.id }, on ? { $addToSet: { following: id } } : { $pull: { following: id } }, { upsert: true });
    if (on) await tell(id, user, "follow");
    refresh();
  });
}

export interface FollowPerson {
  id: string;
  name: string;
  photo: string;
  role: Role;
  followed: boolean;
  isMe: boolean;
}

/** Returns followers or following for a student profile only. Teachers, Management and The Architect are never exposed. */
export async function followList(input: unknown) {
  return run([], z.object({ id: zId, kind: z.enum(["followers", "following"]) }), input, async ({ id, kind }, user) => {
    const target = await User.findById(id).select("role email").lean<UserDoc>();
    if (!target || roleOf(target) !== "student") throw new UserError("Follower lists are only visible for learners.");
    const apart = new Set(await apartFrom(user.id));
    if (apart.has(id)) throw new UserError("You can't view this list.");

    const [ids, mine] = await Promise.all([
      kind === "following"
        ? Member.findById(id).select("following").lean<{ following?: Id[] }>().then((m) => (m?.following ?? []).map(String))
        : Member.find({ following: id, removed: { $ne: true } }).select("_id").limit(200).lean<{ _id: Id }[]>().then((rows) => rows.map((r) => String(r._id))),
      Member.findById(user.id).select("following").lean<{ following?: Id[] }>().then((m) => new Set((m?.following ?? []).map(String))),
    ]);

    const visible = [...new Set(ids)].filter((x) => !apart.has(x)).slice(0, 200);
    if (!visible.length) return { data: [] as FollowPerson[] };

    const users = await User.find({ _id: { $in: visible }, role: { $ne: null } }).select("name photo role email").lean<UserDoc[]>();
    const byId = new Map(users.map((u) => [String(u._id), u]));
    const data: FollowPerson[] = visible.flatMap((uid) => {
      const u = byId.get(uid);
      if (!u) return [];
      const r = roleOf(u) ?? "student";
      return [{ id: uid, name: u.name, photo: u.photo || "", role: r, followed: mine.has(uid), isMe: uid === user.id }];
    });
    return { data };
  });
}
const zOptionalUrl = z.union([z.literal(""), zUrl.max(200, "That link is too long.")]).default("");
export async function saveBio(input: unknown) {
  return run([], z.object({
    bio: zOptional(160),
    link: zOptionalUrl,
    socials: z.object({ github: zOptionalUrl, linkedin: zOptionalUrl, x: zOptionalUrl, instagram: zOptionalUrl }).optional(),
  }), input, async ({ bio, link, socials }, user) => {
    await mayWrite(user);
    await rateLimit("bio", user.id, 10, 3600);
    const cleanSocials = {
      github: socials?.github ?? "",
      linkedin: socials?.linkedin ?? "",
      x: socials?.x ?? "",
      instagram: socials?.instagram ?? "",
    };
    const texts = [bio, link, cleanSocials.github, cleanSocials.linkedin, cleanSocials.x, cleanSocials.instagram].filter(Boolean);
    if (texts.length) await checkPost(user, { texts, kind: "bio" });
    await Member.updateOne({ _id: user.id }, { $set: { bio, link, ...(socials !== undefined && { socials: cleanSocials }) } }, { upsert: true });
    refresh();
    return { message: "Profile saved" };
  });
}
export async function pausePosting(input: unknown) {
  return run(["teacher", "admin"], toggle, input, async ({ id, on }, user) => {
    const target = await User.findById(id).select("role email").lean<UserDoc>();
    if (!target || id === user.id || !canModerate(user, roleOf(target))) throw new UserError("You can't change this person's access.");
    await Member.updateOne({ _id: id }, { $set: { paused: on, strikes: [] } }, { upsert: true });
    refresh();
    return { message: on ? "Posting paused" : "Posting allowed again" };
  });
}
/** Teachers and admins can remove any student from the community; nobody can ever remove a teacher. A pause is separate, and stays as it was. */
export async function removeMember(input: unknown) {
  return run(["teacher", "admin"], toggle, input, async ({ id, on }, user) => {
    if (id === user.id) throw new UserError("You can't remove yourself.");
    const target = await User.findById(id).select("role email name").lean<UserDoc>();
    if (!target) throw new UserError("That person doesn't exist.");
    if (roleOf(target) !== "student") throw new UserError("Only students can be removed from the community.");
    await Member.updateOne({ _id: id }, { $set: { removed: on } }, { upsert: true });
    await deed(user, `${on ? "Removed" : "Let back"} ${target.name} ${on ? "from" : "into"} the community`);
    refresh();
    return { message: on ? "Student removed from the community" : "Student restored to the community" };
  });
}
export async function markSeen() {
  return run([], z.object({}), {}, async (_d, user) => {
    await Member.updateOne({ _id: user.id }, { $set: { seenAt: new Date() } }, { upsert: true });
    revalidatePath("/(app)", "layout");
  });
}
