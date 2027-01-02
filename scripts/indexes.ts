/**
 * Creates the indexes this app needs. Safe on the shared database: it never drops or changes
 * anything. Nine of them are on collections shared with the original site, where they only make reads faster.
 *
 *   npm run db:indexes            run against production after an update
 *   npm run db:indexes -- --all   also the original collections, for a fresh local database
 */
import mongoose from "mongoose";
import { CHAT_TTL_SECONDS } from "@/lib/chat-retention";
import { connectDb } from "@/lib/db";

type Spec = [collection: string, keys: Record<string, 1 | -1>, options?: { unique?: true; expireAfterSeconds?: number; sparse?: true }];
const OWN: Spec[] = [
  ["classwork", { batch: 1, status: 1, dueAt: 1 }],
  ["classworksubmissions", { classwork: 1, student: 1 }, { unique: true }],
  ["classworksubmissions", { batch: 1, status: 1 }], ["classworksubmissions", { student: 1, status: 1 }],
  ["classcomments", { parent: 1, privateFor: 1, createdAt: 1 }],
  ["attemptarchives", { examId: 1, studentId: 1 }], ["attemptarchives", { studentId: 1, submittedAt: -1 }],
  ["examfeedback", { student: 1, readyAt: -1 }], ["examnotes", { exam: 1 }],
  ["monitorevents", { examId: 1, _id: 1 }], ["monitorevents", { attemptId: 1, at: 1 }],
  ["communityposts", { author: 1, _id: -1 }], ["communityposts", { tags: 1, _id: -1 }], ["communityposts", { saves: 1, _id: -1 }], ["communityreplies", { post: 1, _id: 1 }],
  ["communitymembers", { following: 1 }], ["communitynotices", { to: 1, at: -1 }], ["communitynotices", { at: 1 }, { expireAfterSeconds: 90 * 86_400 }],
  ["communitychats", { people: 1, "last.at": -1 }], ["communitychatmessages", { chat: 1, _id: -1 }], ["communitychatmessages", { createdAt: 1 }, { expireAfterSeconds: CHAT_TTL_SECONDS }],
  ["communitychatphotos", { chat: 1 }], ["communitychatphotos", { createdAt: 1 }], ["communityblocks", { by: 1 }], ["communityblocks", { who: 1 }],
  ["solves", { user: 1, solvedAt: 1 }], ["designs", { user: 1, solvedAt: 1 }], ["projectideas", { published: 1, _id: -1 }], ["projectbuilds", { idea: 1 }], ["videocourses", { published: 1, _id: -1 }], ["videocourseprogress", { course: 1 }], ["videocourseprogress", { user: 1, at: -1 }], ["communityposts", { kind: 1, _id: -1 }], ["communityposts", { group: 1, _id: -1 }],
  ["reflectionruns", { createdAt: -1 }], ["reflectionruns", { status: 1, createdAt: -1 }], ["reflectionruns", { sourcePostId: 1, createdAt: -1 }],
  ["academicinterventions", { studentId: 1, createdAt: -1 }], ["academicinterventions", { status: 1, createdAt: -1 }],
  ["appsessions", { user: 1 }], ["appdevices", { user: 1 }], ["appdevices", { session: 1 }], ["appdevices", { seenAt: 1 }, { expireAfterSeconds: 90 * 86_400 }], ["appbrowsers", { user: 1 }], ["appbrowsers", { seenAt: 1 }, { expireAfterSeconds: 90 * 86_400 }], ["appsessions", { expiresAt: 1 }, { expireAfterSeconds: 0 }],
  ["battles", { a: 1, _id: -1 }], ["battles", { b: 1, _id: -1 }], ["battles", { goneAt: 1 }, { expireAfterSeconds: 0 }], ["aethrianotes", { user: 1, about: 1 }], ["presence", { at: 1 }, { expireAfterSeconds: 3600 }], ["practiceonline", { at: 1 }, { expireAfterSeconds: 180 }],
  ["deeds", { at: 1 }, { expireAfterSeconds: 365 * 86_400 }], ["faults", { last: 1 }, { expireAfterSeconds: 30 * 86_400 }],
  ["plannedposts", { status: 1, at: 1 }], ["plannedposts", { batch: 1, status: 1, at: 1 }],
  ["bulletins", { until: 1 }], ["bulletinphotos", { posted: 1, createdAt: 1 }], ["letters", { by: 1, lastAt: -1 }], ["letters", { state: 1, lastAt: -1 }],
  ["telegramlinks", { chat: 1 }], ["telegramsends", { at: -1 }],
  ["meetings", { code: 1 }, { unique: true }], ["labs", { goneAt: 1 }, { expireAfterSeconds: 0 }],
  ["ratelimits", { expiresAt: 1 }, { expireAfterSeconds: 0 }],
];
/** Without these, each of these reads goes through every answer ever given in a live class, or every exam. */
const FASTER: Spec[] = [
  ["liveresponses", { student: 1, submittedAt: -1 }], ["liveresponses", { batch: 1, pendingReview: 1 }], ["exams", { examType: 1, status: 1 }],
  ["users", { role: 1, name: 1 }], ["batches", { students: 1 }], ["exams", { teacherId: 1, startDate: -1 }], ["exams", { batches: 1, status: 1 }], ["attempts", { examId: 1, status: 1 }], ["liveactivities", { session: 1, createdAt: -1 }],
];
const ORIGINAL: Spec[] = [
  ["users", { email: 1 }, { unique: true }], ["users", { auth0Id: 1 }, { unique: true, sparse: true }],
  ["batches", { code: 1 }, { unique: true }], ["batches", { teacherId: 1 }],
  ["questions", { examId: 1 }],
  ["attempts", { studentId: 1, examId: 1 }, { unique: true }],
  ["livesessions", { batch: 1, status: 1 }], ["liveresponses", { activity: 1, student: 1 }, { unique: true }],
  ["announcements", { batchId: 1, createdAt: -1 }], ["certificates", { certificateId: 1 }, { unique: true }],
];

export async function createIndexes(all: boolean) {
  const db = mongoose.connection.db!;
  for (const [name, keys, options] of [...OWN, ...FASTER, ...(all ? ORIGINAL : [])]) {
    try {
      await db.collection(name).createIndex(keys, options ?? {});
    } catch (err) {
      // If a TTL index already exists with an older duration (e.g. 1 year -> 6 hours), update its TTL in place.
      const code = (err as { code?: number; codeName?: string }).codeName;
      if (options?.expireAfterSeconds !== undefined && code === "IndexOptionsConflict") {
        await db.command({ collMod: name, index: { keyPattern: keys, expireAfterSeconds: options.expireAfterSeconds } });
      } else {
        throw err;
      }
    }
  }
}

if (process.argv[1]?.endsWith("indexes.ts")) {
  const all = process.argv.includes("--all");
  await connectDb();
  const { host, name } = mongoose.connection;
  if (all && !["localhost", "127.0.0.1"].includes(host)) throw new Error("--all is only for a local database.");
  // Attempts must be one per student per exam, or two tabs could start two attempts at once.
  const attempts = await mongoose.connection.db!.collection("attempts").indexes().catch(() => []);
  await createIndexes(all);
  console.log(`Indexes are ready on ${name}.`);
  if (!all && !attempts.some((i) => i.unique && "studentId" in i.key && "examId" in i.key)) console.warn("Warning: the shared 'attempts' collection has no unique (studentId, examId) index. Check the original backend's Attempt model before going live.");
  await mongoose.disconnect();
}
