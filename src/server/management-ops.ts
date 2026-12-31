import "server-only";
import { isValidObjectId, Types } from "mongoose";
import { adminEmails } from "@/lib/admins";
import { addDays, isAttended, splitOf, tally, type Mark, type Split } from "@/lib/attendance";
import { cached } from "@/lib/cached";
import { connectDb } from "@/lib/db";
import { defaultMonitoring, effectiveCloseAt, examPhase, type ExamPhase } from "@/lib/exam-core";
import {
  buildExamReportAnalytics,
  type EnhancedStudentReportRow,
} from "@/lib/exam-report-analytics";
import { dayKey, fmtDate } from "@/lib/format";
import {
  computeConductedMinutes,
  countScheduledInRange,
  evaluateStudentAttention,
  fmtHours,
  liveSessionMinutes,
  slotDurationMinutes,
  weekdayOfDayKey,
  STATUS_WORDS,
  type AcademicStatus,
  type AttentionSignal,
  type TimeSlot,
} from "@/lib/management-analytics";
import {
  AcademicIntervention,
  Announcement,
  Attempt,
  Batch,
  Classwork,
  Course,
  CourseProgress,
  Design,
  Exam,
  Feedback,
  LabDay,
  LiveSession,
  Member,
  MonitorEvent,
  Online,
  Post,
  Presence,
  Question,
  ReadDay,
  Register,
  Solve,
  Subject,
  Submission,
  User,
  Watch,
} from "@/lib/models";
import { seesInstitute } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import type {
  AcademicInterventionDoc,
  AttemptDoc,
  BatchDoc,
  ClassworkDoc,
  CourseDoc,
  CourseProgressDoc,
  DesignDoc,
  ExamDoc,
  FeedbackDoc,
  LabDayDoc,
  LiveSessionDoc,
  MonitorEventDoc,
  QuestionDoc,
  ReadDayDoc,
  RegisterDoc,
  SolveDoc,
  SubjectDoc,
  SubmissionDoc,
  UserDoc,
  WatchDoc,
} from "@/lib/types";
import { dayOf, registerId } from "./attendance";

const DAY_MS = 86_400_000;
export type DateWindow = 7 | 30 | 90;

export function normalizeDays(raw: unknown, fallback: DateWindow = 30): DateWindow {
  const n = Number(raw);
  return n === 7 || n === 30 || n === 90 ? n : fallback;
}

function assertInstitute(user: ReadyUser) {
  if (!seesInstitute(user)) throw new Error("Institute management access required.");
}

const classIdOf = (r: Pick<RegisterDoc, "_id">) => r._id.slice(0, -11);
/** The newest register with a mark in it, as a count of who came and how. */
function lastRollOf(held: RegisterDoc[]): ({ day: string } & Split) | null {
  const last = held.filter((r) => r.marks.some((m) => m.mark !== "off")).sort((a, b) => a._id.localeCompare(b._id)).at(-1);
  return last ? { day: dayOf(last), ...splitOf(last.marks) } : null;
}

/**
 * Teachers who have done something here at any time, not only in the days a page shows. What was read already answers it for most of
 * them, so only the silent ones are looked up, and when there are none nothing is read at all.
 */
async function startedTeachers(teachers: UserDoc[], batches: RawBatch[], seen: { exams: ExamDoc[]; work: ClassworkDoc[]; live: LiveSessionDoc[] }) {
  const known = new Set([
    ...seen.exams.map((e) => String(e.teacherId)),
    ...seen.work.map((w) => String(w.createdBy)),
    ...seen.live.map((l) => String(l.teacher)),
    ...batches.filter((b) => b.lecturesCount > 0).map((b) => String(b.teacherId)),
  ]);
  const silent = teachers.filter((t) => !known.has(String(t._id))).map((t) => t._id);
  if (!silent.length) return known;
  const found = await Promise.all([
    Announcement.distinct("createdBy", { createdBy: { $in: silent } }),
    Post.distinct("author", { author: { $in: silent } }),
    // Also a draft: whoever is writing their first exam has begun.
    Exam.distinct("teacherId", { teacherId: { $in: silent }, selfPractice: { $ne: true } }),
    Classwork.distinct("createdBy", { createdBy: { $in: silent } }),
    LiveSession.distinct("teacher", { teacher: { $in: silent } }),
    Register.distinct("by", { by: { $in: silent } }),
  ]);
  for (const id of found.flat()) known.add(String(id));
  return known;
}

function daySeries(endDay: string, count: number): string[] {
  const out: string[] = [];
  for (let i = count - 1; i >= 0; i--) out.push(addDays(endDay, -i));
  return out;
}

function avgOrNull(nums: number[]): number | null {
  if (!nums.length) return null;
  return Math.round(nums.reduce((a, b) => a + b, 0) / nums.length);
}

interface RawBatch {
  _id: BatchDoc["_id"];
  name: string;
  section?: string;
  teacherId: BatchDoc["teacherId"];
  subjectId?: BatchDoc["subjectId"];
  students: BatchDoc["students"];
  slots?: TimeSlot[];
  lecturesCount: number;
  createdAt?: Date;
}

/** The days asked for, and as many before them to compare with. */
function windowOf(today: string, days: DateWindow) {
  const curDays = daySeries(today, days);
  const curFrom = curDays[0]!;
  const prevDays = daySeries(addDays(curFrom, -1), days);
  return { today, days, curDays, prevDays, curFrom, prevFrom: prevDays[0]!, sinceBoth: new Date(Date.now() - days * 2 * DAY_MS), weekAgo: addDays(today, -6) };
}

/**
 * Rows whose id is "student:day", between two days. One range for each student and not one id for each day: with 400 students
 * and 90 days that is 400 ranges in place of 72,000 ids, which were megabytes of text for every look at a page.
 */
const daysOf = (students: string[], from: string, to: string) => ({ $or: students.map((id) => ({ _id: { $gte: `${id}:${from}`, $lte: `${id}:${to}` } })) });

/** A course's lessons hold their whole text. Here only their number matters, so the database counts them. */
interface RawCourse { _id: CourseDoc["_id"]; title: string; topic: string; lessonCount: number }
const publishedCourses = () => Course.aggregate<RawCourse>([{ $match: { published: true } }, { $project: { title: 1, topic: 1, lessonCount: { $size: { $ifNull: ["$lessons", []] } } } }]);

/**
 * The whole institute with everything worked out, kept for a minute. Every management page starts from this one answer, so a manager who
 * goes from page to page, or two managers at once, read and count it once.
 */
async function institute(days: DateWindow) {
  await connectDb();
  const today = dayKey(new Date());
  return cached(`mgmt-ops:${today}:${days}`, 60_000, async () => {
    const snap = await loadInstituteSnapshot(today, days);
    return { snap, core: computeCoreMetrics(snap) };
  });
}

/** Reads the window asked for and the one before it together, so comparing the two needs no more trips to the database. */
async function loadInstituteSnapshot(today: string, days: DateWindow) {
  const { sinceBoth, ...span } = windowOf(today, days), { prevFrom } = span;
  const todayStart = new Date(`${today}T00:00:00+05:30`);
  const onlineCutoff = new Date(Date.now() - 270_000);

  const [teachersRaw, batchesRaw, subjectsRaw] = await Promise.all([
    User.find({
      $or: [
        { role: "teacher", isApproved: true },
        { role: "admin" },
        { email: { $in: adminEmails() } },
      ],
    })
      .select("name email photo role")
      .sort({ name: 1 })
      .lean<UserDoc[]>(),
    Batch.aggregate<RawBatch>([
      { $match: { archivedAt: null } },
      { $sort: { _id: 1 } },
      {
        $project: {
          name: 1,
          section: 1,
          teacherId: 1,
          subjectId: 1,
          students: 1,
          slots: 1,
          createdAt: 1,
          lecturesCount: { $size: { $ifNull: ["$lectures", []] } },
        },
      },
    ]),
    Subject.find().select("name modules").lean<SubjectDoc[]>(),
  ]);

  const batchIds = batchesRaw.map((b) => b._id);
  const studentIdSet = new Set(batchesRaw.flatMap((b) => b.students.map(String)));
  const studentIds = [...studentIdSet];

  const [
    studentsRaw,
    registersRaw,
    liveSessionsRaw,
    examsRaw,
    classworkRaw,
    labDaysRaw,
    readDaysRaw,
    watchesRaw,
    solvesRaw,
    designsRaw,
    courseProgRaw,
    coursesRaw,
    interventionsRaw,
    presenceTodayRaw,
    onlineTodayRaw,
    membersSeenTodayRaw,
  ] = await Promise.all([
    studentIds.length
      ? User.find({ _id: { $in: studentIds } })
          .select("name email photo rollNumber class createdAt")
          .lean<UserDoc[]>()
      : Promise.resolve([] as UserDoc[]),
    batchIds.length
      ? Register.find({
          $or: batchesRaw.map((b) => ({
            _id: { $gte: registerId(String(b._id), prevFrom), $lte: registerId(String(b._id), today) },
          })),
        })
          .select("held kind by marks.student marks.mark updatedAt")
          .sort({ _id: 1 })
          .lean<RegisterDoc[]>()
      : Promise.resolve([] as RegisterDoc[]),
    batchIds.length
      ? LiveSession.find({ batch: { $in: batchIds }, startedAt: { $gte: sinceBoth } })
          .select("batch teacher title status startedAt endedAt lastActivityAt attendance")
          .sort({ startedAt: -1 })
          .lean<LiveSessionDoc[]>()
      : Promise.resolve([] as LiveSessionDoc[]),
    Exam.find({ selfPractice: { $ne: true }, status: { $ne: "draft" } })
      .select("title subject teacherId status startDate endDate duration batches totalMarks")
      .sort({ startDate: -1 })
      .lean<ExamDoc[]>(),
    batchIds.length
      ? Classwork.find({ batch: { $in: batchIds }, status: "published", type: "assignment" })
          .select("batch createdBy title points dueAt createdAt")
          .sort({ createdAt: -1 })
          .lean<ClassworkDoc[]>()
      : Promise.resolve([] as ClassworkDoc[]),
    studentIds.length
      ? LabDay.find(daysOf(studentIds, prevFrom, today))
          .select("seconds runs lines langs")
          .lean<LabDayDoc[]>()
      : Promise.resolve([] as LabDayDoc[]),
    studentIds.length
      ? ReadDay.find(daysOf(studentIds, prevFrom, today))
          .select("seconds")
          .lean<ReadDayDoc[]>()
      : Promise.resolve([] as ReadDayDoc[]),
    studentIds.length
      ? Watch.find({ user: { $in: studentIds }, at: { $gte: sinceBoth } })
          .select("user length percent at")
          .lean<WatchDoc[]>()
      : Promise.resolve([] as WatchDoc[]),
    studentIds.length
      ? Solve.find({ user: { $in: studentIds }, solvedAt: { $ne: null } })
          .select("user problem solvedAt at")
          .lean<SolveDoc[]>()
      : Promise.resolve([] as SolveDoc[]),
    studentIds.length
      ? Design.find({ user: { $in: studentIds }, solvedAt: { $ne: null } })
          .select("user solvedAt at")
          .lean<DesignDoc[]>()
      : Promise.resolve([] as DesignDoc[]),
    studentIds.length
      ? CourseProgress.find({ user: { $in: studentIds } })
          .select("course user done doneAt at")
          .lean<CourseProgressDoc[]>()
      : Promise.resolve([] as CourseProgressDoc[]),
    publishedCourses(),
    studentIds.length
      ? AcademicIntervention.find({ studentId: { $in: studentIds } })
          .sort({ createdAt: -1 })
          .limit(200)
          .lean<AcademicInterventionDoc[]>()
      : Promise.resolve([] as AcademicInterventionDoc[]),
    Presence.find({ at: { $gte: todayStart } }).select("_id at").lean<{ _id: string; at: Date }[]>(),
    Online.find({ learner: true, at: { $gte: todayStart } }).select("_id").lean<{ _id: string }[]>(),
    Member.find({ seenAt: { $gte: todayStart } }).select("_id").lean<{ _id: unknown }[]>(),
  ]);

  const examIds = examsRaw.map((e) => e._id);
  const classworkIds = classworkRaw.map((w) => w._id);

  const [startedIds, attemptsRaw, submissionsRaw] = await Promise.all([
    startedTeachers(teachersRaw, batchesRaw, { exams: examsRaw, work: classworkRaw, live: liveSessionsRaw }),
    examIds.length && studentIds.length
      ? Attempt.find({
          examId: { $in: examIds },
          studentId: { $in: studentIds },
          status: { $ne: "in-progress" },
          submittedAt: { $gte: sinceBoth },
        })
          .select("studentId examId percentage score totalMarks submittedAt answers.needsReview")
          .sort({ submittedAt: 1, _id: 1 })
          .lean<AttemptDoc[]>()
      : Promise.resolve([] as AttemptDoc[]),
    classworkIds.length && studentIds.length
      ? Submission.find({
          classwork: { $in: classworkIds },
          student: { $in: studentIds },
        })
          .select("classwork batch student status grade feedback turnedInAt returnedAt aiReview.marks aiReview.maxMarks")
          .lean<SubmissionDoc[]>()
      : Promise.resolve([] as SubmissionDoc[]),
  ]);

  return {
    ...span,
    startedIds,
    teachersRaw,
    batchesRaw,
    subjectsRaw,
    studentsRaw,
    registersRaw,
    liveSessionsRaw,
    examsRaw,
    classworkRaw,
    attemptsRaw,
    submissionsRaw,
    labDaysRaw,
    readDaysRaw,
    watchesRaw,
    solvesRaw,
    designsRaw,
    courseProgRaw,
    coursesRaw,
    interventionsRaw,
    presenceTodayRaw,
    onlineTodayRaw,
    membersSeenTodayRaw,
    onlineCutoffMs: +onlineCutoff,
  };
}

