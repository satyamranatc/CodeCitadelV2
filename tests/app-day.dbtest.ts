import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, expect, test, vi } from "vitest";
import type * as A from "@/lib/app-api";
import { weekdayOf } from "@/lib/attendance";
import { dayKey } from "@/lib/format";
import { Announcement, Batch, Classwork, Exam, Post, Register, Submission, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { Role } from "@/lib/types";
import { awake, classReminders } from "@/server/app-day";
import { view } from "@/server/app-views";

let me: ReadyUser;
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-app-version": "1.4.0" }) }));
vi.mock("next/server", () => ({ after: (f: () => unknown) => void f }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("@/lib/session", () => {
  class AuthError extends Error {}
  return { AuthError, isStaff: (u: ReadyUser) => u.role !== "student", requirePageUser: async () => me, getUser: async () => me, requireUser: async () => me };
});
const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;
const make = async (role: Role) => { const u = (await User.create({ name: role, email: `${new Types.ObjectId()}@example.com`, role, isApproved: true } as object)) as unknown as { _id: Types.ObjectId }; return { id: String(u._id), name: role, role, approved: true } as ReadyUser; };
const see = async <T>(u: ReadyUser, path: string, q = "") => { me = u; return (await view(path.split("/"), new URLSearchParams(q))) as T; };
const idOf = (d: unknown) => String((d as { _id: Types.ObjectId })._id), hours = (n: number) => new Date(Date.now() + n * 3600_000);
beforeAll(async () => { await mongoose.connect(uri); await mongoose.connection.dropDatabase(); });
afterAll(async () => { await mongoose.connection.dropDatabase(); await mongoose.disconnect(); });

test("reminders never fall in the night", () => {
  const at = (t: string) => +new Date(`${t}:00+05:30`);
  expect(awake(at("2026-12-10T18:00"))).toBe(at("2026-12-10T18:00"));
  expect(awake(at("2026-12-10T06:00"))).toBe(at("2026-12-09T20:00"));
  expect(awake(at("2026-12-10T23:30"))).toBe(at("2026-12-10T20:00"));
});

test("a class reminds 15 minutes before, its teacher when it ends, and nobody on a day off", () => {
  const day = "2026-12-10", from = new Date(`${day}T09:00:00+05:30`), c = { id: "a", name: "Java", room: "2", plan: { done: 0, total: 2, next: "Loops" }, students: 3, slots: [{ day: weekdayOf(day), start: "18:00", end: "19:30" }] };
  const l = classReminders([c], true, new Map(), from);
  expect(l.map((r) => [r.at, r.title])).toEqual([[+new Date(`${day}T17:45:00+05:30`), "Java starts at 6:00 pm"], [+new Date(`${day}T19:30:00+05:30`), "Take attendance for Java"]]);
  expect(l[0]!.body).toBe("Room 2. Topic: Loops.");
  expect(classReminders([c], false, new Map(), from)).toHaveLength(1);
  expect(classReminders([c], true, new Map([["a", true]]), from)).toHaveLength(1); // already taken
  expect(classReminders([c], true, new Map([["a", false]]), from)).toHaveLength(0);
});

test("the phone gets its own day, and nobody else's", async () => {
  const [teacher, other, asha, ravi] = await Promise.all([make("teacher"), make("teacher"), make("student"), make("student")]), today = dayKey(new Date());
  const c = idOf(await Batch.create({ name: "Java", code: "DAY123", teacherId: teacher.id, students: [asha.id], slots: [{ day: weekdayOf(today), start: "00:00", end: "23:59" }] } as object));
  expect((await see<A.Home & { kind: "teacher" }>(teacher, "home")).day).toMatchObject({ next: { cta: "Take attendance" }, timed: true, today: [{ name: "Java", phase: "now", register: null }] });
  expect(await see<A.TakeAttendance>(teacher, `classes/${c}/attendance`)).toMatchObject({ kind: "take", today: true, taken: false, students: [{ id: asha.id, mark: "present", how: "offline" }] });
  for (const who of [other, ravi]) expect(await see(who, `classes/${c}/attendance`)).toBeNull();

  await Register.create({ _id: `${c}:${today}`, held: true, by: teacher.id, marks: [{ student: asha.id, mark: "late" }, { student: ravi.id, mark: "absent" }] } as object);
  const mine = await see<A.MyAttendance>(asha, `classes/${c}/attendance`);
  expect(mine).toMatchObject({ kind: "mine", held: 1, attended: 1, late: 1 });
  expect(JSON.stringify(mine)).not.toContain(ravi.id);
  expect((await see<A.Timetable>(asha, "timetable")).days[0]!.items).toHaveLength(1);
  expect((await see<A.Timetable>(ravi, "timetable")).days.every((d) => !d.items.length)).toBe(true);

  const [w] = await Promise.all([
    Classwork.create({ batch: c, type: "assignment", title: "Sums", status: "published", dueAt: hours(30), points: 10, createdBy: teacher.id, code: { lang: "python", starter: "", solution: "SECRET", tests: [{ input: "1", output: "HIDDEN", hidden: true }] } } as object),
    Exam.create({ title: "Unit 1", subject: "Java", class: "All", teacherId: teacher.id, batches: [c], status: "published", duration: 30, startDate: hours(20), questionCount: 5 } as object),
    Announcement.create({ batchId: c, title: "Hi", message: "Bring your notes", createdBy: teacher.id } as object),
  ]), work = idOf(w);
  const r = await see<A.Reminders>(asha, "reminders"), titles = r.later.map((x) => x.title);
  expect(titles).toContain("Unit 1 is open");
  expect(titles.some((t) => t.startsWith("Sums is due"))).toBe(true);
  expect(r.later.every((x, i, l) => x.at > Date.now() && (!i || l[i - 1]!.at <= x.at))).toBe(true);
  expect(r.news).toEqual([{ key: expect.stringContaining("n:"), title: "Java", body: "Bring your notes", href: `/classes/${c}` }]);
  expect(await see<A.Reminders>(ravi, "reminders")).toEqual({ later: [], news: [] });

  // After a free first week the practice tools wait for a post, on the phone as on the website. Classwork doesn't.
  expect((await see<A.Me>(asha, "me")).unlock).toBeNull();
  vi.useFakeTimers({ toFake: ["Date"], now: Date.now() + 8 * 86_400_000 }); // the free week is over
  for (const p of ["labs", "practice", "leaderboard"]) await expect(see(asha, p)).rejects.toThrow("Post something");
  expect((await see<A.Me>(asha, "me")).unlock).toMatchObject({ done: 0, goal: 1, paused: false, offer: expect.stringContaining("Your next post is then due by"), rule: expect.stringContaining("56 hours") });
  await Post.create({ author: asha.id, text: "Today I learnt how loops work and wrote one myself" } as object);
  expect((await see<A.Me>(asha, "me")).unlock).toBeNull();
  vi.useRealTimers();
  const book = await see<A.Practice & { closed: false }>(asha, "practice");
  expect(book).toMatchObject({ closed: false, solved: 0, shown: 0, next: { half: false } });
  expect(book.levels[0]!.open).toBe(true); expect(book.levels.every((l) => l.open && !l.need)).toBe(true);
  const card = await see<A.Report>(asha, "report");
  expect(card.whole!.parts).toHaveLength(6); expect(card.whole!.points).toBe(15); expect(card.whole!.parts.reduce((n, x) => n + x.counts, 0)).toBeGreaterThanOrEqual(99);
  expect((await see<A.Report>(asha, "report", "subject=Java")).whole).toBeUndefined();

  const open = await see<A.Work>(asha, `classes/${c}/classwork/${work}`), labs = await see<A.Labs>(asha, "labs");
  expect(open.coding).toEqual({ lang: "Python", tests: 1 });
  expect(labs).toMatchObject({ closed: false, problems: [{ title: "Sums", href: `/labs/${work}` }] });
  expect(JSON.stringify([open, labs, await see(asha, "home")])).not.toMatch(/SECRET|HIDDEN/);

  await Submission.create({ classwork: work, batch: c, student: asha.id, text: "x", status: "returned", grade: 10, returnedAt: new Date(), check: { rows: [], passed: 1, total: 1, marks: 10, at: new Date() } } as object);
  const after = await see<A.Reminders>(asha, "reminders");
  expect(after.later.some((x) => x.title.startsWith("Sums"))).toBe(false);
  expect(after.news.map((n) => n.title)).toContain("Your work was returned");
  expect((await see<A.Work>(asha, `classes/${c}/classwork/${work}`)).mine?.tests).toEqual({ passed: 1, total: 1 });
});
