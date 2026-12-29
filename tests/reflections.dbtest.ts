import mongoose, { Types } from "mongoose";
import { afterAll, beforeAll, beforeEach, expect, test, vi } from "vitest";
import { ARCHITECT_EMAIL } from "@/lib/admins";
import { Post, RateLimit, ReflectionConfig, ReflectionRun, User } from "@/lib/models";
import {
  disableReflectionRun,
  generateReflection,
  publishPendingReflection,
  runScheduledReflection,
  saveReflectionConfig,
} from "@/server/aethria-reflections";

let mockAiResponse: Record<string, unknown> | null = null;
let mockModerationOk = true;

vi.mock("next/server", () => ({ after: () => {} }));
vi.mock("next/cache", () => ({ revalidatePath: () => {}, updateTag: () => {} }));
vi.mock("@/lib/ai", () => ({
  groqConfigured: () => true,
  askGroq: async (schema: { parse: (v: unknown) => unknown }) => {
    if (!mockAiResponse) throw new Error("AI unavailable");
    return schema.parse(mockAiResponse);
  },
  screenText: async () => ({ ok: mockModerationOk, why: "" }),
  screenPhoto: async () => ({ ok: true, why: "" }),
}));

const uri = process.env.TEST_MONGODB_URI ?? "mongodb://127.0.0.1:27017/codecitadel_test";
if (!/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/].*_test$/.test(uri)) throw new Error("Tests only run on a local database named *_test.");
process.env.MONGODB_URI = uri;

const VALID_BODY = `Knowing how to write syntax in a popular framework is very different from understanding what the underlying machine actually executes.

When engineers study memory, representation, and state transitions from first principles, unfamiliar bugs stop looking mysterious. You begin seeing common structures beneath different languages, databases, and runtimes instead of memorizing recipes that break on edge cases.

Frameworks rotate every few years. Clear mental models of computation remain durable for decades.`;

let architectId: string;
let pickPostId: string;

beforeAll(async () => {
  await mongoose.connect(uri);
  await mongoose.connection.dropDatabase();
});

beforeEach(async () => {
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    ReflectionConfig.deleteMany({}),
    ReflectionRun.deleteMany({}),
    RateLimit.deleteMany({}),
  ]);
  mockModerationOk = true;
  mockAiResponse = {
    title: "The Difference Between Knowing and Understanding",
    reflection: VALID_BODY,
    label: "Original Reflection",
    connection: "Code builds from relays and binary up to full machines, illustrating why fundamentals outlast syntax.",
    question: "Which mental model has helped you debug a problem no tutorial prepared you for?",
    tags: ["systems", "fundamentals"],
  };
  const arch = (await User.create({
    name: "Satyam Rana",
    email: ARCHITECT_EMAIL,
    role: "admin",
    isApproved: true,
  } as object)) as unknown as { _id: Types.ObjectId };
  architectId = String(arch._id);
  const pick = (await Post.create({
    author: arch._id,
    kind: "pick",
    text: "Code — Charles Petzold\nEssential computer architecture from first principles.",
    code: "",
    tags: [],
    pick: { type: "book", title: "Code — Charles Petzold", link: "", why: "Essential computer architecture from first principles." },
  } as object)) as unknown as { _id: Types.ObjectId };
  pickPostId = String(pick._id);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
});

test("generates, validates, and publishes a reflection from Architect recommendations under Aethria's identity", async () => {
  const run = await generateReflection({ publish: true, triggeredBy: "admin" });
  expect(run).not.toBeNull();
  expect(run!.status).toBe("published");
  expect(run!.sourcePostId).toBe(pickPostId);
  expect(run!.sourceTitle).toBe("Code — Charles Petzold");
  expect(run!.postId).toBeTruthy();

  const publishedPost = await Post.findById(run!.postId).lean();
  expect(publishedPost).not.toBeNull();
  expect(publishedPost!.kind).toBe("reflection");
  expect(publishedPost!.reflection?.sourceTitle).toBe("Code — Charles Petzold");
  expect(publishedPost!.reflection?.label).toBe("Original Reflection");
});

test("rejects cliché or invalid reflections and never publishes them", async () => {
  mockAiResponse = {
    title: "Believe In Yourself Every Single Day",
    reflection: `${VALID_BODY} Never give up and unlock your potential.`,
    label: "Original Reflection",
    connection: "A motivational take on coding.",
    question: "",
    tags: ["life"],
  };
  const run = await generateReflection({ publish: true, triggeredBy: "schedule" });
  expect(run!.status).toBe("rejected");
  expect(run!.postId).toBeUndefined();
  expect(run!.validationIssues.length).toBeGreaterThan(0);
  expect(await Post.countDocuments({ kind: "reflection" })).toBe(0);
});

test("supports moderation preview mode, manual approval, and disabling without affecting other posts", async () => {
  await saveReflectionConfig({ enabled: true, moderationMode: true, maxPerDay: 1, minGapHours: 18 }, architectId);
  const scheduled = await runScheduledReflection();
  expect(scheduled).toBeTruthy();
  expect(await Post.countDocuments({ kind: "reflection" })).toBe(0);

  const [pending] = await ReflectionRun.find({ status: "pending" }).lean();
  expect(pending).toBeTruthy();

  const approved = await publishPendingReflection(String(pending!._id));
  expect(approved!.status).toBe("published");
  expect(await Post.countDocuments({ kind: "reflection" })).toBe(1);

  const disabled = await disableReflectionRun(String(pending!._id));
  expect(disabled!.status).toBe("disabled");
  expect(await Post.countDocuments({ kind: "reflection" })).toBe(0);
  // Teacher recommendation post stays intact.
  expect(await Post.countDocuments({ kind: "pick" })).toBe(1);
});

test("prevents duplicate scheduled publications and respects the enable toggle", async () => {
  await saveReflectionConfig({ enabled: false }, architectId);
  expect(await runScheduledReflection()).toBeNull();

  await saveReflectionConfig({ enabled: true, moderationMode: false, maxPerDay: 1, minGapHours: 18 }, architectId);
  const first = await runScheduledReflection();
  expect(first).toBeTruthy();
  // Second scheduled call on the same day is blocked by maxPerDay + minGapHours.
  const second = await runScheduledReflection();
  expect(second).toBeNull();
  expect(await Post.countDocuments({ kind: "reflection" })).toBe(1);
});