type Snapshot = Awaited<ReturnType<typeof loadInstituteSnapshot>>;

/**
 * The same kind of snapshot for one student, from that student's own rows only. The numbers come out of the same sums as in the lists, so
 * a profile and a list never disagree. What a profile shows besides the numbers comes along, so nothing is read twice.
 */
async function loadStudent(studentId: string) {
  await connectDb();
  const me = new Types.ObjectId(studentId);
  const { sinceBoth, ...span } = windowOf(dayKey(new Date()), 90);
  const { today, prevFrom } = span;

  const [user, batches, attempts, submissions, labDays, readDays, watches, solves, designs, courseProgs, courses, interventions, feedbacks] = await Promise.all([
    User.findById(studentId).select("name email photo rollNumber class createdAt").lean<UserDoc>(),
    Batch.aggregate<Omit<RawBatch, "students"> & { progress: BatchDoc["studentProgress"] }>([
      { $match: { students: me, archivedAt: null } },
      // Oldest first, here and in the lists. The first class is the one whose teacher a profile names.
      { $sort: { _id: 1 } },
      {
        $project: {
          name: 1,
          section: 1,
          teacherId: 1,
          subjectId: 1,
          slots: 1,
          createdAt: 1,
          lecturesCount: { $size: { $ifNull: ["$lectures", []] } },
          progress: { $filter: { input: { $ifNull: ["$studentProgress", []] }, cond: { $eq: ["$$this.studentId", me] } } },
        },
      },
    ]),
    Attempt.find({ studentId, status: { $ne: "in-progress" } })
      .sort({ submittedAt: -1, _id: -1 })
      .select("studentId examId score totalMarks percentage submittedAt answers.needsReview")
      .lean<AttemptDoc[]>(),
    Submission.find({ student: studentId })
      .sort({ turnedInAt: -1, updatedAt: -1 })
      .select("classwork batch student status grade feedback turnedInAt returnedAt late aiReview.marks aiReview.maxMarks aiReview.summary")
      .lean<SubmissionDoc[]>(),
    LabDay.find(daysOf([studentId], prevFrom, today)).select("seconds runs lines langs").lean<LabDayDoc[]>(),
    ReadDay.find(daysOf([studentId], prevFrom, today)).select("seconds").lean<ReadDayDoc[]>(),
    Watch.find({ user: studentId, at: { $gte: sinceBoth } }).select("user length percent at").lean<WatchDoc[]>(),
    Solve.find({ user: studentId, solvedAt: { $ne: null } }).select("user problem solvedAt at").lean<SolveDoc[]>(),
    Design.find({ user: studentId, solvedAt: { $ne: null } }).select("user solvedAt at").lean<DesignDoc[]>(),
    CourseProgress.find({ user: studentId }).select("course user done doneAt at").lean<CourseProgressDoc[]>(),
    publishedCourses(),
    AcademicIntervention.find({ studentId }).sort({ createdAt: -1 }).limit(200).lean<AcademicInterventionDoc[]>(),
    Feedback.find({ student: studentId }).sort({ readyAt: -1 }).limit(12).select("exam content readyAt").lean<FeedbackDoc[]>(),
  ]);
  if (!user) return null;

  const batchIds = batches.map((b) => b._id);
  const [exams, classworks, teachers, subjects, registers, liveSessions] = await Promise.all([
    attempts.length
      ? Exam.find({ _id: { $in: attempts.map((a) => a.examId) } })
          .select("title subject startDate totalMarks teacherId batches status selfPractice")
          .lean<ExamDoc[]>()
      : Promise.resolve([] as ExamDoc[]),
    // What their classes were given, and what they handed in lately, which may be from a class they have left.
    batches.length || submissions.length
      ? Classwork.find({
          $or: [
            { batch: { $in: batchIds }, status: "published", type: "assignment" },
            { _id: { $in: submissions.slice(0, 40).map((s) => s.classwork) } },
          ],
        })
          .select("batch createdBy title points dueAt createdAt status type")
          .lean<ClassworkDoc[]>()
      : Promise.resolve([] as ClassworkDoc[]),
    batches.length ? User.find({ _id: { $in: batches.map((b) => b.teacherId) } }).select("name email photo role").lean<UserDoc[]>() : Promise.resolve([] as UserDoc[]),
    batches.length
      ? Subject.find({ _id: { $in: batches.flatMap((b) => (b.subjectId ? [b.subjectId] : [])) } }).select("name modules").lean<SubjectDoc[]>()
      : Promise.resolve([] as SubjectDoc[]),
    batches.length
      ? Register.find({ $or: batchIds.map((b) => ({ _id: { $gte: registerId(String(b), prevFrom), $lte: registerId(String(b), today) } })) })
          .select({ held: 1, kind: 1, by: 1, updatedAt: 1, marks: { $elemMatch: { student: me } } })
          .sort({ _id: 1 })
          .lean<RegisterDoc[]>()
      : Promise.resolve([] as RegisterDoc[]),
    batches.length
      ? LiveSession.find({ batch: { $in: batchIds }, startedAt: { $gte: sinceBoth } })
          .select("batch teacher title status startedAt endedAt lastActivityAt")
          .lean<LiveSessionDoc[]>()
      : Promise.resolve([] as LiveSessionDoc[]),
  ]);

  // The lists leave out drafts and what a student practised alone, so the numbers here do too.
  const counted = exams.filter((e) => !e.selfPractice && e.status !== "draft");
  const countedIds = new Set(counted.map((e) => String(e._id)));
  const given = new Set(batchIds.map(String));
  const snap: Snapshot = {
    ...span,
    // A profile of a student has no list of teachers to say it in.
    startedIds: new Set<string>(),
    teachersRaw: teachers,
    batchesRaw: batches.map((b) => ({ ...b, students: [me] })) as RawBatch[],
    subjectsRaw: subjects,
    studentsRaw: [user],
    // A register without this student comes back with no marks at all.
    registersRaw: registers.map((r) => ({ ...r, marks: r.marks ?? [] })),
    liveSessionsRaw: liveSessions,
    examsRaw: counted,
    classworkRaw: classworks.filter((w) => given.has(String(w.batch)) && w.status === "published" && w.type === "assignment"),
    attemptsRaw: attempts.filter((a) => a.submittedAt && +new Date(a.submittedAt) >= +sinceBoth && countedIds.has(String(a.examId))).reverse(),
    submissionsRaw: submissions,
    labDaysRaw: labDays,
    readDaysRaw: readDays,
    watchesRaw: watches,
    solvesRaw: solves,
    designsRaw: designs,
    courseProgRaw: courseProgs,
    coursesRaw: courses,
    interventionsRaw: interventions,
    presenceTodayRaw: [],
    onlineTodayRaw: [],
    membersSeenTodayRaw: [],
    onlineCutoffMs: 0,
  };
  return { snap, user, batches, attempts: attempts.slice(0, 40), submissions: submissions.slice(0, 40), exams, classworks, teachers, subjects, courses, courseProgs, interventions: interventions.slice(0, 30), feedbacks };
}

export interface ManagementStudentRow {
  id: string;
  name: string;
  email: string;
  rollNumber: string;
  photo?: string;
  batchIds: string[];
  batchNames: string[];
  primaryBatchId: string;
  subjectNames: string[];
  teacherIds: string[];
  teacherNames: string[];
  attendancePercent: number | null;
  attendanceHeld: number;
  attendanceAttended: number;
  missedInARow: number;
  examAverage: number | null;
  examCount: number;
  examDelta: number | null;
  assignmentCompleted: number;
  assignmentTotal: number;
  assignmentPercent: number | null;
  assignmentAvgScore: number | null;
  classroomMinutes: number;
  codingMinutes: number;
  lectureMinutes: number;
  readingMinutes: number;
  totalLearningMinutes: number;
  problemsSolved: number;
  weekSolved: number;
  designsSolved: number;
  coursePercent: number | null;
  status: AcademicStatus;
  signals: AttentionSignal[];
  openInterventions: number;
}

export interface ManagementTeacherRow {
  id: string;
  name: string;
  email: string;
  photo?: string;
  role: string;
  batchCount: number;
  batchNames: string[];
  studentCount: number;
  scheduledClasses: number;
  scheduledMinutes: number;
  conductedClasses: number;
  conductedMinutes: number;
  attendanceRecorded: number;
  attendanceCompletionPercent: number | null;
  examsCreated: number;
  assignmentsCreated: number;
  avgAttendancePercent: number | null;
  avgExamScore: number | null;
  assignmentCompletionPercent: number | null;
  studentsNeedingAttention: number;
  examDelta: number | null;
  hasSchedule: boolean;
  /** False while there is only an account: nothing posted, held, made or marked, ever. Zeros would then read like bad work. */
  started: boolean;
}

export interface ManagementClassroomRow {
  id: string;
  name: string;
  section: string;
  subjectId: string;
  subjectName: string;
  teacherId: string;
  teacherName: string;
  studentCount: number;
  todayScheduled: number;
  scheduledClasses: number;
  scheduledMinutes: number;
  conductedClasses: number;
  conductedMinutes: number;
  avgAttendancePercent: number | null;
  avgExamScore: number | null;
  assignmentTotal: number;
  assignmentCompletionPercent: number | null;
  lecturesCount: number;
  overallProgressPercent: number | null;
  studentsNeedingAttention: number;
  hasSchedule: boolean;
  /** Who came on the last day that was marked. */
  lastRoll: ({ day: string } & Split) | null;
}

