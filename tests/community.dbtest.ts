import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { Attempt, Batch, Block, Exam, Member, MonitorEvent, Notice, Post, PostImage, Reply, Subject, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import * as act from "@/server/actions/community";
import { setProgress } from "@/server/actions/syllabus";
import { allTeachers, around, backToExam, feed, mayReview, onePost, PAGE, profile, reported } from "@/server/community";
import { groupFor, groupsFor } from "@/server/groups";
import { insightsFor } from "@/server/home";
import { unlockOf } from "@/server/unlock";
import * as groups from "@/server/actions/groups";
import { pulse } from "@/server/exams";

let me: ReadyUser;
/** Work for after the answer is only done when a test asks for it. */
let later = false;
vi.mock("next/server", () => ({ after: (f: () => unknown) => void (later && f()) }));
/** Stands in for the AI that looks at posts and photos: no test ever calls the real one. */
let verdict: { ok: boolean; why: string } | null = { ok: true, why: "" };
vi.mock("@/lib/ai", () => ({ aiConfigured: () => true, groqKeys: () => ["made-up"], screenText: async () => verdict, screenPhoto: async () => verdict }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return {
    AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me,
    requireUser: async (...roles: Role[]) => { if (roles.length && !roles.includes(me.role)) throw new AuthError("Not allowed."); return me; },
  };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

/** Students write only once they are in a class, so each of them is put in one. */
const klass = (id: string) => Batch.collection.insertOne({ name: "Python", code: id, teacherId: new Types.ObjectId(), students: [new Types.ObjectId(id)] } as never);
const make = async (role: Role) => {
  const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId };
  if (role === "student") await klass(String(u._id));
  return { id: String(u._id), name: role, role } as ReadyUser;
};
const as = <T>(u: ReadyUser, f: () => Promise<T>) => { me = u; return f(); };
const short = "Loops work"; // too short to open the practice tools, but still a post
const postAs = async (u: ReadyUser, extra: object = {}) => {
  const r = await as(u, () => act.createPost({ text: "Today I learnt #Python loops", ...extra }));
  if (!r.ok) throw new Error(r.message);
  return r.data!.id;
};
let asha: ReadyUser, ravi: ReadyUser, teacher: ReadyUser, other: ReadyUser, admin: ReadyUser;
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
beforeEach(async () => { [asha, ravi, teacher, other, admin] = await Promise.all([make("student"), make("student"), make("teacher"), make("teacher"), make("admin")]); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("following shows in both profiles and the feed, and can be undone", async () => {
  const id = await postAs(ravi);
  await as(asha, () => act.follow({ id: ravi.id, on: true }));
  await as(asha, () => act.follow({ id: ravi.id, on: true }));
  expect(await profile(ravi.id, asha)).toMatchObject({ followers: 1, isFollowed: true });
  expect(await profile(asha.id, asha)).toMatchObject({ following: 1 });
  expect((await feed(asha, { tab: "following" })).posts.map((p) => p.id)).toEqual([id]);
  expect(await Notice.countDocuments({ to: ravi.id, kind: "follow" })).toBe(1);
  await as(asha, () => act.follow({ id: ravi.id, on: false }));
  expect((await feed(asha, { tab: "following" })).posts).toEqual([]);
  expect((await as(asha, () => act.follow({ id: asha.id, on: true }))).ok).toBe(false);
});

test("people delete only their own posts, and any teacher may delete anyone's", async () => {
  const id = await postAs(asha), byTeacher = await postAs(teacher);
  expect((await as(ravi, () => act.deletePost({ id }))).ok).toBe(false);
  expect((await as(asha, () => act.deletePost({ id: byTeacher }))).ok).toBe(false);
  const ids = (await feed(asha, { tab: "teachers" })).posts.map((p) => p.id); expect(ids).toContain(byTeacher); expect(ids).not.toContain(id);
  expect((await as(teacher, () => act.deletePost({ id }))).ok).toBe(true);
  expect((await as(other, () => act.deletePost({ id: byTeacher }))).ok).toBe(true);
  expect(await Post.countDocuments({ _id: { $in: [id, byTeacher] } })).toBe(0);
});

test("deleting a post takes its photo, replies and notices with it", async () => {
  const data = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64");
  const id = await postAs(asha, { image: { data, width: 10, height: 10 } });
  await as(ravi, () => act.replyTo({ id, text: "Nice" }));
  expect(await onePost(id, asha)).toMatchObject({ replies: 1 });
  await as(asha, () => act.deletePost({ id }));
  expect([await PostImage.countDocuments({ owner: asha.id }), await Reply.countDocuments({ post: id }), await Notice.countDocuments({ post: id })]).toEqual([0, 0, 0]);
  const svg = Buffer.from(`<svg onload="alert(1)">${" ".repeat(200)}</svg>`).toString("base64");
  expect((await as(asha, () => act.createPost({ image: { data: svg, width: 1, height: 1 } }))).ok).toBe(false);
});

test("a report reaches staff only, says nothing about who sent it, and can be cleared", async () => {
  const id = await postAs(asha);
  await as(ravi, () => act.report({ id, what: "post" }));
  expect((await reported(teacher)).posts.find((p) => p.id === id)).toMatchObject({ reports: 1 });
  expect(await onePost(id, asha)).toMatchObject({ reports: 0, reported: false });
  expect(JSON.stringify(await onePost(id, teacher))).not.toContain(ravi.id);
  expect((await as(ravi, () => act.clearReports({ id, what: "post" }))).ok).toBe(false);
  expect((await as(teacher, () => act.clearReports({ id, what: "post" }))).ok).toBe(true);
  expect((await reported(teacher)).posts.some((p) => p.id === id)).toBe(false);
  const byTeacher = await postAs(teacher);
  await as(ravi, () => act.report({ id: byTeacher, what: "post" }));
  expect((await reported(other)).posts.some((p) => p.id === byTeacher)).toBe(false);
  expect((await as(other, () => act.clearReports({ id: byTeacher, what: "post" }))).ok).toBe(false);
});

test("Reported posts is offered only to the people it opens for", () => {
  expect((["student", "tester", "fellowship", "teacher", "management", "admin"] as const).filter((role) => mayReview({ role }))).toEqual(["teacher", "admin"]);
});

test("a paused student can read but not post, and can't lift it", async () => {
  const id = await postAs(ravi);
  expect((await as(teacher, () => act.pausePosting({ id: asha.id, on: true }))).ok).toBe(true);
  expect((await as(asha, () => act.createPost({ text: "hi" }))).ok).toBe(false);
  expect((await as(asha, () => act.replyTo({ id, text: "hi" }))).ok).toBe(false);
  expect((await as(asha, () => act.pausePosting({ id: asha.id, on: false }))).ok).toBe(false);
  expect((await as(teacher, () => act.pausePosting({ id: other.id, on: true }))).ok).toBe(false);
  await as(teacher, () => act.pausePosting({ id: asha.id, on: false }));
  expect((await as(asha, () => act.createPost({ text: "Fixed my login page" }))).ok).toBe(true);
});

test("nobody can ask for answers here while their exam runs", async () => {
  const id = await postAs(ravi);
  const exam = (await Exam.create({ title: "T", subject: "P", class: "T", teacherId: teacher.id, duration: 30, status: "published", startDate: new Date(), kind: "exam" } as object)) as unknown as { _id: Types.ObjectId };
  const attempt = (await Attempt.create({ studentId: asha.id, examId: exam._id, startedAt: new Date(), totalMarks: 1, answers: [] } as object)) as unknown as { _id: Types.ObjectId };
  expect((await as(asha, () => act.createPost({ text: "Q3?" }))).ok).toBe(false);
  expect((await as(asha, () => act.replyTo({ id, text: "Q3?" }))).ok).toBe(false);

  // A script can't fill the database with made-up exam activity.
  await MonitorEvent.insertMany(Array.from({ length: 1500 }, () => ({ attemptId: attempt._id, examId: exam._id, studentId: asha.id, type: "tab_hidden", at: new Date(), durationMs: 0, detail: "" })));
  await pulse(String(attempt._id), asha, { deviceId: "device-1", answers: [], signals: [{ type: "tab_hidden", agoMs: 0, durationMs: 0, detail: "" }], current: 0 });
  expect(await MonitorEvent.countDocuments({ attemptId: attempt._id })).toBe(1500);

  await Attempt.updateOne({ _id: attempt._id }, { status: "submitted" });
  expect((await as(asha, () => act.createPost({ text: "Exam finished" }))).ok).toBe(true);
});

test("the feed pages without repeats, and posting too fast is stopped", async () => {
  await Post.deleteMany({});
  await Post.insertMany(Array.from({ length: PAGE + 4 }, (_, i) => ({ author: ravi.id, text: `n${i}`, tags: [] })));
  const one = await feed(asha, {}), two = await feed(asha, { before: one.next! });
  expect([one.posts.length, two.posts.length, two.next]).toEqual([PAGE, 4, null]);
  expect(new Set([...one.posts, ...two.posts].map((p) => p.id)).size).toBe(PAGE + 4);
  const tries = [];
  for (let i = 0; i < 13; i++) tries.push((await as(asha, () => act.createPost({ text: `Finished chapter ${i}` }))).ok);
  expect(tries).toEqual([...Array(12).fill(true), false]);
  expect(await Member.countDocuments({ _id: asha.id })).toBe(0);
});

test("only things in the syllabus can be ticked", async () => {
  const subject = (await Subject.create({ name: "Py", class: "X", createdBy: admin.id, modules: [{ title: "M", roadmapSteps: ["Loops"], order: 1 }], assignments: [{ code: "A1", title: "T", parts: [{ title: "P", tasks: ["Do it"] }] }] } as object)) as unknown as { _id: Types.ObjectId };
  const batch = (await Batch.create({ name: "T", code: "SYL123", teacherId: teacher.id, students: [asha.id], subjectId: subject._id } as object)) as unknown as { _id: Types.ObjectId };
  const tick = (kind: string, item: string, done = true) => as(asha, () => setProgress({ id: String(batch._id), kind, item, done }));
  expect((await tick("step", "Loops")).ok).toBe(true);
  expect((await tick("task", "A1::0::0")).ok).toBe(true);
  expect((await tick("step", "x".repeat(300))).ok).toBe(false);
  expect((await tick("task", "A1::0::9")).ok).toBe(false);
  expect((await tick("lecture", String(new Types.ObjectId()))).ok).toBe(false);
  expect((await tick("step", "Loops", false)).ok).toBe(true);
});

test("abuse is refused before it is saved, and a fifth time in a week pauses posting", async () => {
  for (let i = 0; i < 4; i++) expect(await as(asha, () => act.createPost({ text: "tu ch00tiya hai" }))).toMatchObject({ ok: false, message: expect.stringContaining("kindly") });
  expect(await Post.countDocuments({ author: asha.id })).toBe(0);
  const id = await postAs(ravi);
  expect(await as(asha, () => act.replyTo({ id, text: "f u c k off" }))).toMatchObject({ ok: false, message: expect.stringContaining("paused") });
  expect((await Post.findById(id).lean<{ replies: number }>())!.replies).toBe(0);
  expect(await as(asha, () => act.createPost({ text: "Sorry everyone" }))).toMatchObject({ ok: false, message: expect.stringContaining("teacher") });
  await as(teacher, () => act.pausePosting({ id: asha.id, on: false }));
  expect((await as(asha, () => act.createPost({ text: "Sorry, back to learning React" }))).ok).toBe(true);
});
test("a post reported by three people leaves the feed until a teacher has looked", async () => {
  const id = await postAs(asha), seen = async (u: ReadyUser) => (await feed(u, {})).posts.some((p) => p.id === id);
  for (const u of [ravi, await make("student"), await make("student")]) await as(u, () => act.report({ id, what: "post" }));
  expect([await seen(ravi), await seen(asha), await seen(teacher)]).toEqual([false, true, true]);
  await as(teacher, () => act.clearReports({ id, what: "post" }));
  expect(await seen(ravi)).toBe(true);
});
test("practice opens for a student after a post, and never asks staff", async () => {
  const { unlockOf } = await import("@/server/unlock");
  expect((await unlockOf(asha))?.open).toBe(true); // the first week is free
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 8 * 86_400_000 }); // the free week is over
  try {
  expect([(await unlockOf(asha))?.open, await unlockOf(teacher)]).toEqual([false, null]);
  expect(await as(asha, () => act.createPost({ text: short }))).toMatchObject({ ok: true, message: expect.stringContaining("doesn't open your tools yet") });
  expect((await unlockOf(asha))?.open).toBe(false); // too short to count
  expect(await as(asha, () => act.createPost({ text: "Today I learnt how loops work in Python and wrote one" }))).toMatchObject({ ok: true, message: expect.stringContaining("your next post is due by") });
  expect((await unlockOf(asha))?.open).toBe(true);
  // A second post on the same day adds its own 56 hours, and takes them away again when it is deleted.
  const one = (await unlockOf(asha))!.until, second = await as(asha, () => act.createPost({ text: "Then I used the same loop to print a table of seven, line by line" })), two = (await unlockOf(asha))!.until;
  expect((two - one) / 3_600_000).toBeGreaterThan(37); expect((two - one) / 3_600_000).toBeLessThan(75); // 56, give or take the wait until midnight
  await as(asha, () => act.deletePost({ id: (second as { data: { id: string } }).data.id }));
  expect((await unlockOf(asha))?.until).toBe(one);
  } finally { vi.useRealTimers(); }
});

test("a photo the AI refuses or can't look at is never saved", async () => {
  const image = { data: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64"), width: 10, height: 10 }, before = await PostImage.countDocuments();
  for (const v of [{ ok: false, why: "sexual" }, null]) { verdict = v; expect((await as(asha, () => act.createPost({ text: "", image }))).ok).toBe(false); }
  expect(await as(asha, () => act.createPost({ text: "Nothing goes up unread when the AI is away" }))).toMatchObject({ ok: false, message: expect.stringContaining("Try again") });
  verdict = { ok: true, why: "" };
  expect(await PostImage.countDocuments()).toBe(before);
});

test("posts have a kind that can be filtered, and older posts without one read as talk", async () => {
  const found = await postAs(asha, { kind: "found" }), old = await postAs(asha);
  await Post.collection.updateOne({ _id: new Types.ObjectId(old) }, { $unset: { kind: "" } });
  expect((await feed(asha, { by: asha.id, kind: "found" })).posts.map((p) => p.id)).toEqual([found]);
  expect((await feed(asha, { by: asha.id, kind: "talk" })).posts).toMatchObject([{ id: old, kind: "talk" }]);
  expect((await as(asha, () => act.createPost({ text: "My portfolio is live", kind: "advert" }))).ok).toBe(false);
});
test("a bio can have a safe link, and both can be taken away", async () => {
  expect((await as(asha, () => act.saveBio({ bio: "Learning React", link: "javascript:alert(1)" }))).ok).toBe(false);
  await as(asha, () => act.saveBio({ bio: "Learning React", link: "https://github.com/asha" }));
  expect(await profile(asha.id, ravi)).toMatchObject({ bio: "Learning React", link: "https://github.com/asha" });
  await as(asha, () => act.saveBio({ bio: "" }));
  expect(await profile(asha.id, ravi)).toMatchObject({ bio: "", link: "" });
});

test("greetings and random keys are turned away without counting as bad behaviour", async () => {
  for (const text of ["hi", "Hello everyone!!", "good morning dosto", "hiiiii", "asdfghjkl", "नमस्ते सबको", "...", "ok ok", "👍👍"]) for (let i = 0; i < 1; i++) expect([text, await as(asha, () => act.createPost({ text }))]).toMatchObject([text, { ok: false, message: expect.stringContaining("tech") }]);
  expect(await Member.countDocuments({ _id: asha.id })).toBe(0);
  for (const text of ["React samajh nahi aa raha", "https://developer.mozilla.org", "Learnt CSS grid"]) expect((await as(asha, () => act.createPost({ text }))).ok).toBe(true);
  verdict = { ok: false, why: "off" };
  for (let i = 0; i < 6; i++) expect((await as(ravi, () => act.createPost({ text: "Who will win the match tonight" }))).ok).toBe(false);
  verdict = { ok: true, why: "" };
  expect((await as(ravi, () => act.createPost({ text: "Finished my first API" }))).ok).toBe(true); // not paused
});
test("a group is joined before posting in it, managed by its maker or staff, and leaves its posts behind", async () => {
  const made = await as(asha, () => groups.createGroup({ name: "React beginners", about: "One project a week" })), id = (made as { data: string }).data;
  expect((await as(ravi, () => groups.createGroup({ name: "react BEGINNERS", about: "" }))).ok).toBe(false);
  expect((await as(ravi, () => act.createPost({ text: "My first component", group: id }))).ok).toBe(false);
  await as(ravi, () => groups.joinGroup({ id, on: true })); await as(ravi, () => groups.joinGroup({ id, on: true }));
  const post = await postAs(ravi, { group: id });
  expect(await groupFor(id, ravi)).toMatchObject({ members: 2, joined: true, owns: false, canManage: false });
  expect((await feed(other, { group: id })).posts).toMatchObject([{ id: post, group: { id, name: "React beginners" } }]);
  expect(JSON.stringify(await groupsFor(other))).not.toContain(ravi.id);
  for (const f of [() => groups.editGroup({ id, name: "Mine now", about: "" }), () => groups.deleteGroup({ id })]) expect((await as(ravi, f)).ok).toBe(false);
  expect((await as(teacher, () => groups.editGroup({ id, name: "React learners", about: "" }))).ok).toBe(true);
  expect((await as(asha, () => groups.deleteGroup({ id }))).ok).toBe(true);
  expect(await onePost(post, ravi)).toMatchObject({ id: post, group: null });
  expect((await feed(asha, { group: "nonsense" })).posts).toEqual([]);
});
test("older posts are read again by the admin only, and what fails waits for a person", async () => {
  const id = await postAs(asha); await Post.updateMany({}, { $set: { checkedAt: new Date() } }); await Post.updateOne({ _id: id }, { $unset: { checkedAt: "" } });
  expect((await as(teacher, () => act.checkOldPosts())).ok).toBe(false);
  verdict = { ok: false, why: "sexual" };
  expect(await as(admin, () => act.checkOldPosts())).toMatchObject({ ok: true, message: "1 checked, 1 to review" });
  verdict = { ok: true, why: "" };
  expect((await reported(admin)).posts.some((p) => p.id === id)).toBe(true);
});
test("a post another app saved in this collection is passed over, and breaks no page", async () => {
  const id = await postAs(asha), foreign = new Types.ObjectId();
  await Post.collection.insertOne({ _id: foreign, author: new Types.ObjectId(asha.id), content: "Hello", hashtags: [], likes: [], comments: [], createdAt: new Date(), updatedAt: new Date() });
  for (const u of [asha, ravi, teacher, admin]) {
    expect((await feed(u, { by: asha.id })).posts.map((p) => p.id)).toEqual([id]);
    expect(await onePost(String(foreign), u)).toBeNull();
    await around(u);
  }
  expect((await insightsFor(teacher, [])).posts).toContainEqual(expect.objectContaining({ id, text: "Today I learnt #Python loops" }));
  expect(await unlockOf(asha)).toMatchObject({ state: "free" }); // real, but too short to earn time
  expect(await profile(asha.id, ravi)).toMatchObject({ posts: 1 });
  await Post.updateMany({ text: { $exists: true } }, { $set: { checkedAt: new Date() } });
  expect(await as(admin, () => act.checkOldPosts())).toMatchObject({ ok: true, message: "0 checked, 0 to review" });
  expect(await Post.collection.findOne({ _id: foreign })).not.toHaveProperty("reports");
  await Post.collection.deleteOne({ _id: foreign });
});
test("photos count for the day only when somebody could look at them, and the limit says what it is", async () => {
  const who = await make("student"), image = { data: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64"), width: 10, height: 10 };
  const send = (n: number) => { me = who; return act.createPost({ text: "My notes on Python loops and lists", images: Array(n).fill(image) }); };
  verdict = null; for (let i = 0; i < 3; i++) expect((await send(6)).ok).toBe(false); verdict = { ok: true, why: "" };
  expect((await send(6)).ok).toBe(true); expect((await Post.findOne({ author: who.id }).lean())!.images).toHaveLength(6);
  // Four are left. Six are refused as a whole, and that uses nothing up.
  expect(await send(6)).toMatchObject({ ok: false, message: "You can add 10 photos a day, and this would be more. Use fewer photos, or add the rest tomorrow." });
  expect((await send(4)).ok).toBe(true); expect((await send(1)).ok).toBe(false); expect((await send(0)).ok).toBe(true); expect(await PostImage.countDocuments({ owner: who.id })).toBe(10);
});
test("photos go to Cloudinary when it is set up, and stay in the database when it is down", async () => {
  const image = { data: Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), Buffer.alloc(200)]).toString("base64"), width: 10, height: 10 }, calls: string[] = [];
  let up = true; process.env.CLOUDINARY_URL = "cloudinary://1234:s3cret@demo";
  vi.stubGlobal("fetch", async (url: string, init: RequestInit) => { calls.push(url); expect([...(init.body as FormData).values()]).not.toContain("s3cret"); return new Response("{}", { status: up ? 200 : 500 }); });
  try {
    const id = await postAs(asha, { image }), p = (await onePost(id, ravi))!;
    expect(p.image!.url).toContain("https://res.cloudinary.com/demo/image/upload/f_auto,q_auto,c_limit,w_{w}/codecitadel/");
    expect((await PostImage.findById(p.image!.id).lean<{ data?: Buffer }>())!.data).toBeUndefined();
    await as(asha, () => act.deletePost({ id }));
    expect(calls.map((u) => u.split("/").pop())).toEqual(["upload", "destroy"]);
    up = false;
    const kept = (await onePost(await postAs(asha, { image }), ravi))!;
    expect(kept.image!.url).toBeUndefined();
    expect((await PostImage.findById(kept.image!.id).lean<{ data?: Buffer }>())!.data).toBeDefined();
  } finally { delete process.env.CLOUDINARY_URL; vi.unstubAllGlobals(); }
});

test("a video is looked at and listened to before anyone sees it, can be used once, and goes with its post", async () => {
  const sharp = (await import("sharp")).default, frame = await sharp({ create: { width: 270, height: 480, channels: 3, background: "#123" } }).jpeg().toBuffer();
  const calls: string[] = []; let seconds = 62, said = "Today I built a calculator";
  process.env.CLOUDINARY_URL = "cloudinary://1234:s3cret@demo";
  vi.stubGlobal("fetch", async (url: string) => {
    if (url.includes("groq.com")) return Response.json({ segments: [{ text: said, no_speech_prob: 0.01, avg_logprob: -0.1 }] });
    if (url.startsWith("https://api.")) { calls.push(url.split("/").slice(-2).join("/")); return Response.json(url.endsWith("explicit") ? { width: 1080, height: 1920, bytes: 9e6, video_metadata: { duration: seconds, has_video: true, audio: { codec: "aac" } } } : {}); }
    calls.push(url.endsWith(".mp3") ? "sound" : "frame"); return new Response(new Uint8Array(url.endsWith(".mp3") ? Buffer.from("mp3") : frame));
  });
  const begin = async (u = asha) => { const r = await as(u, () => act.startVideo()); if (!r.ok) throw new Error(r.message); return r.data!.id; };
  const post = (video: string, text = "My first Python calculator, built today", u = asha) => as(u, () => act.createPost({ text, video }));
  try {
    const id = await begin(), r = await post(id);
    expect(r).toMatchObject({ ok: true, data: { image: { id, width: 270, height: 480, video: { seconds: 62 } } } });
    expect(calls.filter((c) => c === "frame").length).toBe(13); expect(calls).toContain("sound");
    expect((await onePost((r as { data: { id: string } }).data.id, ravi))!.image!.url).toBeUndefined();
    expect((await post(id)).ok).toBe(false);
    // Nobody can post somebody else's, one that is too long, or one with abuse in its sound.
    const next = await begin(); expect((await post(next, undefined, ravi)).ok).toBe(false);
    seconds = 95; expect(await post(next)).toMatchObject({ ok: false, message: expect.stringContaining("1 minute 30") });
    seconds = 20; said = "you are a bitch"; expect((await post(next)).ok).toBe(false);
    said = "hello"; verdict = { ok: false, why: "sexual" }; expect((await post(next)).ok).toBe(false);
    verdict = null; expect(await post(next)).toMatchObject({ ok: false, message: expect.stringContaining("Try again") }); verdict = { ok: true, why: "" };
    // Starting another one clears what was never posted, and leaves the posted one alone.
    await begin(); expect(await PostImage.countDocuments({ _id: next })).toBe(0); expect(await PostImage.countDocuments({ _id: id })).toBe(1);
    calls.length = 0; await as(asha, () => act.deletePost({ id: (r as { data: { id: string } }).data.id }));
    expect(calls).toEqual(["video/destroy"]); expect(await PostImage.countDocuments({ _id: id })).toBe(0);
  } finally { verdict = { ok: true, why: "" }; delete process.env.CLOUDINARY_URL; vi.unstubAllGlobals(); }
});

test("nothing can hide in a topic", async () => {
  expect((await as(asha, () => act.createPost({ text: "I learnt about loops in Python today", tags: ["chutiya"] }))).ok).toBe(false);
  expect((await as(asha, () => act.createPost({ text: "I learnt about loops in Python today", tags: ["loops"] }))).ok).toBe(true);
});

test("a teacher's post is emailed to every student, once a day, and nobody else's post is", async () => {
  later = true; const sent: { to: string; subject: string }[] = [], mail = async (u: ReadyUser) => (await User.findById(u.id).lean<{ email: string }>())!.email;
  vi.stubEnv("RESEND_API_KEY", "test"); vi.stubGlobal("fetch", async (_: string, o: { body: string }) => { sent.push(...[JSON.parse(o.body)].flat().map((m: { to: string[]; subject: string }) => ({ to: m.to[0]!, subject: m.subject }))); return new Response("{}"); });
  try {
    const [muted, blocked, A, R] = [await make("student"), await make("student"), await mail(asha), await mail(ravi)];
    await Member.updateOne({ _id: muted.id }, { $set: { emailMuted: true } }, { upsert: true }); await Block.create({ _id: `${blocked.id}:${teacher.id}`, by: blocked.id, who: teacher.id } as object);
    await Member.updateOne({ _id: other.id }, { $set: { following: [teacher.id, asha.id] } }, { upsert: true });
    await postAs(teacher); await vi.waitFor(() => expect(sent.length).toBeGreaterThan(2)); const to = sent.map((m) => m.to);
    expect(to).toEqual(expect.arrayContaining([A, R])); expect(new Set(to).size).toBe(to.length);
    for (const u of [muted, blocked, teacher, admin, other]) expect(to).not.toContain(await mail(u));
    sent.length = 0; await postAs(asha); await postAs(teacher); await new Promise((r) => setTimeout(r, 300)); expect(sent).toEqual([]);
  } finally { later = false; vi.unstubAllEnvs(); vi.unstubAllGlobals(); }
});

test("the Teachers tab lists every teacher with access, also those who never posted, and no email", async () => {
  const add = async (d: object) => String(((await User.create({ name: "New Teacher", email: `${new Types.ObjectId()}@example.com`, role: "teacher", ...d } as object)) as unknown as { _id: Types.ObjectId })._id);
  const [closed, invited, joined] = await Promise.all([add({ isApproved: false }), add({ isApproved: true, addedAsTeacher: new Date() }), add({ isApproved: true, addedAsTeacher: new Date(), auth0Id: `auth0|${new Types.ObjectId()}` })]);
  await as(asha, () => act.follow({ id: teacher.id, on: true }));
  const list = await allTeachers(asha), ids = list.map((p) => p.id); for (const id of [teacher.id, other.id, admin.id, joined]) expect(ids).toContain(id); for (const id of [closed, invited, asha.id, ravi.id]) expect(ids).not.toContain(id);
  expect(list.find((p) => p.id === teacher.id)!.followed).toBe(true); expect(list.find((p) => p.id === other.id)!.followed).toBe(false); expect(JSON.stringify(list)).not.toContain("@example.com");
});

test("whoever leaves a running exam is taken back to that exam, until it is handed in or its time is over", async () => {
  const fellow = await make("fellowship"), t = new Types.ObjectId(teacher.id), room = await Batch.create({ name: "Room", code: `R${new Types.ObjectId()}`.slice(0, 12), teacherId: t, students: [asha.id] } as object);
  const paper = { subject: "Python", class: "A", status: "published", duration: 30, startDate: new Date(Date.now() - 3600_000), teacherId: t };
  const exam = await Exam.create({ ...paper, title: "Loops", examType: "classroom", batches: [room._id] } as object) as unknown as { _id: Types.ObjectId };
  const open = await Exam.create({ ...paper, title: "Open one", examType: "open" } as object) as unknown as { _id: Types.ObjectId };
  const goes = (u: ReadyUser) => as(u, () => backToExam(u)).then(() => "stays", (e: { digest?: string }) => e.digest?.split(";")[2] ?? String(e));
  expect(await goes(asha)).toBe("stays");
  const begun = (u: ReadyUser, examId: Types.ObjectId, extra: object = {}) => Attempt.create({ studentId: u.id, examId, status: "in-progress", startedAt: new Date(), totalMarks: 1, ...extra } as object) as unknown as Promise<{ _id: Types.ObjectId }>;
  const a = await begun(asha, exam._id); await begun(fellow, open._id);
  expect(await goes(asha)).toBe(`/exams/${exam._id}/take`); expect(await goes(fellow)).toBe(`/exams/${open._id}/take`); expect([await goes(ravi), await goes(teacher)]).toEqual(["stays", "stays"]);
  // A fellow can't ask the community for answers while they write either.
  expect((await as(fellow, () => act.createPost({ text: "What is the answer to question 3?" })))).toMatchObject({ ok: false });
  // Taken out of the class: the exam won't open for them any more, so they aren't sent in a circle.
  await Batch.updateOne({ _id: room._id }, { $pull: { students: new Types.ObjectId(asha.id) } }); expect(await goes(asha)).toBe("stays"); await Batch.updateOne({ _id: room._id }, { $push: { students: new Types.ObjectId(asha.id) } });
  await Attempt.updateOne({ _id: a._id }, { startedAt: new Date(Date.now() - 31 * 60_000) }); expect(await goes(asha)).toBe("stays"); // time over
  await Attempt.updateOne({ _id: a._id }, { extraMinutes: 5 }); expect(await goes(asha)).toBe(`/exams/${exam._id}/take`); // the teacher added time
  await Attempt.updateOne({ _id: a._id }, { status: "submitted" }); expect(await goes(asha)).toBe("stays");
});
