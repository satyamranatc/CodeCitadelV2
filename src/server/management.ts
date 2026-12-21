import "server-only";
import { adminEmails } from "@/lib/admins";
import { effectiveCloseAt, examPhase, type ExamPhase } from "@/lib/exam-core";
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
  closedExams: number;
  draftExams: number;
  totalQuestions: number;
  attempts: number;
  passRate: number | null;
  lectures: number;
  classwork: number;
  sharedWork: number;
  liveSessions: number;
  avgScore: number | null;
}

export interface ExamDepthRow {
  id: string;
  title: string;
  subject: string;
  teacherId: string;
  teacherName: string;
  phase: ExamPhase;
  questions: number;
  duration: number;
  attempts: number;
  passRate: number | null;
  avgScore: number | null;
  startDate: Date;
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
  teacher: string;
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

export async function managementHome(user: ReadyUser, selectedTeacherId?: string) {
  const since30 = new Date(Date.now() - 30 * 86_400_000);
  const [
    educators,
    pendingEducators,
    allBatches,
    allExams,
    allAttempts,
    allClasswork,
    allLive30,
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
    Exam.find({ selfPractice: { $ne: true } })
      .select("title subject teacherId status startDate endDate questionCount duration passingMarks totalMarks")
      .sort({ startDate: -1 })
      .limit(300)
      .lean<ExamDoc[]>(),
    Attempt.find({ status: { $ne: "in-progress" } })
      .select("examId studentId score percentage submittedAt")
      .lean<AttemptDoc[]>(),
    Classwork.find({ status: "published" }).select("batch author").lean<ClassworkDoc[]>(),
    LiveSession.find({ startedAt: { $gte: since30 } }).select("teacher batch").lean<{ teacher: unknown; batch: unknown }[]>(),
    Course.find({ published: true }).select("title topic lessons").sort({ _id: -1 }).limit(12).lean<CourseDoc[]>(),
    trackStudents(user),
  ]);

  const teacherById = new Map(educators.map((e) => [String(e._id), e.name]));
  const activeTeacher = selectedTeacherId && teacherById.has(selectedTeacherId) ? selectedTeacherId : "";

  const examById = new Map(allExams.map((e) => [String(e._id), e]));
  const examOwner = new Map(allExams.map((e) => [String(e._id), String(e.teacherId)]));
  const isPassed = (a: AttemptDoc) => {
    const ex = examById.get(String(a.examId));
    if (ex && ex.passingMarks > 0) return a.score >= ex.passingMarks;
    return a.percentage >= 40;
  };