/** Computes consistent, non-double-counted metrics across students, teachers, and classrooms from one snapshot. */
function computeCoreMetrics(snap: Snapshot) {
  const {
    today,
    curDays,
    prevDays,
    curFrom,
    weekAgo,
    teachersRaw,
    batchesRaw,
    subjectsRaw,
    studentsRaw,
    registersRaw,
    liveSessionsRaw,
    examsRaw,
    classworkRaw,
    attemptsRaw,
    submissionsRaw,
    labDaysRaw,
    readDaysRaw,
    watchesRaw,
    solvesRaw,
    designsRaw,
    courseProgRaw,
    coursesRaw,
    interventionsRaw,
  } = snap;

  const subjectById = new Map(subjectsRaw.map((s) => [String(s._id), s]));
  const teacherById = new Map(teachersRaw.map((t) => [String(t._id), t]));
  const studentById = new Map(studentsRaw.map((s) => [String(s._id), s]));
  const examById = new Map(examsRaw.map((e) => [String(e._id), e]));
  const classworkById = new Map(classworkRaw.map((w) => [String(w._id), w]));
  const courseLessonCount = new Map(coursesRaw.map((c) => [String(c._id), c.lessonCount]));

  // Partition registers into current vs previous window.
  const curRegisters = registersRaw.filter((r) => dayOf(r) >= curFrom);
  const prevRegisters = registersRaw.filter((r) => dayOf(r) < curFrom);
  const curHeldByBatch = Map.groupBy(
    curRegisters.filter((r) => r.held),
    classIdOf,
  );
  const curRecordedByBatch = Map.groupBy(curRegisters, classIdOf);

  // Partition live sessions into current vs previous window & group minutes per (batch, day).
  const curLiveMinutesByBatch = new Map<string, Map<string, number>>();
  for (const ls of liveSessionsRaw) {
    const dk = dayKey(ls.startedAt);
    if (dk < curFrom) continue;
    const bid = String(ls.batch);
    const mins = liveSessionMinutes(ls.startedAt, ls.endedAt, ls.lastActivityAt);
    if (mins <= 0) continue;
    let m = curLiveMinutesByBatch.get(bid);
    if (!m) {
      m = new Map();
      curLiveMinutesByBatch.set(bid, m);
    }
    m.set(dk, Math.min(240, (m.get(dk) ?? 0) + mins));
  }

  // Per-batch scheduled & conducted session metrics.
  const batchScheduleInfo = new Map<
    string,
    {
      scheduledClasses: number;
      scheduledMinutes: number;
      conductedClasses: number;
      conductedMinutes: number;
      todayScheduled: number;
      dayMinutes: Map<string, number>;
      hasSchedule: boolean;
    }
  >();

  const todayWeekday = weekdayOfDayKey(today);
  for (const b of batchesRaw) {
    const bid = String(b._id);
    const createdDay = b.createdAt ? dayKey(b.createdAt) : null;
    const sched = countScheduledInRange(b.slots, curDays, createdDay);
    const heldRows = curHeldByBatch.get(bid) ?? [];
    const heldDays = heldRows.map(dayOf);
    const liveByDay = curLiveMinutesByBatch.get(bid) ?? new Map<string, number>();
    const cond = computeConductedMinutes({ heldDays, liveMinutesByDay: liveByDay, slots: b.slots });

    // Map each conducted day -> minutes so student classroom hours are exact and non-double-counted.
    const weekdayMins = new Map<number, number>();
    for (const s of b.slots ?? []) {
      const m = slotDurationMinutes(s);
      if (m > 0) weekdayMins.set(s.day, (weekdayMins.get(s.day) ?? 0) + m);
    }
    const dayMinutes = new Map<string, number>();
    for (const dk of heldDays) {
      const lm = liveByDay.get(dk) ?? 0;
      const sm = weekdayMins.get(weekdayOfDayKey(dk)) ?? 0;
      dayMinutes.set(dk, lm > 0 ? lm : sm);
    }

    const todayScheduled = (b.slots ?? []).filter((s) => s.day === todayWeekday).length;
    batchScheduleInfo.set(bid, {
      scheduledClasses: sched.classes,
      scheduledMinutes: sched.minutes,
      conductedClasses: cond.conductedClasses,
      conductedMinutes: cond.minutes,
      todayScheduled,
      dayMinutes,
      hasSchedule: Boolean(b.slots?.length),
    });
  }

  // Graded exam attempts (excluding needsReview) partitioned into current vs previous window.
  const isGraded = (a: AttemptDoc) => !(a.answers ?? []).some((ans) => ans.needsReview);
  const curAttempts = attemptsRaw.filter((a) => isGraded(a) && a.submittedAt && dayKey(a.submittedAt) >= curFrom);
  const prevAttempts = attemptsRaw.filter((a) => isGraded(a) && a.submittedAt && dayKey(a.submittedAt) < curFrom);

  const curAttemptsByStudent = Map.groupBy(curAttempts, (a) => String(a.studentId));
  const prevAttemptsByStudent = Map.groupBy(prevAttempts, (a) => String(a.studentId));
  const allGradedByStudent = Map.groupBy(
    attemptsRaw.filter(isGraded),
    (a) => String(a.studentId),
  );

  // Assignments & submissions
  const curAssignmentsByBatch = Map.groupBy(
    classworkRaw.filter((w) => dayKey(w.createdAt) >= curFrom),
    (w) => String(w.batch),
  );
  const allAssignmentsByBatch = Map.groupBy(classworkRaw, (w) => String(w.batch));
  const submissionsByStudent = Map.groupBy(submissionsRaw, (s) => String(s.student));

  // Lab coding seconds & reading seconds (current window + last 7 days + previous window)
  const curLabByStudent = new Map<string, number>();
  const weekLabByStudent = new Map<string, number>();
  const prevLabByStudent = new Map<string, number>();
  const curLabByDay = new Map<string, number>();
  const prevLabByDay = new Map<string, number>();

  for (const l of labDaysRaw) {
    const uid = l._id.slice(0, -11);
    const dk = l._id.slice(-10);
    if (dk >= curFrom) {
      curLabByStudent.set(uid, (curLabByStudent.get(uid) ?? 0) + l.seconds);
      curLabByDay.set(dk, (curLabByDay.get(dk) ?? 0) + l.seconds);
      if (dk >= weekAgo) weekLabByStudent.set(uid, (weekLabByStudent.get(uid) ?? 0) + l.seconds);
    } else {
      prevLabByStudent.set(uid, (prevLabByStudent.get(uid) ?? 0) + l.seconds);
      prevLabByDay.set(dk, (prevLabByDay.get(dk) ?? 0) + l.seconds);
    }
  }

  const curReadByStudent = new Map<string, number>();
  const prevReadByStudent = new Map<string, number>();
  const curReadByDay = new Map<string, number>();
  const prevReadByDay = new Map<string, number>();
  for (const r of readDaysRaw) {
    const uid = r._id.slice(0, -11);
    const dk = r._id.slice(-10);
    if (dk >= curFrom) {
      curReadByStudent.set(uid, (curReadByStudent.get(uid) ?? 0) + r.seconds);
      curReadByDay.set(dk, (curReadByDay.get(dk) ?? 0) + r.seconds);
    } else {
      prevReadByStudent.set(uid, (prevReadByStudent.get(uid) ?? 0) + r.seconds);
      prevReadByDay.set(dk, (prevReadByDay.get(dk) ?? 0) + r.seconds);
    }
  }

  // Verified lecture engagement (Watch) in current vs previous window
  const curWatchByStudent = new Map<string, number>();
  const prevWatchByStudent = new Map<string, number>();
  const curWatchByDay = new Map<string, number>();
  for (const w of watchesRaw) {
    const uid = String(w.user);
    const watchedSecs = Math.round(((w.length ?? 0) * Math.min(100, Math.max(0, w.percent ?? 0))) / 100);
    if (watchedSecs <= 0) continue;
    const dk = dayKey(w.at);
    if (dk >= curFrom) {
      curWatchByStudent.set(uid, (curWatchByStudent.get(uid) ?? 0) + watchedSecs);
      curWatchByDay.set(dk, (curWatchByDay.get(dk) ?? 0) + watchedSecs);
    } else {
      prevWatchByStudent.set(uid, (prevWatchByStudent.get(uid) ?? 0) + watchedSecs);
    }
  }

  // Practice solves & designs
  const solvesByStudent = Map.groupBy(solvesRaw, (s) => String(s.user));
  const designsByStudent = Map.groupBy(designsRaw, (d) => String(d.user));

  // Course completion % per student
  const courseProgByStudent = Map.groupBy(courseProgRaw, (cp) => String(cp.user));
  const openInterventionsByStudent = new Map<string, number>();
  for (const iv of interventionsRaw) {
    if (iv.status !== "resolved") {
      const sid = String(iv.studentId);
      openInterventionsByStudent.set(sid, (openInterventionsByStudent.get(sid) ?? 0) + 1);
    }
  }

  // Map student -> enrolled batches
  const batchesByStudent = new Map<string, RawBatch[]>();
  for (const b of batchesRaw) {
    for (const s of b.students) {
      const sid = String(s);
      const list = batchesByStudent.get(sid);
      if (list) list.push(b);
      else batchesByStudent.set(sid, [b]);
    }
  }

  // Build Student Rows
  const studentRows: ManagementStudentRow[] = [];
  for (const [sid, enrolled] of batchesByStudent) {
    const u = studentById.get(sid);
    if (!u) continue;

    // Attendance & classroom attended minutes across enrolled batches in current window
    const allMarks: Mark[] = [];
    let worstMissed = 0;
    let classroomMinutes = 0;
    for (const b of enrolled) {
      const bid = String(b._id);
      const heldRows = curHeldByBatch.get(bid) ?? [];
      const dayMins = batchScheduleInfo.get(bid)?.dayMinutes;
      const batchMarks: Mark[] = [];
      for (const r of heldRows) {
        const markEntry = r.marks.find((m) => String(m.student) === sid);
        if (!markEntry) continue;
        batchMarks.push(markEntry.mark);
        allMarks.push(markEntry.mark);
        if (isAttended(markEntry.mark)) {
          classroomMinutes += dayMins?.get(dayOf(r)) ?? 0;
        }
      }
      const bt = tally(batchMarks);
      if (bt.missedInARow > worstMissed) worstMissed = bt.missedInARow;
    }
    const att = tally(allMarks);

    // Exam scores & trend
    const curEx = curAttemptsByStudent.get(sid) ?? [];
    const prevEx = prevAttemptsByStudent.get(sid) ?? [];
    const allEx = allGradedByStudent.get(sid) ?? [];
    const examAvg = avgOrNull(curEx.map((a) => a.percentage));
    let examDelta: number | null = null;
    if (curEx.length > 0 && prevEx.length > 0) {
      examDelta = (avgOrNull(curEx.map((a) => a.percentage)) ?? 0) - (avgOrNull(prevEx.map((a) => a.percentage)) ?? 0);
    } else if (allEx.length >= 4) {
      const mid = Math.floor(allEx.length / 2);
      const earlyAvg = avgOrNull(allEx.slice(0, mid).map((a) => a.percentage));
      const lateAvg = avgOrNull(allEx.slice(mid).map((a) => a.percentage));
      if (earlyAvg !== null && lateAvg !== null) examDelta = lateAvg - earlyAvg;
    }

    // Assignments (all active assignments in enrolled batches)
    const batchAssigs = enrolled.flatMap((b) => allAssignmentsByBatch.get(String(b._id)) ?? []);
    const assigIds = new Set(batchAssigs.map((w) => String(w._id)));
    const stuSubs = (submissionsByStudent.get(sid) ?? []).filter((s) => assigIds.has(String(s.classwork)));
    const completedSubs = stuSubs.filter((s) => s.status === "turned_in" || s.status === "returned");
    const assignmentScores: number[] = [];
    for (const s of completedSubs) {
      const cw = classworkById.get(String(s.classwork));
      if (s.grade !== null && s.grade !== undefined && cw?.points && cw.points > 0) {
        assignmentScores.push(Math.min(100, Math.round((s.grade / cw.points) * 100)));
      } else if (s.aiReview?.maxMarks && s.aiReview.maxMarks > 0) {
        assignmentScores.push(Math.min(100, Math.round((s.aiReview.marks / s.aiReview.maxMarks) * 100)));
      }
    }

    const codingMinutes = Math.round((curLabByStudent.get(sid) ?? 0) / 60);
    const lectureMinutes = Math.round((curWatchByStudent.get(sid) ?? 0) / 60);
    const readingMinutes = Math.round((curReadByStudent.get(sid) ?? 0) / 60);
    const totalLearningMinutes = classroomMinutes + codingMinutes + lectureMinutes + readingMinutes;

    const stuSolves = solvesByStudent.get(sid) ?? [];
    const weekSolved = stuSolves.filter((s) => s.solvedAt && dayKey(s.solvedAt) >= weekAgo).length;
    const designsSolved = (designsByStudent.get(sid) ?? []).length;

    const cps = courseProgByStudent.get(sid) ?? [];
    const coursePcts = cps
      .map((cp) => {
        const totalLessons = courseLessonCount.get(String(cp.course)) ?? 0;
        return totalLessons > 0 ? Math.min(100, Math.round(((cp.done?.length ?? 0) / totalLessons) * 100)) : null;
      })
      .filter((x): x is number => x !== null);

    const evaluation = evaluateStudentAttention({
      attendancePercent: att.percent,
      attendanceHeld: att.held,
      missedInARow: worstMissed,
      examAverage: examAvg,
      examCount: curEx.length,
      examDelta,
      assignmentsAssigned: batchAssigs.length,
      assignmentsCompleted: completedSubs.length,
      weekCodingSeconds: weekLabByStudent.get(sid) ?? 0,
      weekSolved,
      monthCodingSeconds: curLabByStudent.get(sid) ?? 0,
    });

    const teacherIds = [...new Set(enrolled.map((b) => String(b.teacherId)))];
    const teacherNames = teacherIds.map((id) => teacherById.get(id)?.name ?? "Unassigned");
    const subjectNames = [
      ...new Set(enrolled.map((b) => (b.subjectId ? subjectById.get(String(b.subjectId))?.name : "") || "").filter(Boolean)),
    ];

    studentRows.push({
      id: sid,
      name: u.name,
      email: u.email,
      rollNumber: u.rollNumber ?? "",
      photo: u.photo,
      batchIds: enrolled.map((b) => String(b._id)),
      batchNames: enrolled.map((b) => b.name),
      primaryBatchId: String(enrolled[0]!._id),
      subjectNames,
      teacherIds,
      teacherNames,
      attendancePercent: att.percent,
      attendanceHeld: att.held,
      attendanceAttended: att.attended,
      missedInARow: worstMissed,
      examAverage: examAvg,
      examCount: curEx.length,
      examDelta,
      assignmentCompleted: completedSubs.length,
      assignmentTotal: batchAssigs.length,
      assignmentPercent: batchAssigs.length ? Math.round((completedSubs.length / batchAssigs.length) * 100) : null,
      assignmentAvgScore: avgOrNull(assignmentScores),
      classroomMinutes,
      codingMinutes,
      lectureMinutes,
      readingMinutes,
      totalLearningMinutes,
      problemsSolved: stuSolves.length,
      weekSolved,
      designsSolved,
      coursePercent: avgOrNull(coursePcts),
      status: evaluation.status,
      signals: evaluation.signals,
      openInterventions: openInterventionsByStudent.get(sid) ?? 0,
    });
  }

  studentRows.sort(
    (a, b) =>
      (a.status === "needs_attention" ? 0 : a.status === "watch" ? 1 : a.status === "on_track" ? 2 : 3) -
        (b.status === "needs_attention" ? 0 : b.status === "watch" ? 1 : b.status === "on_track" ? 2 : 3) ||
      b.signals.length - a.signals.length ||
      a.name.localeCompare(b.name),
  );
  const studentRowById = new Map(studentRows.map((s) => [s.id, s]));

  // Build Classroom Rows
  const classroomRows: ManagementClassroomRow[] = batchesRaw
    .map((b) => {
      const bid = String(b._id);
      const tid = String(b.teacherId);
      const sched = batchScheduleInfo.get(bid)!;
      const memberIds = [...new Set(b.students.map(String))];
      const memberSet = new Set(memberIds);
      const heldRows = curHeldByBatch.get(bid) ?? [];

      let attHere = 0;
      let attOf = 0;
      for (const r of heldRows) {
        for (const m of r.marks) {
          if (m.mark === "off" || !memberSet.has(String(m.student))) continue;
          attOf++;
          if (isAttended(m.mark)) attHere++;
        }
      }

      const batchExamIds = new Set(
        examsRaw.filter((e) => (e.batches ?? []).some((x) => String(x) === bid)).map((e) => String(e._id)),
      );
      const batchAttempts = curAttempts.filter(
        (a) => memberSet.has(String(a.studentId)) && (batchExamIds.has(String(a.examId)) || batchExamIds.size === 0),
      );
      const strictBatchAttempts = curAttempts.filter(
        (a) => memberSet.has(String(a.studentId)) && batchExamIds.has(String(a.examId)),
      );
      const avgExamScore = avgOrNull(
        (strictBatchAttempts.length ? strictBatchAttempts : batchAttempts).map((a) => a.percentage),
      );

      const batchAssigs = allAssignmentsByBatch.get(bid) ?? [];
      const assigIds = new Set(batchAssigs.map((w) => String(w._id)));
      const possibleSubs = batchAssigs.length * memberIds.length;
      const doneSubs = submissionsRaw.filter(
        (s) =>
          assigIds.has(String(s.classwork)) &&
          memberSet.has(String(s.student)) &&
          (s.status === "turned_in" || s.status === "returned"),
      ).length;
      const assignmentCompletionPercent = possibleSubs > 0 ? Math.round((doneSubs / possibleSubs) * 100) : null;

      const members = memberIds.map((id) => studentRowById.get(id)).filter((x): x is ManagementStudentRow => Boolean(x));
      const needsCount = members.filter((m) => m.status === "needs_attention").length;
      const coursePcts = members.map((m) => m.coursePercent).filter((x): x is number => x !== null);
      const progressInputs = [
        attOf > 0 ? Math.round((attHere / attOf) * 100) : null,
        assignmentCompletionPercent,
        avgOrNull(coursePcts),
      ].filter((x): x is number => x !== null);

      const subj = b.subjectId ? subjectById.get(String(b.subjectId)) : null;

      return {
        id: bid,
        name: b.name,
        section: b.section ?? "",
        subjectId: b.subjectId ? String(b.subjectId) : "",
        subjectName: subj?.name ?? "General",
        teacherId: tid,
        teacherName: teacherById.get(tid)?.name ?? "Unassigned",
        studentCount: memberIds.length,
        todayScheduled: sched.todayScheduled,
        scheduledClasses: sched.scheduledClasses,
        scheduledMinutes: sched.scheduledMinutes,
        conductedClasses: sched.conductedClasses,
        conductedMinutes: sched.conductedMinutes,
        avgAttendancePercent: attOf > 0 ? Math.round((attHere / attOf) * 100) : null,
        avgExamScore,
        assignmentTotal: batchAssigs.length,
        assignmentCompletionPercent,
        lecturesCount: b.lecturesCount,
        overallProgressPercent: avgOrNull(progressInputs),
        studentsNeedingAttention: needsCount,
        hasSchedule: sched.hasSchedule,
        lastRoll: lastRollOf(heldRows),
      };
    })
    .sort((a, b) => b.studentsNeedingAttention - a.studentsNeedingAttention || a.name.localeCompare(b.name));

  // Build Teacher Rows (holistic — includes teaching load, attendance completion, assignments, student context)
  const teacherRows: ManagementTeacherRow[] = teachersRaw
    .map((t) => {
      const tid = String(t._id);
      const ownBatches = classroomRows.filter((c) => c.teacherId === tid);
      const ownBatchRaw = batchesRaw.filter((b) => String(b.teacherId) === tid);
      const ownBatchIds = new Set(ownBatches.map((c) => c.id));
      const ownStudentIds = new Set(ownBatchRaw.flatMap((b) => b.students.map(String)));

      const scheduledClasses = ownBatches.reduce((n, c) => n + c.scheduledClasses, 0);
      const scheduledMinutes = ownBatches.reduce((n, c) => n + c.scheduledMinutes, 0);
      const conductedClasses = ownBatches.reduce((n, c) => n + c.conductedClasses, 0);
      const conductedMinutes = ownBatches.reduce((n, c) => n + c.conductedMinutes, 0);

      let attendanceRecorded = 0;
      for (const bid of ownBatchIds) attendanceRecorded += (curRecordedByBatch.get(bid) ?? []).length;
      const attendanceCompletionPercent =
        scheduledClasses > 0 ? Math.min(100, Math.round((attendanceRecorded / scheduledClasses) * 100)) : null;

      const examsCreated = examsRaw.filter((e) => String(e.teacherId) === tid && dayKey(e.startDate) >= curFrom).length;
      const assignmentsCreated = [...ownBatchIds].reduce(
        (n, bid) => n + (curAssignmentsByBatch.get(bid)?.length ?? 0),
        0,
      );

      // Attendance across teacher's batches
      let attHere = 0;
      let attOf = 0;
      for (const bid of ownBatchIds) {
        for (const r of curHeldByBatch.get(bid) ?? []) {
          for (const m of r.marks) {
            if (m.mark === "off") continue;
            attOf++;
            if (isAttended(m.mark)) attHere++;
          }
        }
      }

      const ownExamIds = new Set(examsRaw.filter((e) => String(e.teacherId) === tid).map((e) => String(e._id)));
      const tCurAttempts = curAttempts.filter((a) => ownExamIds.has(String(a.examId)));
      const tPrevAttempts = prevAttempts.filter((a) => ownExamIds.has(String(a.examId)));
      const avgExamScore = avgOrNull(tCurAttempts.map((a) => a.percentage));
      const prevExamScore = avgOrNull(tPrevAttempts.map((a) => a.percentage));
      const examDelta = avgExamScore !== null && prevExamScore !== null ? avgExamScore - prevExamScore : null;

      const assigPcts = ownBatches
        .map((c) => c.assignmentCompletionPercent)
        .filter((x): x is number => x !== null);
      const studentsNeedingAttention = [...ownStudentIds].filter(
        (sid) => studentRowById.get(sid)?.status === "needs_attention",
      ).length;

      return {
        id: tid,
        name: t.name,
        email: t.email,
        photo: t.photo,
        role: t.role ?? "teacher",
        batchCount: ownBatches.length,
        batchNames: ownBatches.map((c) => c.name),
        studentCount: ownStudentIds.size,
        scheduledClasses,
        scheduledMinutes,
        conductedClasses,
        conductedMinutes,
        attendanceRecorded,
        attendanceCompletionPercent,
        examsCreated,
        assignmentsCreated,
        avgAttendancePercent: attOf > 0 ? Math.round((attHere / attOf) * 100) : null,
        avgExamScore,
        assignmentCompletionPercent: avgOrNull(assigPcts),
        studentsNeedingAttention,
        examDelta,
        hasSchedule: ownBatches.some((c) => c.hasSchedule),
        started:
          snap.startedIds.has(tid) || conductedClasses > 0 || attendanceRecorded > 0 || examsCreated > 0 || assignmentsCreated > 0,
      };
    })
    .filter((t) => t.role === "teacher" || t.batchCount > 0 || t.examsCreated > 0)
    .sort((a, b) => b.batchCount - a.batchCount || a.name.localeCompare(b.name));

  // Period-over-period institute summary
  const tallyRegs = (list: RegisterDoc[]) => {
    let here = 0;
    let of = 0;
    for (const r of list) {
      if (!r.held) continue;
      for (const m of r.marks) {
        if (m.mark === "off") continue;
        of++;
        if (isAttended(m.mark)) here++;
      }
    }
    return { here, of, percent: of > 0 ? Math.round((here / of) * 100) : null };
  };
  const curAtt = tallyRegs(curRegisters);
  const prevAtt = tallyRegs(prevRegisters);
  const curExamAvg = avgOrNull(curAttempts.map((a) => a.percentage));
  const prevExamAvg = avgOrNull(prevAttempts.map((a) => a.percentage));

  const totalClassroomMinutes = studentRows.reduce((n, s) => n + s.classroomMinutes, 0);
  const totalCodingMinutes = studentRows.reduce((n, s) => n + s.codingMinutes, 0);
  const totalLectureMinutes = studentRows.reduce((n, s) => n + s.lectureMinutes, 0);
  const totalReadingMinutes = studentRows.reduce((n, s) => n + s.readingMinutes, 0);
  const totalVerifiedMinutes = totalClassroomMinutes + totalCodingMinutes + totalLectureMinutes + totalReadingMinutes;

  const prevCodingMinutes = Math.round([...prevLabByStudent.values()].reduce((a, b) => a + b, 0) / 60);
  const prevReadingMinutes = Math.round([...prevReadByStudent.values()].reduce((a, b) => a + b, 0) / 60);
  const prevWatchMinutes = Math.round([...prevWatchByStudent.values()].reduce((a, b) => a + b, 0) / 60);
  const curSelfStudyMinutes = totalCodingMinutes + totalLectureMinutes + totalReadingMinutes;
  const prevSelfStudyMinutes = prevCodingMinutes + prevWatchMinutes + prevReadingMinutes;

  // Trends bucketed cleanly (7 points for 7d, 10x3d buckets for 30d, 12x7d buckets for 90d)
  const step = snap.days === 7 ? 1 : snap.days === 30 ? 3 : 7;
  const regByDay = Map.groupBy(
    curRegisters.filter((r) => r.held),
    dayOf,
  );
  const attemptByDay = Map.groupBy(curAttempts, (a) => dayKey(a.submittedAt!));

  const trends: {
    label: string;
    from: string;
    to: string;
    attendancePercent: number | null;
    examAverage: number | null;
    learningHours: number;
  }[] = [];

  for (let i = 0; i < curDays.length; i += step) {
    const slice = curDays.slice(i, i + step);
    const sliceRegs = slice.flatMap((d) => regByDay.get(d) ?? []);
    const sliceAtt = tallyRegs(sliceRegs);
    const sliceAttempts = slice.flatMap((d) => attemptByDay.get(d) ?? []);
    let learnSecs = 0;
    for (const d of slice) {
      learnSecs += (curLabByDay.get(d) ?? 0) + (curReadByDay.get(d) ?? 0) + (curWatchByDay.get(d) ?? 0);
    }
    trends.push({
      label: fmtDate(new Date(`${slice[0]}T00:00:00Z`)).replace(/ \d{4}$/, ""),
      from: slice[0]!,
      to: slice[slice.length - 1]!,
      attendancePercent: sliceAtt.percent,
      examAverage: avgOrNull(sliceAttempts.map((a) => a.percentage)),
      learningHours: Math.round((learnSecs / 3600) * 10) / 10,
    });
  }

  // Recent academic activity feed (real events only)
  const batchNameById = new Map(batchesRaw.map((b) => [String(b._id), b.name]));
  const events: { id: string; kind: "class" | "attendance" | "exam" | "feedback" | "intervention"; title: string; detail: string; at: string; href: string }[] = [];

  for (const ls of liveSessionsRaw.slice(0, 8)) {
    const bname = batchNameById.get(String(ls.batch)) ?? "Classroom";
    const tname = teacherById.get(String(ls.teacher))?.name ?? "Teacher";
    const mins = liveSessionMinutes(ls.startedAt, ls.endedAt, ls.lastActivityAt);
    events.push({
      id: `live:${String(ls._id)}`,
      kind: "class",
      title: ls.status === "live" ? `${bname} is live now` : `${bname} had a live class`,
      detail: `${tname}${mins > 0 ? `, ${fmtHours(mins)}` : ""}, ${ls.attendance?.length ?? 0} joined`,
      at: new Date(ls.endedAt ?? ls.startedAt).toISOString(),
      href: `/management/classrooms/${String(ls.batch)}`,
    });
  }

  const recentRegs = [...curRegisters]
    .filter((r) => r.held)
    .sort((a, b) => +(b.updatedAt ?? 0) - +(a.updatedAt ?? 0))
    .slice(0, 8);
  for (const r of recentRegs) {
    const bid = classIdOf(r);
    const bname = batchNameById.get(bid) ?? "Classroom";
    const active = r.marks.filter((m) => m.mark !== "off");
    const present = active.filter((m) => isAttended(m.mark)).length;
    events.push({
      id: `reg:${r._id}`,
      kind: "attendance",
      title: `Attendance marked in ${bname}`,
      detail: `${present} of ${active.length} came`,
      at: new Date(r.updatedAt ?? `${dayOf(r)}T12:00:00Z`).toISOString(),
      href: `/management/classrooms/${bid}`,
    });
  }

  for (const ex of examsRaw.slice(0, 6)) {
    const exAtts = curAttempts.filter((a) => String(a.examId) === String(ex._id));
    if (!exAtts.length) continue;
    const avg = avgOrNull(exAtts.map((a) => a.percentage));
    events.push({
      id: `exam:${String(ex._id)}`,
      kind: "exam",
      title: ex.title,
      detail: `${exAtts.length} ${exAtts.length === 1 ? "paper" : "papers"} marked${avg !== null ? `, ${avg}% average` : ""}`,
      at: new Date(ex.startDate).toISOString(),
      href: `/management/exams/${String(ex._id)}`,
    });
  }

  const recentFeedback = submissionsRaw
    .filter((s) => s.returnedAt && s.feedback?.trim())
    .sort((a, b) => +new Date(b.returnedAt!) - +new Date(a.returnedAt!))
    .slice(0, 6);
  for (const s of recentFeedback) {
    const stu = studentById.get(String(s.student));
    const cw = classworkById.get(String(s.classwork));
    if (!stu || !cw) continue;
    events.push({
      id: `fb:${String(s._id)}`,
      kind: "feedback",
      title: `${stu.name} got homework back`,
      detail: `${cw.title}${s.grade !== null && s.grade !== undefined && cw.points ? `, ${s.grade} of ${cw.points}` : ""}`,
      at: new Date(s.returnedAt!).toISOString(),
      href: `/management/students/${String(s.student)}`,
    });
  }

  for (const iv of interventionsRaw.slice(0, 5)) {
    const stu = studentById.get(String(iv.studentId));
    if (!stu) continue;
    events.push({
      id: `iv:${String(iv._id)}`,
      kind: "intervention",
      title: `Note about ${stu.name}`,
      detail: `${{ open: "To do", in_progress: "Going on", resolved: "Done" }[iv.status]}, by ${iv.createdByName}`,
      at: new Date(iv.createdAt).toISOString(),
      href: `/management/students/${String(iv.studentId)}`,
    });
  }

  events.sort((a, b) => +new Date(b.at) - +new Date(a.at));

  // Real-time today's institute snapshot (reusing already-loaded registers, slots & live sessions — zero extra DB trips)
  const todayPlanned = classroomRows.reduce((n, c) => n + c.todayScheduled, 0);
  const todayHeldRegs = curRegisters.filter((r) => r.held && dayOf(r) === today);
  const todayDone = todayHeldRegs.length;
  const todayLiveCount = liveSessionsRaw.filter((ls) => ls.status === "live").length;
  let todayPresent = 0;
  let todayMarked = 0;
  const openedTodaySet = new Set<string>();
  const onlineNowSet = new Set<string>();
  const enrolledStudentSet = new Set(studentRows.map((s) => s.id));

  for (const r of todayHeldRegs) {
    for (const m of r.marks) {
      if (m.mark === "off") continue;
      todayMarked++;
      if (isAttended(m.mark)) {
        todayPresent++;
        openedTodaySet.add(String(m.student));
      }
    }
  }
  for (const p of snap.presenceTodayRaw) {
    const id = String(p._id);
    if (enrolledStudentSet.has(id)) {
      openedTodaySet.add(id);
      if (+new Date(p.at) >= snap.onlineCutoffMs) onlineNowSet.add(id);
    }
  }
  for (const o of snap.onlineTodayRaw) {
    const id = String(o._id);
    if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
  }
  for (const m of snap.membersSeenTodayRaw) {
    const id = String(m._id);
    if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
  }
  for (const l of labDaysRaw) {
    if (l._id.endsWith(`:${today}`) && l.seconds > 0) {
      const id = l._id.slice(0, -11);
      if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
    }
  }
  for (const r of readDaysRaw) {
    if (r._id.endsWith(`:${today}`) && r.seconds > 0) {
      const id = r._id.slice(0, -11);
      if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
    }
  }
  for (const w of watchesRaw) {
    if (dayKey(w.at) === today) {
      const id = String(w.user);
      if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
    }
  }
  for (const a of curAttempts) {
    if (a.submittedAt && dayKey(a.submittedAt) === today) {
      const id = String(a.studentId);
      if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
    }
  }
  for (const ls of liveSessionsRaw) {
    if (dayKey(ls.startedAt) === today) {
      for (const att of ls.attendance ?? []) {
        const id = String(att.student);
        if (enrolledStudentSet.has(id)) openedTodaySet.add(id);
      }
    }
  }

  // Exams count across Today, Last 7 days, and This Month
  const monthPrefix = today.slice(0, 7);
  let examsToday = 0;
  let examsWeek = 0;
  let examsMonth = 0;
  for (const ex of examsRaw) {
    const dk = dayKey(ex.startDate);
    if (dk === today) examsToday++;
    if (dk >= weekAgo) examsWeek++;
    if (dk.slice(0, 7) === monthPrefix) examsMonth++;
  }

  // Average score by teacher summarizing ALL their classrooms (authored exams + batch-assigned exams)
  const teacherScores = teacherRows
    .map((t) => {
      const ownBatches = classroomRows.filter((c) => c.teacherId === t.id);
      const ownBatchIds = new Set(ownBatches.map((c) => c.id));
      const ownStudentIds = new Set(
        batchesRaw.filter((b) => String(b.teacherId) === t.id).flatMap((b) => b.students.map(String)),
      );
      const relevantExamIds = new Set(
        examsRaw
          .filter(
            (e) =>
              String(e.teacherId) === t.id ||
              (e.batches ?? []).some((bid) => ownBatchIds.has(String(bid))),
          )
          .map((e) => String(e._id)),
      );
      const scored = curAttempts.filter(
        (a) => relevantExamIds.has(String(a.examId)) || (relevantExamIds.size === 0 && ownStudentIds.has(String(a.studentId))),
      );
      const combinedAvg = avgOrNull(scored.map((a) => a.percentage));
      return {
        id: t.id,
        name: t.name,
        photo: t.photo,
        classrooms: t.batchCount,
        students: t.studentCount,
        gradedPapers: scored.length,
        avgScore: combinedAvg,
        avgAttendance: t.avgAttendancePercent,
        examDelta: t.examDelta,
      };
    })
    .filter((t) => t.classrooms > 0 || t.gradedPapers > 0)
    .sort((a, b) => (b.avgScore ?? -1) - (a.avgScore ?? -1) || b.gradedPapers - a.gradedPapers || a.name.localeCompare(b.name));

  // Subject insights: Most Loved Subjects & Lowest-Scoring Subjects (real data only)
  const subjectMap = new Map<
    string,
    {
      subject: string;
      classrooms: number;
      studentIds: Set<string>;
      attVals: number[];
      examScores: number[];
    }
  >();
  const touchSubj = (name: string) => {
    const clean = name.trim() || "General";
    const key = clean.toLowerCase();
    let entry = subjectMap.get(key);
    if (!entry) {
      entry = { subject: clean, classrooms: 0, studentIds: new Set(), attVals: [], examScores: [] };
      subjectMap.set(key, entry);
    }
    return entry;
  };
  for (const b of batchesRaw) {
    const subjName = (b.subjectId ? subjectById.get(String(b.subjectId))?.name : "") || "General";
    const entry = touchSubj(subjName);
    entry.classrooms++;
    for (const s of b.students) entry.studentIds.add(String(s));
    const cRow = classroomRows.find((c) => c.id === String(b._id));
    if (cRow?.avgAttendancePercent !== null && cRow?.avgAttendancePercent !== undefined) {
      entry.attVals.push(cRow.avgAttendancePercent);
    }
  }
  for (const a of curAttempts) {
    const ex = examById.get(String(a.examId));
    if (!ex) continue;
    const entry = touchSubj(ex.subject || "General");
    entry.examScores.push(Math.round(a.percentage));
    entry.studentIds.add(String(a.studentId));
  }

  const allSubjectInsights = [...subjectMap.values()].map((s) => {
    const avgScore = avgOrNull(s.examScores);
    const avgAttendance = avgOrNull(s.attVals);
    // Engagement ranking for "Most Loved": real learners + exam participation + attendance + score
    const engagementScore =
      s.studentIds.size * 3 +
      s.examScores.length * 1.2 +
      (avgAttendance ?? 0) * 0.25 +
      (avgScore ?? 0) * 0.25;
    return {
      subject: s.subject,
      classrooms: s.classrooms,
      students: s.studentIds.size,
      attempts: s.examScores.length,
      avgScore,
      avgAttendance,
      engagementScore: Math.round(engagementScore),
    };
  });

  const mostLovedSubjects = [...allSubjectInsights]
    .filter((s) => s.students > 0 || s.attempts > 0)
    .sort((a, b) => b.engagementScore - a.engagementScore || b.students - a.students)
    .slice(0, 6);

  const scoredSubjects = allSubjectInsights
    .filter((s): s is typeof s & { avgScore: number } => s.avgScore !== null && s.attempts > 0)
    .sort((a, b) => a.avgScore - b.avgScore || b.attempts - a.attempts);

  return {
    today,
    days: snap.days,
    curFrom,
    prevDays,
    curDays,
    todayStats: {
      planned: todayPlanned,
      done: todayDone,
      live: todayLiveCount,
      present: todayPresent,
      marked: todayMarked,
      split: splitOf(todayHeldRegs.flatMap((r) => r.marks)),
      studentsOpenedToday: openedTodaySet.size,
      studentsOnlineNow: onlineNowSet.size,
    },
    examsPeriod: {
      today: examsToday,
      week: examsWeek,
      month: examsMonth,
    },
    teacherScores,
    subjectInsights: {
      mostLoved: mostLovedSubjects,
      lowestScoring: scoredSubjects,
    },
    kpis: {
      activeStudents: studentRows.length,
      activeTeachers: teacherRows.length,
      activeClassrooms: classroomRows.length,
      attendancePercent: curAtt.percent,
      attendanceDelta: curAtt.percent !== null && prevAtt.percent !== null ? curAtt.percent - prevAtt.percent : null,
      examAverage: curExamAvg,
      examDelta: curExamAvg !== null && prevExamAvg !== null ? curExamAvg - prevExamAvg : null,
      totalVerifiedMinutes,
      classroomMinutes: totalClassroomMinutes,
      codingMinutes: totalCodingMinutes,
      lectureMinutes: totalLectureMinutes,
      readingMinutes: totalReadingMinutes,
      selfStudyDeltaMinutes: curSelfStudyMinutes - prevSelfStudyMinutes,
      studentsRequiringAttention: studentRows.filter((s) => s.status === "needs_attention").length,
      studentsWatch: studentRows.filter((s) => s.status === "watch").length,
    },
    trends,
    studentRows,
    teacherRows,
    classroomRows,
    events: events.slice(0, 12),
    subjects: subjectsRaw.map((s) => ({ id: String(s._id), name: s.name })).sort((a, b) => a.name.localeCompare(b.name)),
    examById,
    curAttempts,
    curRegisters,
  };
}

