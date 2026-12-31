import "server-only";
import { connectDb } from "@/lib/db";
import { Attempt, Batch, Exam, StudentPraise, User } from "@/lib/models";
import { prepareActivePraises, type ActivePraiseItem } from "@/lib/praise";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, BatchDoc, ExamDoc, StudentPraiseDoc, UserDoc } from "@/lib/types";

async function hydratePraises(docs: StudentPraiseDoc[], now: Date, viewerId?: string): Promise<ActivePraiseItem[]> {
  if (!docs.length) return [];

  const userIds = new Set<string>();
  const studentIds = new Set<string>();
  const batchIds = new Set<string>();

  for (const d of docs) {
    const sid = String(d.student);
    studentIds.add(sid);
    userIds.add(sid);
    userIds.add(String(d.teacher));
    batchIds.add(String(d.batch));
    for (const ch of d.cheers ?? []) userIds.add(String(ch.from));
  }

  const [users, batches, attempts] = await Promise.all([
    User.find({ _id: { $in: [...userIds] } }).select("name photo").lean<Pick<UserDoc, "_id" | "name" | "photo">[]>(),
    Batch.find({ _id: { $in: [...batchIds] } }).select("name").lean<Pick<BatchDoc, "_id" | "name">[]>(),
    Attempt.find({ studentId: { $in: [...studentIds] }, status: { $ne: "in-progress" } })
      .select("studentId examId percentage answers.needsReview")
      .lean<Pick<AttemptDoc, "studentId" | "examId" | "percentage" | "answers">[]>(),
  ]);

  const gradedAttempts = attempts.filter((a) => !(a.answers ?? []).some((ans) => ans.needsReview));
  const examIds = [...new Set(gradedAttempts.map((a) => String(a.examId)))];
  const exams = examIds.length
    ? await Exam.find({ _id: { $in: examIds } }).select("batches").lean<Pick<ExamDoc, "_id" | "batches">[]>()
    : [];

  const examBatches = new Map<string, Set<string>>(
    exams.map((e) => [String(e._id), new Set((e.batches ?? []).map(String))]),
  );

  // Group graded exam percentages per student (overall + per batch)
  const overallByStudent = new Map<string, number[]>();
  const classByStudentBatch = new Map<string, number[]>();
  for (const a of gradedAttempts) {
    const sid = String(a.studentId);
    const pct = Math.round(a.percentage ?? 0);
    const ov = overallByStudent.get(sid);
    if (ov) ov.push(pct);
    else overallByStudent.set(sid, [pct]);

    const bSet = examBatches.get(String(a.examId));
    if (bSet) {
      for (const bid of bSet) {
        if (!batchIds.has(bid)) continue;
        const key = `${sid}:${bid}`;
        const list = classByStudentBatch.get(key);
        if (list) list.push(pct);
        else classByStudentBatch.set(key, [pct]);
      }
    }
  }

  const userById = new Map(users.map((u) => [String(u._id), u]));
  const batchById = new Map(batches.map((b) => [String(b._id), b]));

  const items: ActivePraiseItem[] = [];
  for (const d of docs) {
    const sid = String(d.student);
    const bid = String(d.batch);
    const student = userById.get(sid);
    const batch = batchById.get(bid);
    if (!student || !batch) continue;
    const teacher = userById.get(String(d.teacher));

    const classScores = classByStudentBatch.get(`${sid}:${bid}`) ?? [];
    const overallScores = overallByStudent.get(sid) ?? [];
    const scores = classScores.length ? classScores : overallScores;
    const examScope: "class" | "overall" | null = classScores.length ? "class" : overallScores.length ? "overall" : null;
    const examAvgPercent = scores.length ? Math.round(scores.reduce((s, n) => s + n, 0) / scores.length) : null;
    const examBestPercent = scores.length ? Math.max(...scores) : null;

    const likes = (d.likes ?? []).map(String);
    const cheers = [...(d.cheers ?? [])]
      .sort((a, b) => +new Date(b.at) - +new Date(a.at))
      .slice(0, 12)
      .map((c) => {
        const u = userById.get(String(c.from));
        return {
          fromId: String(c.from),
          fromName: u?.name ?? "Classmate",
          fromPhoto: u?.photo,
          text: c.text,
          at: new Date(c.at).toISOString(),
        };
      });

    items.push({
      id: String(d._id),
      batchId: bid,
      batchName: batch.name,
      studentId: sid,
      studentName: student.name,
      studentPhoto: student.photo,
      teacherId: String(d.teacher),
      teacherName: teacher?.name ?? "Teacher",
      teacherPhoto: teacher?.photo,
      comment: d.comment ?? "",
      manualOrder: d.manualOrder ?? null,
      examAvgPercent,
      examBestPercent,
      examCount: scores.length,
      examScope,
      likeCount: likes.length,
      likedByMe: Boolean(viewerId && likes.includes(viewerId)),
      cheers,
      createdAt: new Date(d.createdAt).toISOString(),
      expiresAt: new Date(d.expiresAt).toISOString(),
    });
  }

  return prepareActivePraises(items, now);
}

/** Active 24-hour praises inside one classroom, ranked by teacher order or exam scorecard automatically. */
export async function activePraisesForClass(batchId: string, viewerId?: string): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date();
  const docs = await StudentPraise.find({ batch: batchId, expiresAt: { $gt: now } })
    .sort({ createdAt: -1 })
    .limit(40)
    .lean<StudentPraiseDoc[]>();
  return hydratePraises(docs, now, viewerId);
}

/**
 * Active 24-hour praises visible on the Home screen right-corner spotlight.
 * Automatically ordered by teacher manual order / exam scorecard (with the signed-in student's own praise prioritized when viewing Home).
 */
export async function activePraisesForHome(user: Pick<ReadyUser, "id" | "role">, classIds: readonly string[]): Promise<ActivePraiseItem[]> {
  await connectDb();
  const now = new Date();
  const filter = user.role === "admin"
    ? { expiresAt: { $gt: now } }
    : user.role === "teacher"
      ? {
          expiresAt: { $gt: now },
          $or: [...(classIds.length ? [{ batch: { $in: classIds } }] : []), { teacher: user.id }],
        }
      : {
          expiresAt: { $gt: now },
          $or: [...(classIds.length ? [{ batch: { $in: classIds } }] : []), { student: user.id }],
        };

  const docs = await StudentPraise.find(filter)
    .sort({ createdAt: -1 })
    .limit(30)
    .lean<StudentPraiseDoc[]>();

  return hydratePraises(docs, now, user.id);
}
