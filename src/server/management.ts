import "server-only";
import { adminEmails } from "@/lib/admins";
import { examPhase } from "@/lib/exam-core";
import { dayKey } from "@/lib/format";
import { Attempt, Batch, Classwork, Course, Exam, LiveSession, User } from "@/lib/models";
import type { ReadyUser } from "@/lib/session";
import type { AttemptDoc, BatchDoc, ClassworkDoc, CourseDoc, ExamDoc, UserDoc } from "@/lib/types";
import { insightsFor } from "./home";
import { trackStudents } from "./track";

export interface EducatorRow {
  id: string;
  name: string;
  email: string;
  photo: string;
  classes: number;
  students: number;
  exams: number;
  openExams: number;
  attempts: number;
  sharedWork: number;
  liveSessions: number;
  avgScore: number | null;
}

export interface ShareBatch {
  id: string;
  name: string;
  code: string;
  teacher: string;
  students: number;
}

export interface ShareExam {
  id: string;
  title: string;
  subject: string;
  phase: "open" | "upcoming";
  questions: number;
  duration: number;
  startDate: Date;
  endDate: Date | null;
}

export interface ShareCourse {
  id: string;
  title: string;
  topic: string;
  lessons: number;
}

export async function managementHome(user: ReadyUser) {
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [
    educators,
    pendingEducators,
    batches,
    exams,
    attempts30,
    classwork,
    live30,
    courses,
    tracked,
  ] = await Promise.all([
    User.find({ $or: [{ role: "teacher", isApproved: true }, { role: "admin" }, { email: { $in: adminEmails() } }] })
      .select("name email photo")
      .sort({ name: 1 })
      .lean<UserDoc[]>(),
    User.countDocuments({ role: "teacher", isApproved: false, email: { $nin: adminEmails() } }),
    Batch.find({ archivedAt: null })
      .select("name code teacherId students lectures")
      .sort({ name: 1 })
      .lean<BatchDoc[]>(),
    Exam.find().select("title subject teacherId status startDate endDate questionCount duration").sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>(),
    Attempt.find({ status: { $ne: "in-progress" }, submittedAt: { $gte: since30 } })
      .select("examId studentId percentage submittedAt")
      .lean<AttemptDoc[]>(),
    Classwork.find({ status: "published" }).select("batch author").lean<ClassworkDoc[]>(),
    LiveSession.find({ startedAt: { $gte: since30 } }).select("teacher batch").lean<{ teacher: unknown; batch: unknown }[]>(),
    Course.find({ published: true }).select("title topic lessons").sort({ _id: -1 }).limit(12).lean<CourseDoc[]>(),
    trackStudents(user),
  ]);

  const insights = await insightsFor(user, exams);
  const teacherById = new Map(educators.map((e) => [String(e._id), e.name]));

  // Map examId -> teacherId
  const examOwner = new Map(exams.map((e) => [String(e._id), String(e.teacherId)]));

  // Build educator performance rows
  const educatorRows: EducatorRow[] = educators.map((e) => {
    const id = String(e._id);
    const ownBatches = batches.filter((b) => String(b.teacherId) === id);
    const ownBatchIds = new Set(ownBatches.map((b) => String(b._id)));
    const studentSet = new Set(ownBatches.flatMap((b) => b.students.map(String)));
    const ownExams = exams.filter((x) => String(x.teacherId) === id);
    const openExams = ownExams.filter((x) => examPhase(x) === "open").length;
    const ownAttempts = attempts30.filter((a) => examOwner.get(String(a.examId)) === id);
    const sharedWork =
      classwork.filter((c) => ownBatchIds.has(String(c.batch))).length +
      ownBatches.reduce((sum, b) => sum + (b.lectures?.length ?? 0), 0);
    const liveSessions = live30.filter((l) => String(l.teacher) === id).length;
    const avgScore = ownAttempts.length
      ? Math.round(ownAttempts.reduce((sum, a) => sum + a.percentage, 0) / ownAttempts.length)
      : null;

    return {
      id,
      name: e.name,
      email: e.email,
      photo: e.photo || "",
      classes: ownBatches.length,
      students: studentSet.size,
      exams: ownExams.length,
      openExams,
      attempts: ownAttempts.length,
      sharedWork,
      liveSessions,
      avgScore,
    };
  }).sort((a, b) => (b.attempts + b.sharedWork + b.liveSessions) - (a.attempts + a.sharedWork + a.liveSessions));

  // Student score distribution (30 days)
  const strong = attempts30.filter((a) => a.percentage >= 75).length;
  const passing = attempts30.filter((a) => a.percentage >= 40 && a.percentage < 75).length;
  const low = attempts30.filter((a) => a.percentage < 40).length;
  const distTotal = attempts30.length || 1;
  const distribution = [
    { label: "75% and above (Strong)", count: strong, percent: Math.round((strong / distTotal) * 100) },
    { label: "40% – 74% (Passing)", count: passing, percent: Math.round((passing / distTotal) * 100) },
    { label: "Below 40% (Needs support)", count: low, percent: Math.round((low / distTotal) * 100) },
  ];

  // Unique learners enrolled across active batches
  const totalLearners = new Set(batches.flatMap((b) => b.students.map(String))).size;
  const activeLearnersWeek = tracked.rows.filter((r) => !r.quiet).length;
  const quietLearners = tracked.rows.filter((r) => r.quiet).slice(0, 8);
  const topLearners = [...tracked.rows]
    .sort((a, b) => (b.week + b.solved) - (a.week + a.solved))
    .slice(0, 8);

  // Student-facing shareable items
  const shareExams: ShareExam[] = exams
    .map((e) => ({ exam: e, phase: examPhase(e) }))
    .filter((x): x is { exam: ExamDoc; phase: "open" | "upcoming" } => x.phase === "open" || x.phase === "upcoming")
    .slice(0, 12)
    .map(({ exam: e, phase }) => ({
      id: String(e._id),
      title: e.title,
      subject: e.subject,
      phase,
      questions: e.questionCount,
      duration: e.duration,
      startDate: e.startDate,
      endDate: e.endDate ?? null,
    }));

  const shareBatches: ShareBatch[] = batches.slice(0, 16).map((b) => ({
    id: String(b._id),
    name: b.name,
    code: b.code,
    teacher: teacherById.get(String(b.teacherId)) ?? "Faculty",
    students: b.students.length,
  }));

  const shareCourses: ShareCourse[] = courses.map((c) => ({
    id: String(c._id),
    title: c.title,
    topic: c.topic,
    lessons: c.lessons.length,
  }));

  return {
    todayKey: dayKey(new Date()),
    kpis: {
      educators: educators.length,
      pendingEducators,
      learners: totalLearners,
      activeLearnersWeek,
      examsTaken30: insights.taken,
      avgScore: insights.average,
      totalShared: educatorRows.reduce((s, r) => s + r.sharedWork, 0),
    },
    days: insights.days,
    examAverages: insights.exams,
    help: insights.help,
    educators: educatorRows,
    distribution,
    quietLearners,
    topLearners,
    shareExams,
    shareBatches,
    shareCourses,
  };
}