export async function getManagerDashboardData(user: ReadyUser, days: DateWindow = 30) {
  assertInstitute(user);
  const { core } = await institute(days);
  return {
    days: core.days,
    today: core.today,
    todayStats: core.todayStats,
    examsPeriod: core.examsPeriod,
    teacherScores: core.teacherScores,
    subjectInsights: core.subjectInsights,
    kpis: core.kpis,
    trends: core.trends,
    classrooms: core.classroomRows,
    teachers: core.teacherRows,
    attentionStudents: core.studentRows.filter((s) => s.status === "needs_attention" || s.status === "watch").slice(0, 12),
    recentActivity: core.events,
  };
}

export async function getManagementStudents(user: ReadyUser, days: DateWindow = 30) {
  assertInstitute(user);
  const { core } = await institute(days);
  return {
    days: core.days,
    students: core.studentRows,
    teachers: core.teacherRows.map((t) => ({ id: t.id, name: t.name })),
    classrooms: core.classroomRows.map((c) => ({ id: c.id, name: c.name, teacherId: c.teacherId })),
  };
}

export async function getManagementTeachers(user: ReadyUser, days: DateWindow = 30) {
  assertInstitute(user);
  const { core } = await institute(days);
  return {
    days: core.days,
    teachers: core.teacherRows,
    classrooms: core.classroomRows,
  };
}