  // Build full educator rows (always computed for all teachers so the teacher filter strip shows counts)
  const allEducatorRows: EducatorRow[] = educators.map((e) => {
    const id = String(e._id);
    const ownBatches = allBatches.filter((b) => String(b.teacherId) === id);
    const ownBatchIds = new Set(ownBatches.map((b) => String(b._id)));
    const studentSet = new Set(ownBatches.flatMap((b) => b.students.map(String)));
    const ownExams = allExams.filter((x) => String(x.teacherId) === id);
    const openExams = ownExams.filter((x) => examPhase(x) === "open").length;
    const closedExams = ownExams.filter((x) => examPhase(x) === "closed").length;
    const draftExams = ownExams.filter((x) => examPhase(x) === "draft").length;
    const totalQuestions = ownExams.reduce((sum, x) => sum + (x.questionCount ?? 0), 0);
    const ownAttempts = allAttempts.filter((a) => examOwner.get(String(a.examId)) === id);
    const lectures = ownBatches.reduce((sum, b) => sum + (b.lectures?.length ?? 0), 0);
    const cw = allClasswork.filter((c) => ownBatchIds.has(String(c.batch))).length;
    const liveSessions = allLive30.filter((l) => String(l.teacher) === id).length;
    const avgScore = ownAttempts.length
      ? Math.round(ownAttempts.reduce((sum, a) => sum + a.percentage, 0) / ownAttempts.length)
      : null;
    const passRate = ownAttempts.length
      ? Math.round((ownAttempts.filter(isPassed).length / ownAttempts.length) * 100)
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
      closedExams,
      draftExams,
      totalQuestions,
      attempts: ownAttempts.length,
      passRate,
      lectures,
      classwork: cw,
      sharedWork: lectures + cw,
      liveSessions,
      avgScore,
    };
  }).sort((a, b) => (b.exams + b.attempts + b.sharedWork) - (a.exams + a.attempts + a.sharedWork));

  // Scope everything below to the selected teacher (or entire institute when none selected)
  const batches = activeTeacher ? allBatches.filter((b) => String(b.teacherId) === activeTeacher) : allBatches;
  const scopedBatchIds = new Set(batches.map((b) => String(b._id)));
  const scopedStudentIds = new Set(batches.flatMap((b) => b.students.map(String)));
  const exams = activeTeacher ? allExams.filter((e) => String(e.teacherId) === activeTeacher) : allExams;
  const scopedExamIds = new Set(exams.map((e) => String(e._id)));
  const scopedAttempts = allAttempts.filter((a) => scopedExamIds.has(String(a.examId)));
  const attempts30 = scopedAttempts.filter((a) => a.submittedAt && +new Date(a.submittedAt) >= +since30);
  const educatorRows = activeTeacher ? allEducatorRows.filter((e) => e.id === activeTeacher) : allEducatorRows;

  const insights = await insightsFor(user, exams);

  // Per-exam depth rows
  const attemptsByExam = Map.groupBy(scopedAttempts, (a) => String(a.examId));
  const examDepth: ExamDepthRow[] = exams.slice(0, 20).map((e) => {
    const id = String(e._id);
    const list = attemptsByExam.get(id) ?? [];
    const avgScore = list.length ? Math.round(list.reduce((s, a) => s + a.percentage, 0) / list.length) : null;
    const passRate = list.length ? Math.round((list.filter(isPassed).length / list.length) * 100) : null;
    return {
      id,
      title: e.title,
      subject: e.subject,
      teacherId: String(e.teacherId),
      teacherName: teacherById.get(String(e.teacherId)) ?? "Faculty",
      phase: examPhase(e),
      questions: e.questionCount,
      duration: e.duration,
      attempts: list.length,
      passRate,
      avgScore,
      startDate: e.startDate,
    };
  });

  // Student score distribution (all scoped attempts in last 30d, falling back to all scoped attempts)
  const distSource = attempts30.length ? attempts30 : scopedAttempts;
  const strong = distSource.filter((a) => a.percentage >= 75).length;
  const passing = distSource.filter((a) => a.percentage >= 40 && a.percentage < 75).length;
  const low = distSource.filter((a) => a.percentage < 40).length;
  const distTotal = distSource.length || 1;
  const distribution = [
    { label: "75% and above (Strong)", count: strong, percent: Math.round((strong / distTotal) * 100) },
    { label: "40% – 74% (Passing)", count: passing, percent: Math.round((passing / distTotal) * 100) },
    { label: "Below 40% (Needs support)", count: low, percent: Math.round((low / distTotal) * 100) },
  ];

  // Learner progress filtered by teacher's batches
  const trackedScoped = activeTeacher
    ? tracked.rows.filter((r) => scopedBatchIds.has(r.classId) || scopedStudentIds.has(r.id))
    : tracked.rows;
  const activeLearnersWeek = trackedScoped.filter((r) => !r.quiet).length;
  const quietLearners = trackedScoped.filter((r) => r.quiet).slice(0, 10);
  const topLearners = [...trackedScoped]
    .sort((a, b) => (b.week + b.solved) - (a.week + a.solved))
    .slice(0, 10);

  // Shareable items scoped to selected teacher
  const shareExams: ShareExam[] = exams
    .map((e) => ({ exam: e, phase: examPhase(e) }))
    .filter((x): x is { exam: ExamDoc; phase: "open" | "upcoming" } => x.phase === "open" || x.phase === "upcoming")
    .slice(0, 12)
    .map(({ exam: e, phase }) => {
      const closeAt = effectiveCloseAt(e);
      return {
        id: String(e._id),
        title: e.title,
        subject: e.subject,
        teacher: teacherById.get(String(e.teacherId)) ?? "Faculty",
        phase,
        questions: e.questionCount,
        duration: e.duration,
        startDate: e.startDate,
        endDate: closeAt ? new Date(closeAt) : null,
      };
    });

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

  const passRateOverall = scopedAttempts.length
    ? Math.round((scopedAttempts.filter(isPassed).length / scopedAttempts.length) * 100)
    : null;
  const avgScoreOverall = scopedAttempts.length
    ? Math.round(scopedAttempts.reduce((s, a) => s + a.percentage, 0) / scopedAttempts.length)
    : null;

  return {
    todayKey: dayKey(new Date()),
    selectedTeacher: activeTeacher ? allEducatorRows.find((e) => e.id === activeTeacher) ?? null : null,
    teacherFilterList: allEducatorRows.map((e) => ({ id: e.id, name: e.name, photo: e.photo, exams: e.exams, classes: e.classes })),
    kpis: {
      educators: educatorRows.length,
      pendingEducators,
      batches: batches.length,
      learners: scopedStudentIds.size,
      activeLearnersWeek,
      examsCreated: exams.length,
      openExams: exams.filter((e) => examPhase(e) === "open").length,
      closedExams: exams.filter((e) => examPhase(e) === "closed").length,
      draftExams: exams.filter((e) => examPhase(e) === "draft").length,
      totalQuestions: exams.reduce((s, e) => s + (e.questionCount ?? 0), 0),
      totalAttempts: scopedAttempts.length,
      examsTaken30: attempts30.length,
      avgScore: avgScoreOverall,
      passRate: passRateOverall,
      totalShared: educatorRows.reduce((s, r) => s + r.sharedWork, 0),
      liveSessions30: educatorRows.reduce((s, r) => s + r.liveSessions, 0),
    },
    days: insights.days,
    examAverages: insights.exams,
    help: insights.help,
    educators: educatorRows,
    examDepth,
    distribution,
    quietLearners,
    topLearners,
    shareExams,
    shareBatches,
    shareCourses,
  };
}