export async function getManagementTeacherProfile(user: ReadyUser, teacherId: string, days: DateWindow = 30) {
  assertInstitute(user);
  if (!isValidObjectId(teacherId)) return null;
  const { snap, core } = await institute(days);
  const teacher = core.teacherRows.find((t) => t.id === teacherId);
  if (!teacher) return null;

  const batches = core.classroomRows.filter((c) => c.teacherId === teacherId);
  const students = core.studentRows.filter((s) => s.teacherIds.includes(teacherId));
  const recentSessions = snap.liveSessionsRaw
    .filter((ls) => String(ls.teacher) === teacherId)
    .slice(0, 12)
    .map((ls) => ({
      id: String(ls._id),
      batchId: String(ls.batch),
      batchName: batches.find((b) => b.id === String(ls.batch))?.name ?? "Classroom",
      title: ls.title || "Live class",
      startedAt: new Date(ls.startedAt).toISOString(),
      minutes: liveSessionMinutes(ls.startedAt, ls.endedAt, ls.lastActivityAt),
      joined: ls.attendance?.length ?? 0,
      status: ls.status,
    }));

  const recentExams = snap.examsRaw
    .filter((e) => String(e.teacherId) === teacherId)
    .slice(0, 12)
    .map((e) => {
      const atts = core.curAttempts.filter((a) => String(a.examId) === String(e._id));
      return {
        id: String(e._id),
        title: e.title,
        subject: e.subject,
        startDate: new Date(e.startDate).toISOString(),
        submissions: atts.length,
        average: avgOrNull(atts.map((a) => a.percentage)),
      };
    });

  const batchIds = new Set(batches.map((b) => b.id));
  const recentFeedback = snap.submissionsRaw
    .filter((s) => batchIds.has(String(s.batch)) && s.feedback?.trim())
    .sort((a, b) => +new Date(b.returnedAt ?? b.turnedInAt ?? 0) - +new Date(a.returnedAt ?? a.turnedInAt ?? 0))
    .slice(0, 10)
    .map((s) => ({
      id: String(s._id),
      studentId: String(s.student),
      studentName: students.find((st) => st.id === String(s.student))?.name ?? "Student",
      feedback: s.feedback,
      at: new Date(s.returnedAt ?? s.turnedInAt ?? Date.now()).toISOString(),
    }));

  return {
    days: core.days,
    teacher,
    batches,
    students,
    recentSessions,
    recentExams,
    recentFeedback,
  };
}

export async function getManagementClassrooms(user: ReadyUser, days: DateWindow = 30) {
  assertInstitute(user);
  const { core } = await institute(days);
  return {
    days: core.days,
    classrooms: core.classroomRows,
    teachers: core.teacherRows.map((t) => ({ id: t.id, name: t.name })),
    subjects: core.subjects,
  };
}

export async function getManagementClassroomDetail(user: ReadyUser, batchId: string, days: DateWindow = 30) {
  assertInstitute(user);
  if (!isValidObjectId(batchId)) return null;
  const { snap, core } = await institute(days);
  const classroom = core.classroomRows.find((c) => c.id === batchId);
  if (!classroom) return null;

  const students = core.studentRows.filter((s) => s.batchIds.includes(batchId));
  const exams = snap.examsRaw
    .filter((e) => (e.batches ?? []).some((x) => String(x) === batchId))
    .slice(0, 15)
    .map((e) => {
      const atts = core.curAttempts.filter(
        (a) => String(a.examId) === String(e._id) && students.some((s) => s.id === String(a.studentId)),
      );
      return {
        id: String(e._id),
        title: e.title,
        subject: e.subject,
        startDate: new Date(e.startDate).toISOString(),
        submissions: atts.length,
        average: avgOrNull(atts.map((a) => a.percentage)),
      };
    });

  const assignments = snap.classworkRaw
    .filter((w) => String(w.batch) === batchId)
    .slice(0, 15)
    .map((w) => {
      const subs = snap.submissionsRaw.filter(
        (s) => String(s.classwork) === String(w._id) && (s.status === "turned_in" || s.status === "returned"),
      );
      return {
        id: String(w._id),
        title: w.title,
        dueAt: w.dueAt ? new Date(w.dueAt).toISOString() : null,
        submitted: subs.length,
        totalStudents: classroom.studentCount,
      };
    });

  const registers = core.curRegisters
    .filter((r) => classIdOf(r) === batchId && r.held)
    .slice(-15)
    .reverse()
    .map((r) => {
      const split = splitOf(r.marks);
      return { day: dayOf(r), ...split, percent: split.students ? Math.round(((split.offline + split.online) / split.students) * 100) : null };
    });

  return {
    days: core.days,
    classroom,
    students,
    exams,
    assignments,
    registers,
  };
}

/** Complete 10-section individual academic profile for a student. */
export async function getManagementStudentProfile(user: ReadyUser, studentId: string) {
  assertInstitute(user);
  if (!isValidObjectId(studentId)) return null;
  const found = await loadStudent(studentId);
  if (!found) return null;
  const { snap, user: userDoc, batches: enrolledBatches, attempts: allAttempts, submissions: allSubmissions, feedbacks, courses, courseProgs, interventions } = found;
  const summary = computeCoreMetrics(snap).studentRows.find((s) => s.id === studentId);
  const batchIds = enrolledBatches.map((b) => String(b._id));
  const monthAgo = addDays(snap.today, -29);
  const recentLabs = snap.labDaysRaw.filter((l) => l._id.slice(-10) >= monthAgo);
  const teacherMap = new Map(found.teachers.map((t) => [String(t._id), t]));
  const subjectMap = new Map(found.subjects.map((s) => [String(s._id), s]));
  const examMap = new Map(found.exams.map((e) => [String(e._id), e]));
  const cwMap = new Map(found.classworks.map((c) => [String(c._id), c]));

  // Attendance history (last 45 held registers across enrolled batches)
  const attendanceHistory = snap.registersRaw
    .filter((r) => r.held && batchIds.includes(classIdOf(r)))
    .flatMap((r) => {
      const m = r.marks.find((x) => String(x.student) === studentId);
      if (!m || m.mark === "off") return [];
      const b = enrolledBatches.find((x) => String(x._id) === classIdOf(r));
      return [{ day: dayOf(r), batchId: classIdOf(r), batchName: b?.name ?? "Classroom", mark: m.mark, attended: isAttended(m.mark) }];
    })
    // Registers come class by class, so somebody in two classes needs them put in order of days first.
    .sort((x, y) => (x.day < y.day ? 1 : x.day > y.day ? -1 : 0))
    .slice(0, 45);

  // Course & roadmap progress
  const courseById = new Map(courses.map((c) => [String(c._id), c]));
  const courseProgress = courseProgs
    .flatMap((cp) => {
      const c = courseById.get(String(cp.course));
      if (!c) return [];
      const total = c.lessonCount;
      const done = cp.done?.length ?? 0;
      return [{ courseId: String(c._id), title: c.title, topic: c.topic, done, total, percent: total ? Math.round((done / total) * 100) : 0, doneAt: cp.doneAt ? new Date(cp.doneAt).toISOString() : null }];
    })
    .sort((a, b) => b.percent - a.percent);

  const roadmapProgress = enrolledBatches.map((b) => {
    const subj = b.subjectId ? subjectMap.get(String(b.subjectId)) : null;
    const totalSteps = subj?.modules?.reduce((n, m) => n + (m.roadmapSteps?.length ?? 0), 0) ?? 0;
    const prog = b.progress?.[0];
    const doneSteps = prog?.completedSteps?.length ?? 0;
    return {
      batchId: String(b._id),
      batchName: b.name,
      subjectName: subj?.name ?? "General",
      doneSteps,
      totalSteps,
      percent: totalSteps > 0 ? Math.min(100, Math.round((doneSteps / totalSteps) * 100)) : null,
      lecturesCompleted: prog?.completedLectures?.length ?? 0,
      lecturesTotal: b.lecturesCount,
    };
  });

  // Coding language breakdown (30 days)
  const langMinutes = new Map<string, number>();
  let labRuns30 = 0;
  let labLines30 = 0;
  let labDaysActive30 = 0;
  for (const l of recentLabs) {
    if (l.seconds >= 60) labDaysActive30++;
    labRuns30 += l.runs ?? 0;
    labLines30 += l.lines ?? 0;
    for (const [lang, secs] of Object.entries(l.langs ?? {})) {
      langMinutes.set(lang, (langMinutes.get(lang) ?? 0) + Math.round(secs / 60));
    }
  }

  // Score trend (chronological graded exams)
  const gradedExams = allAttempts
    .filter((a) => !(a.answers ?? []).some((ans) => ans.needsReview) && a.submittedAt)
    .map((a) => {
      const ex = examMap.get(String(a.examId));
      return {
        id: String(a._id),
        examId: String(a.examId),
        title: ex?.title ?? "Exam",
        subject: ex?.subject ?? "",
        score: a.score,
        totalMarks: a.totalMarks,
        percentage: Math.round(a.percentage),
        submittedAt: new Date(a.submittedAt!).toISOString(),
      };
    });

  const assignments = allSubmissions.map((s) => {
    const cw = cwMap.get(String(s.classwork));
    const b = enrolledBatches.find((x) => String(x._id) === String(s.batch));
    return {
      id: String(s._id),
      title: cw?.title ?? "Assignment",
      batchName: b?.name ?? "Classroom",
      status: s.status,
      late: Boolean(s.late),
      grade: s.grade,
      points: cw?.points ?? null,
      feedback: s.feedback ?? "",
      aiSummary: s.aiReview?.summary ?? "",
      at: new Date(s.returnedAt ?? s.turnedInAt ?? Date.now()).toISOString(),
    };
  });

  const remarks = [
    ...assignments
      .filter((a) => a.feedback.trim())
      .map((a) => ({ id: `sub:${a.id}`, source: a.title, text: a.feedback, at: a.at })),
    ...feedbacks.map((f) => ({
      id: `fb:${String(f._id)}`,
      source: examMap.get(String(f.exam))?.title ?? "An exam",
      text: f.content?.summary ?? "",
      at: new Date(f.readyAt ?? Date.now()).toISOString(),
    })),
  ]
    .filter((r) => r.text)
    .sort((a, b) => +new Date(b.at) - +new Date(a.at));

  return {
    basic: {
      id: studentId,
      name: userDoc.name,
      email: userDoc.email,
      photo: userDoc.photo,
      rollNumber: userDoc.rollNumber ?? "",
      className: userDoc.class ?? "",
      joinedAt: userDoc.createdAt ? new Date(userDoc.createdAt).toISOString() : null,
    },
    summary: summary ?? null,
    batches: enrolledBatches.map((b) => ({
      id: String(b._id),
      name: b.name,
      section: b.section ?? "",
      subjectName: (b.subjectId && subjectMap.get(String(b.subjectId))?.name) || "General",
      teacherId: String(b.teacherId),
      teacherName: teacherMap.get(String(b.teacherId))?.name ?? "Unassigned",
    })),
    attendanceHistory,
    exams: gradedExams,
    assignments,
    coding: {
      activeDays30: labDaysActive30,
      runs30: labRuns30,
      lines30: labLines30,
      languages: [...langMinutes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6),
    },
    courseProgress,
    roadmapProgress,
    remarks,
    interventions: interventions.map((iv) => ({
      id: String(iv._id),
      category: iv.category,
      status: iv.status,
      note: iv.note,
      outcome: iv.outcome ?? "",
      createdByName: iv.createdByName,
      createdAt: new Date(iv.createdAt).toISOString(),
      resolvedAt: iv.resolvedAt ? new Date(iv.resolvedAt).toISOString() : null,
    })),
  };
}

export interface PerformanceFilters {
  days: DateWindow;
  teacherId?: string;
  batchId?: string;
  subjectId?: string;
  studentId?: string;
}

export async function getManagementPerformance(user: ReadyUser, filters: PerformanceFilters) {
  assertInstitute(user);
  const { core } = await institute(filters.days);

  // Scope classrooms & students cleanly according to active filters
  const scopedClassrooms = core.classroomRows.filter((c) => {
    if (filters.teacherId && c.teacherId !== filters.teacherId) return false;
    if (filters.batchId && c.id !== filters.batchId) return false;
    if (filters.subjectId && c.subjectId !== filters.subjectId) return false;
    return true;
  });
  const scopedBatchIds = new Set(scopedClassrooms.map((c) => c.id));

  const scopedStudents = core.studentRows.filter((s) => {
    if (filters.studentId && s.id !== filters.studentId) return false;
    if (filters.teacherId && !s.teacherIds.includes(filters.teacherId)) return false;
    if (filters.batchId && !s.batchIds.includes(filters.batchId)) return false;
    if (filters.subjectId && !s.batchIds.some((bid) => scopedBatchIds.has(bid))) return false;
    return true;
  });
  const scopedStudentIds = new Set(scopedStudents.map((s) => s.id));

  // Subject-wise assessment averages
  const bySubject = new Map<string, { examScores: number[]; students: Set<string>; batches: number }>();
  for (const c of scopedClassrooms) {
    const entry = bySubject.get(c.subjectName) ?? { examScores: [], students: new Set(), batches: 0 };
    entry.batches++;
    bySubject.set(c.subjectName, entry);
  }
  for (const a of core.curAttempts) {
    if (!scopedStudentIds.has(String(a.studentId))) continue;
    const ex = core.examById.get(String(a.examId));
    const subj = ex?.subject?.trim() || "General";
    const entry = bySubject.get(subj) ?? { examScores: [], students: new Set(), batches: 0 };
    entry.examScores.push(a.percentage);
    entry.students.add(String(a.studentId));
    bySubject.set(subj, entry);
  }

  const subjectPerformance = [...bySubject.entries()]
    .map(([subject, data]) => ({
      subject,
      average: avgOrNull(data.examScores),
      attempts: data.examScores.length,
      students: data.students.size,
      batches: data.batches,
    }))
    .sort((a, b) => (a.average ?? 101) - (b.average ?? 101));

  // Absence trend for scoped classrooms/students
  const step = filters.days === 7 ? 1 : filters.days === 30 ? 3 : 7;
  const scopedHeldRegs = core.curRegisters.filter((r) => r.held && scopedBatchIds.has(classIdOf(r)));
  const regByDay = Map.groupBy(scopedHeldRegs, dayOf);
  const absenceTrend: { label: string; attendancePercent: number | null; absences: number }[] = [];
  for (let i = 0; i < core.curDays.length; i += step) {
    const slice = core.curDays.slice(i, i + step);
    let here = 0;
    let total = 0;
    let absences = 0;
    for (const d of slice) {
      for (const r of regByDay.get(d) ?? []) {
        for (const m of r.marks) {
          if (m.mark === "off") continue;
          if (filters.studentId && String(m.student) !== filters.studentId) continue;
          if (!scopedStudentIds.has(String(m.student))) continue;
          total++;
          if (isAttended(m.mark)) here++;
          else absences++;
        }
      }
    }
    absenceTrend.push({
      label: fmtDate(new Date(`${slice[0]}T00:00:00Z`)).replace(/ \d{4}$/, ""),
      attendancePercent: total ? Math.round((here / total) * 100) : null,
      absences,
    });
  }

  // Totals across scoped students
  const attAttended = scopedStudents.reduce((n, s) => n + s.attendanceAttended, 0);
  const attHeld = scopedStudents.reduce((n, s) => n + s.attendanceHeld, 0);
  const classroomMinutes = scopedStudents.reduce((n, s) => n + s.classroomMinutes, 0);
  const lectureMinutes = scopedStudents.reduce((n, s) => n + s.lectureMinutes, 0);
  const codingMinutes = scopedStudents.reduce((n, s) => n + s.codingMinutes, 0);
  const readingMinutes = scopedStudents.reduce((n, s) => n + s.readingMinutes, 0);

  const examAvgs = scopedStudents.map((s) => s.examAverage).filter((x): x is number => x !== null);
  const assigScores = scopedStudents.map((s) => s.assignmentAvgScore).filter((x): x is number => x !== null);
  const coursePcts = scopedStudents.map((s) => s.coursePercent).filter((x): x is number => x !== null);

  return {
    filters,
    options: {
      teachers: core.teacherRows.map((t) => ({ id: t.id, name: t.name })),
      classrooms: core.classroomRows.map((c) => ({ id: c.id, name: c.name, teacherId: c.teacherId, subjectId: c.subjectId })),
      subjects: core.subjects,
      students: core.studentRows.map((s) => ({ id: s.id, name: s.name, rollNumber: s.rollNumber })),
    },
    attendance: {
      overallPercent: attHeld > 0 ? Math.round((attAttended / attHeld) * 100) : null,
      attended: attAttended,
      held: attHeld,
      trend: absenceTrend,
      byBatch: scopedClassrooms,
      byTeacher: core.teacherRows.filter((t) => !filters.teacherId || t.id === filters.teacherId),
      byStudent: [...scopedStudents].sort((a, b) => (a.attendancePercent ?? 101) - (b.attendancePercent ?? 101)),
    },
    hours: {
      classroomMinutes,
      lectureMinutes,
      codingMinutes,
      readingMinutes,
      totalMinutes: classroomMinutes + lectureMinutes + codingMinutes + readingMinutes,
      byStudent: [...scopedStudents].sort((a, b) => b.totalLearningMinutes - a.totalLearningMinutes),
    },
    assessments: {
      avgExamScore: avgOrNull(examAvgs),
      avgAssignmentScore: avgOrNull(assigScores),
      bySubject: subjectPerformance,
      byBatch: scopedClassrooms,
      byStudent: [...scopedStudents].sort((a, b) => (a.examAverage ?? 101) - (b.examAverage ?? 101)),
    },
    progress: {
      avgCoursePercent: avgOrNull(coursePcts),
      totalSolved: scopedStudents.reduce((n, s) => n + s.problemsSolved, 0),
      weekSolved: scopedStudents.reduce((n, s) => n + s.weekSolved, 0),
      totalDesigns: scopedStudents.reduce((n, s) => n + s.designsSolved, 0),
      byStudent: [...scopedStudents].sort((a, b) => b.problemsSolved - a.problemsSolved),
    },
  };
}

export const REPORT_KINDS = ["students", "teachers", "classrooms", "attendance", "exams", "monthly"] as const;
export type ReportKind = (typeof REPORT_KINDS)[number];

export interface ManagementReportTable {
  kind: ReportKind;
  title: string;
  subtitle: string;
  filename: string;
  generatedAt: string;
  headers: string[];
  rows: (string | number | null)[][];
}

export async function buildManagementReport(
  user: ReadyUser,
  kind: ReportKind,
  filters: { days: DateWindow; teacherId?: string; batchId?: string },
): Promise<ManagementReportTable> {
  assertInstitute(user);
  const { snap, core } = await institute(filters.days);
  const generatedAt = new Date().toISOString();
  const stamp = core.today;

  const students = core.studentRows.filter((s) => {
    if (filters.teacherId && !s.teacherIds.includes(filters.teacherId)) return false;
    if (filters.batchId && !s.batchIds.includes(filters.batchId)) return false;
    return true;
  });
  const classrooms = core.classroomRows.filter((c) => {
    if (filters.teacherId && c.teacherId !== filters.teacherId) return false;
    if (filters.batchId && c.id !== filters.batchId) return false;
    return true;
  });
  const teachers = core.teacherRows.filter((t) => !filters.teacherId || t.id === filters.teacherId);

  switch (kind) {
    case "students":
      return {
        kind,
        title: "Students",
        subtitle: `Last ${filters.days} days`,
        filename: `student-performance-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["Student", "Roll number", "Classes", "Teachers", "Attendance %", "Exams %", "Homework", "In class", "Coding labs", "Learning time", "Status", "Why"],
        rows: students.map((s) => [
          s.name,
          s.rollNumber || "—",
          s.batchNames.join("; "),
          s.teacherNames.join("; "),
          s.attendancePercent ?? "—",
          s.examAverage ?? "—",
          s.assignmentTotal ? `${s.assignmentCompleted}/${s.assignmentTotal}` : "—",
          fmtHours(s.classroomMinutes),
          fmtHours(s.codingMinutes),
          fmtHours(s.totalLearningMinutes),
          STATUS_WORDS[s.status],
          s.signals.map((x) => x.label).join("; ") || "—",
        ]),
      };

    case "teachers":
      return {
        kind,
        title: "Teachers",
        subtitle: `Last ${filters.days} days`,
        filename: `teacher-activity-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["Teacher", "Classes", "Students", "Planned", "Held", "Time taught", "Attendance marked %", "Exams set", "Homework set", "Students came %", "Exams %", "Need attention"],
        // A teacher who only has an account gets the sentence. Zeros would read like bad work.
        rows: teachers.map((t) => !t.started ? [t.name, t.batchCount, t.studentCount, "Hasn’t started yet", ...Array<string>(8).fill("—")] : [
          t.name,
          t.batchCount,
          t.studentCount,
          t.hasSchedule ? t.scheduledClasses : "No timings",
          t.conductedClasses,
          fmtHours(t.conductedMinutes),
          t.attendanceCompletionPercent ?? "—",
          t.examsCreated,
          t.assignmentsCreated,
          t.avgAttendancePercent ?? "—",
          t.avgExamScore ?? "—",
          t.studentsNeedingAttention,
        ]),
      };

    case "classrooms":
      return {
        kind,
        title: "Classes",
        subtitle: `Last ${filters.days} days`,
        filename: `classroom-performance-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["Class", "Subject", "Teacher", "Students", "Planned", "Held", "Time taught", "Attendance %", "Exams %", "Homework %", "Overall %", "Need attention"],
        rows: classrooms.map((c) => [
          c.name,
          c.subjectName,
          c.teacherName,
          c.studentCount,
          c.hasSchedule ? c.scheduledClasses : "No timings",
          c.conductedClasses,
          fmtHours(c.conductedMinutes),
          c.avgAttendancePercent ?? "—",
          c.avgExamScore ?? "—",
          c.assignmentCompletionPercent ?? "—",
          c.overallProgressPercent ?? "—",
          c.studentsNeedingAttention,
        ]),
      };

    case "attendance":
      return {
        kind,
        title: "Attendance",
        subtitle: `Last ${filters.days} days`,
        filename: `attendance-report-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["Student", "Roll number", "Classes", "Held", "Came to", "Attendance %", "Missed in a row", "Time in class"],
        rows: [...students]
          .sort((a, b) => (a.attendancePercent ?? 101) - (b.attendancePercent ?? 101))
          .map((s) => [
            s.name,
            s.rollNumber || "—",
            s.batchNames.join("; "),
            s.attendanceHeld,
            s.attendanceAttended,
            s.attendancePercent ?? "—",
            s.missedInARow,
            fmtHours(s.classroomMinutes),
          ]),
      };

    case "exams": {
      const scopedBatchIds = new Set(classrooms.map((c) => c.id));
      const scopedExams = snap.examsRaw.filter((e) => {
        if (filters.teacherId && String(e.teacherId) !== filters.teacherId) return false;
        if (filters.batchId && !(e.batches ?? []).some((b) => String(b) === filters.batchId)) return false;
        return !filters.batchId || (e.batches ?? []).some((b) => scopedBatchIds.has(String(b)));
      });
      const teacherNameMap = new Map(core.teacherRows.map((t) => [t.id, t.name]));
      return {
        kind,
        title: "Exams",
        subtitle: `Last ${filters.days} days`,
        filename: `examination-report-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["Exam", "Subject", "Teacher", "Date", "State", "Papers marked", "Average %", "Highest %", "Lowest %"],
        rows: scopedExams.slice(0, 100).map((e) => {
          const atts = core.curAttempts.filter((a) => String(a.examId) === String(e._id));
          const scores = atts.map((a) => Math.round(a.percentage));
          return [
            e.title,
            e.subject,
            teacherNameMap.get(String(e.teacherId)) ?? "—",
            dayKey(e.startDate),
            e.status,
            scores.length,
            avgOrNull(scores) ?? "—",
            scores.length ? Math.max(...scores) : "—",
            scores.length ? Math.min(...scores) : "—",
          ];
        }),
      };
    }

    case "monthly":
    default:
      return {
        kind: "monthly",
        title: "The whole institute",
        subtitle: `Last ${filters.days} days`,
        filename: `monthly-academic-summary-${filters.days}d-${stamp}`,
        generatedAt,
        headers: ["What", "Now", "More"],
        rows: [
          ["Students", core.kpis.activeStudents, `${core.kpis.studentsRequiringAttention} need attention, ${core.kpis.studentsWatch} to watch`],
          ["Teachers", core.kpis.activeTeachers, `${teachers.reduce((n, t) => n + t.conductedClasses, 0)} classes held`],
          ["Classes", core.kpis.activeClassrooms, `${fmtHours(classrooms.reduce((n, c) => n + c.conductedMinutes, 0))} taught`],
          ["Attendance", core.kpis.attendancePercent !== null ? `${core.kpis.attendancePercent}%` : "None yet", core.kpis.attendanceDelta !== null ? `${Math.abs(core.kpis.attendanceDelta)} points ${core.kpis.attendanceDelta < 0 ? "down on" : "up on"} the days before` : "Nothing to compare with yet"],
          ["Average in exams", core.kpis.examAverage !== null ? `${core.kpis.examAverage}%` : "None yet", core.kpis.examDelta !== null ? `${Math.abs(core.kpis.examDelta)} points ${core.kpis.examDelta < 0 ? "down on" : "up on"} the days before` : "Nothing to compare with yet"],
          ["Learning time", fmtHours(core.kpis.totalVerifiedMinutes), `In class ${fmtHours(core.kpis.classroomMinutes)}, coding labs ${fmtHours(core.kpis.codingMinutes)}, lectures ${fmtHours(core.kpis.lectureMinutes)}, notes ${fmtHours(core.kpis.readingMinutes)}`],
        ],
      };
  }
}

export interface ManagementExamRow {
  id: string;
  title: string;
  subject: string;
  kind: "exam" | "quiz";
  examType: "classroom" | "open";
  teacherId: string;
  teacherName: string;
  batchIds: string[];
  batchNames: string[];
  startDate: string;
  closeAt: string | null;
  duration: number;
  questionCount: number;
  totalMarks: number;
  passingMarks: number;
  phase: ExamPhase;
  gradedCount: number;
  pendingReviewCount: number;
  inProgressCount: number;
  rosterCount: number | null;
  avgScore: number | null;
  highestScore: number | null;
  lowestScore: number | null;
  passCount: number;
  passRate: number | null;
}

/** Lists all recent non-draft exams across the institute with batched submission & score rollups for Management. */
export async function getManagementExams(user: ReadyUser) {
  assertInstitute(user);
  await connectDb();
  return cached("mgmt-exams:list", 30_000, async () => {
    const [examsRaw, batchesRaw, teachersRaw] = await Promise.all([
      Exam.find({ selfPractice: { $ne: true }, status: { $ne: "draft" } })
        .select("title subject kind examType teacherId batches status startDate endDate duration questionCount totalMarks passingMarks")
        .sort({ startDate: -1 })
        .limit(200)
        .lean<ExamDoc[]>(),
      Batch.find({ archivedAt: null }).select("name teacherId students").lean<BatchDoc[]>(),
      User.find({
        $or: [
          { role: "teacher", isApproved: true },
          { role: "admin" },
          { email: { $in: adminEmails() } },
        ],
      })
        .select("name")
        .sort({ name: 1 })
        .lean<UserDoc[]>(),
    ]);

    const examIds = examsRaw.map((e) => e._id);
    const attemptsRaw = examIds.length
      ? await Attempt.find({ examId: { $in: examIds } })
          .select("examId status score percentage answers.needsReview")
          .lean<AttemptDoc[]>()
      : [];

    const teacherById = new Map(teachersRaw.map((t) => [String(t._id), t.name]));
    const batchById = new Map(batchesRaw.map((b) => [String(b._id), b]));
    const attemptsByExam = Map.groupBy(attemptsRaw, (a) => String(a.examId));

    const exams: ManagementExamRow[] = examsRaw.map((e) => {
      const id = String(e._id);
      const tid = String(e.teacherId);
      const atts = attemptsByExam.get(id) ?? [];
      let inProgressCount = 0;
      let pendingReviewCount = 0;
      const graded: AttemptDoc[] = [];

      for (const a of atts) {
        if (a.status === "in-progress") {
          inProgressCount++;
          continue;
        }
        if ((a.answers ?? []).some((ans) => ans.needsReview)) {
          pendingReviewCount++;
          continue;
        }
        graded.push(a);
      }

      const scores = graded.map((a) => Math.round(a.percentage));
      const passCount = graded.filter((a) => a.score >= (e.passingMarks ?? 0)).length;
      const batchIds = (e.batches ?? []).map(String);
      const batchNames = batchIds.map((bid) => batchById.get(bid)?.name).filter((x): x is string => Boolean(x));

      let rosterCount: number | null = null;
      if (e.examType === "classroom" && batchIds.length > 0) {
        const roster = new Set<string>();
        for (const bid of batchIds) {
          for (const sid of batchById.get(bid)?.students ?? []) roster.add(String(sid));
        }
        rosterCount = roster.size;
      }

      const closeMs = effectiveCloseAt(e);
      return {
        id,
        title: e.title,
        subject: e.subject?.trim() || "General",
        kind: e.kind === "quiz" ? "quiz" : "exam",
        examType: e.examType === "open" ? "open" : "classroom",
        teacherId: tid,
        teacherName: teacherById.get(tid) ?? "Unknown",
        batchIds,
        batchNames,
        startDate: new Date(e.startDate).toISOString(),
        closeAt: closeMs ? new Date(closeMs).toISOString() : null,
        duration: e.duration,
        questionCount: e.questionCount ?? 0,
        totalMarks: e.totalMarks ?? 0,
        passingMarks: e.passingMarks ?? 0,
        phase: examPhase(e),
        gradedCount: graded.length,
        pendingReviewCount,
        inProgressCount,
        rosterCount,
        avgScore: avgOrNull(scores),
        highestScore: scores.length ? Math.max(...scores) : null,
        lowestScore: scores.length ? Math.min(...scores) : null,
        passCount,
        passRate: graded.length ? Math.round((passCount / graded.length) * 100) : null,
      };
    });

    const teachers = [...new Map(exams.map((e) => [e.teacherId, e.teacherName])).entries()]
      .map(([id, name]) => ({ id, name }))
      .sort((a, b) => a.name.localeCompare(b.name));
    const subjects = [...new Set(exams.map((e) => e.subject))].sort((a, b) => a.localeCompare(b));
    const classrooms = batchesRaw
      .map((b) => ({ id: String(b._id), name: b.name, teacherId: String(b.teacherId) }))
      .sort((a, b) => a.name.localeCompare(b.name));

    return { exams, teachers, subjects, classrooms, generatedAt: Date.now() };
  });
}

export type ExamStudentReportRow = EnhancedStudentReportRow;

/** Detailed exam analytics + complete student exam report card for a single exam. */
export async function getManagementExamDetail(user: ReadyUser, examId: string) {
  assertInstitute(user);
  if (!isValidObjectId(examId)) return null;
  await connectDb();

  const exam = await Exam.findById(examId).lean<ExamDoc>();
  if (!exam || exam.status === "draft") return null;

  const [teacherDoc, batchesRaw, questionsRaw, attemptsRaw, eventsRaw] = await Promise.all([
    User.findById(exam.teacherId).select("name email photo").lean<UserDoc>(),
    exam.batches?.length
      ? Batch.find({ _id: { $in: exam.batches } }).select("name students").lean<BatchDoc[]>()
      : Promise.resolve([] as BatchDoc[]),
    Question.find({ examId: exam._id }).sort({ createdAt: 1, _id: 1 }).lean<QuestionDoc[]>(),
    Attempt.find({ examId: exam._id })
      .select(
        "studentId status score totalMarks percentage correctCount wrongCount skippedCount timeTaken attemptNo submittedAt submitReason answers.questionId answers.selectedAnswer answers.submittedCode answers.isCorrect answers.marksEarned answers.needsReview",
      )
      .lean<AttemptDoc[]>(),
    MonitorEvent.find({ examId: exam._id }).select("attemptId type at durationMs detail").lean<MonitorEventDoc[]>(),
  ]);

  const rosterIds = new Set<string>(batchesRaw.flatMap((b) => b.students.map(String)));
  const attemptStudentIds = attemptsRaw.map((a) => String(a.studentId));
  const allStudentIds = [...new Set([...rosterIds, ...attemptStudentIds])];

  const [studentsRaw, studentBatchesRaw] = await Promise.all([
    allStudentIds.length
      ? User.find({ _id: { $in: allStudentIds } }).select("name email rollNumber photo").lean<UserDoc[]>()
      : Promise.resolve([] as UserDoc[]),
    allStudentIds.length
      ? Batch.find({ archivedAt: null, students: { $in: allStudentIds } }).select("name students").lean<BatchDoc[]>()
      : Promise.resolve([] as BatchDoc[]),
  ]);

  const batchesByStudent = new Map<string, { id: string; name: string }[]>();
  for (const b of studentBatchesRaw) {
    for (const s of b.students) {
      const sid = String(s);
      const list = batchesByStudent.get(sid);
      const entry = { id: String(b._id), name: b.name };
      if (list) list.push(entry);
      else batchesByStudent.set(sid, [entry]);
    }
  }

  const studentMeta = studentsRaw.map((u) => {
    const id = String(u._id);
    const stuBatches = batchesByStudent.get(id) ?? [];
    return {
      id,
      name: u.name,
      rollNumber: u.rollNumber ?? "",
      email: u.email ?? "",
      photo: u.photo,
      batchNames: stuBatches.map((b) => b.name),
      primaryBatchId: stuBatches[0]?.id ?? null,
    };
  });

  const monitoringLevel = defaultMonitoring(exam);
  const analytics = buildExamReportAnalytics({
    exam: {
      id: String(exam._id),
      title: exam.title,
      subject: exam.subject?.trim() || "General",
      duration: exam.duration,
      totalMarks: exam.totalMarks ?? 0,
      passingMarks: exam.passingMarks ?? 0,
      examType: exam.examType === "open" ? "open" : "classroom",
      modules: exam.modules ?? [],
      monitoringLevel,
    },
    questions: questionsRaw,
    attempts: attemptsRaw,
    events: eventsRaw,
    students: studentMeta,
    rosterIds,
  });

  const closeMs = effectiveCloseAt(exam);

  return {
    exam: {
      id: String(exam._id),
      title: exam.title,
      subject: exam.subject?.trim() || "General",
      description: exam.description ?? "",
      kind: exam.kind === "quiz" ? "quiz" : "exam",
      examType: exam.examType === "open" ? "open" : "classroom",
      phase: examPhase(exam),
      startDate: new Date(exam.startDate).toISOString(),
      closeAt: closeMs ? new Date(closeMs).toISOString() : null,
      duration: exam.duration,
      questionCount: questionsRaw.length || exam.questionCount || 0,
      totalMarks: analytics.summary.totalMaxMarks,
      passingMarks: exam.passingMarks ?? 0,
      negativeMarking: exam.negativeMarking ?? 0,
      monitoringLevel,
      modules: exam.modules ?? [],
      teacherId: String(exam.teacherId),
      teacherName: teacherDoc?.name ?? "Unknown",
      batches: batchesRaw.map((b) => ({ id: String(b._id), name: b.name })),
    },
    summary: analytics.summary,
    distribution: analytics.distribution,
    timeDistribution: analytics.timeDistribution,
    questions: analytics.questions,
    questionsSortedByNeed: analytics.questionsSortedByNeed,
    topicIntelligence: analytics.topicIntelligence,
    insights: analytics.insights,
    supportCases: analytics.supportCases,
    integrity: analytics.integrity,
    students: analytics.students,
    thresholds: analytics.thresholds,
    generatedAt: Date.now(),
  };
}
