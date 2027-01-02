import type { Signal } from "./live-sync";
import "server-only";
import mongoose, { Schema, type Model } from "mongoose";
import { NEWS_KIND_IDS } from "./announcement";
import { BULLETIN_KIND_IDS, MESSAGE_MAX, TITLE_MAX } from "./bulletins";
import { ANSWER_TEXT, LETTER_KIND_IDS, LETTER_STATES, LETTER_TEXT, LETTER_TITLE, LETTER_TOPIC_IDS, NOTE_TEXT } from "./letters";
import { PICKS } from "./picks";
import { ATTRIBUTION_LABELS, REFLECTION_DOMAINS } from "./reflections";
import type * as T from "./types";

/**
 * Models for collections shared with the original site keep its exact field names, enums
 * and collection names. Fields marked "new" are additive, so the old API ignores them.
 */
const Ref = Schema.Types.ObjectId;
const str = (d = "") => ({ type: String, default: d });
const num = (d = 0) => ({ type: Number, default: d });
const ref = (name: string, required = true) => ({ type: Ref, ref: name, required });

/**
 * MongoDB hands over only the first 101 rows unless asked for more, and the rest cost another trip. Every list here is read
 * to its end anyway, so ask for it in one go. A report on 113 students used to make that second trip for each of its lists.
 */
const AT_ONCE = 5000;
mongoose.plugin((s: Schema) => {
  s.pre("find", function () { if (this.getOptions().batchSize === undefined) this.batchSize(AT_ONCE); });
  s.pre("aggregate", function () { this.option({ batchSize: AT_ONCE }); });
});

function model<D>(name: string, schema: Schema, collection?: string): Model<D> {
  return (mongoose.models[name] ?? mongoose.model(name, schema, collection)) as unknown as Model<D>;
}
const timestamps = { timestamps: true } as const;
const noId = { _id: false } as const;

const testResult = new Schema({
  input: str(), expectedOutput: str(), actualOutput: str(),
  passed: { type: Boolean, default: false }, error: { type: String, default: null },
}, noId);
const testCase = new Schema({ input: str(), output: str(), isSample: { type: Boolean, default: false } });
const option = new Schema({ id: String, text: { type: String, trim: true } }, noId);
const link = new Schema({ label: str(), url: { type: String, required: true } }, noId);
/** Who and what a text names with @. new, on every kind of text. */
const mentions = { type: [new Schema({ name: String, href: String }, noId)], default: undefined };

export const User = model<T.UserDoc>("User", new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, lowercase: true, trim: true },
  auth0Id: String, externalId: String,
  username: String, password: { type: String, select: false },
  role: { type: String, enum: ["admin", "management", "management_plus", "teacher", "student", "tester", "fellowship", null], default: null },
  isApproved: { type: Boolean, default: false }, addedAsTeacher: Date,
  permissions: { type: new Schema({ grant: [String], revoke: [String] }, noId), default: undefined },
  class: str(),
  rollNumber: { type: String, default: () => `STU-${Math.floor(100000 + Math.random() * 900000)}` },
  profileImage: str(), photo: String, photoHidden: Boolean, photoCustom: Boolean, enrolledSubjects: { type: [String], default: [] },
}, timestamps));

const evaluation = new Schema({
  score: num(), maxScore: num(100), percentage: num(), grade: str("B"), summary: str(),
  partScores: [new Schema({ partTitle: String, score: num(), maxScore: num(25), remarks: str() }, noId)],
  strengths: [String], improvements: [String], evaluatedAt: { type: Date, default: Date.now },
}, noId);

export const Batch = model<T.BatchDoc>("Batch", new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  code: { type: String, required: true, uppercase: true, trim: true },
  teacherId: ref("User"), subjectId: ref("Subject", false),
  students: [{ type: Ref, ref: "User" }],
  lectures: [new Schema({
    title: { type: String, required: true, trim: true }, description: str(), youtubeUrl: str(),
    notesUrl: str(), moduleTitle: str(), date: { type: Date, default: Date.now }, tags: [String],
    order: num(), createdAt: { type: Date, default: Date.now },
  })],
  studentProgress: [new Schema({
    studentId: ref("User"), completedSteps: [String], completedLectures: [Ref],
    completedAssignments: [String], completedAssignmentTasks: [String],
    assignmentSubmissions: [new Schema({
      assignmentCode: { type: String, required: true }, answerText: str(), link: str(), notes: str(),
      status: { type: String, enum: ["pending", "graded"], default: "pending" },
      evaluation: { type: evaluation, default: null }, submittedAt: { type: Date, default: Date.now },
    }, noId)],
    lastUpdated: { type: Date, default: Date.now },
  })],
  // new
  section: String, room: String, description: String, archivedAt: Date, studentsCanComment: Boolean,
  slots: { type: [new Schema({ day: Number, start: String, end: String }, noId)], default: undefined }, autoRoll: Boolean,
  googleMeet: {
    type: new Schema({
      provider: str("google-meet"),
      spaceName: str(),
      meetingCode: str(),
      meetingUri: str(),
      connectedBy: { type: Ref, ref: "User", default: null },
      configuredAt: { type: Date, default: null },
      lastCheckedAt: { type: Date, default: null },
    }, noId),
    default: null,
  },
}, timestamps));

export const GoogleMeetAuth = model<T.GoogleMeetAuthDoc>("GoogleMeetAuth", new Schema({
  _id: Ref,
  googleEmail: str(),
  accessTokenEnc: str(),
  refreshTokenEnc: str(),
  expiresAt: { type: Date, default: null },
  scope: str(),
  connectedAt: { type: Date, default: Date.now },
}, timestamps), "googlemeetauth");

export const Subject = model<T.SubjectDoc>("Subject", new Schema({
  name: { type: String, required: true, trim: true }, class: str(), createdBy: ref("User"),
  modules: [new Schema({
    title: { type: String, required: true }, description: str(), order: num(), roadmapSteps: [String],
  })],
  assignments: [new Schema({
    code: { type: String, required: true }, title: { type: String, required: true }, topics: str(),
    level: { type: String, enum: ["Beginner", "Intermediate", "Advanced"], default: "Beginner" },
    objective: str(), parts: [new Schema({ title: String, tasks: [String] }, noId)],
    guidelines: [String], bonusChallenge: str(), learningGoal: str(), order: num(1),
  })],
}, timestamps));

/** _id is the class's id. A separate collection, so the shared classes collection stays as the original site knows it. */
export const ClassPlan = model<T.ClassPlanDoc>("ClassPlan", new Schema({
  _id: Ref, key: str(), name: { type: String, required: true },
  days: [new Schema({
    order: num(), part: str(), title: { type: String, required: true }, goal: str(), points: [String], practice: str(), note: str(), link: str(),
    state: { type: String, enum: ["todo", "now", "done"], default: "todo" }, startedAt: Date, doneAt: Date, clear: [Ref], stuck: [Ref],
    videos: { type: [new Schema({ video: { type: String, required: true }, name: str(), at: { type: Date, default: Date.now } })], default: undefined },
  })],
}, timestamps), "classplans");
export const Watch = model<T.WatchDoc>("Watch", new Schema({ _id: String, user: Ref, seen: [Number], length: num(), place: num(), percent: num(), at: Date }), "recordingwatches");

export const Lab = model<T.LabDoc>("Lab", new Schema({
  _id: String, title: str(), lang: String, files: [new Schema({ name: String, content: str() }, noId)], task: str(), seconds: num(), runs: num(), out: str(), rev: Number, review: Schema.Types.Mixed, goneAt: Date,
}, timestamps), "labs");
export const LabDay = model<T.LabDayDoc>("LabDay", new Schema({ _id: String, seconds: num(), runs: num(), ok: num(), lines: num(), langs: Schema.Types.Mixed, at: Date }), "labdays");

export const ReadDay = model<T.ReadDayDoc>("ReadDay", new Schema({ _id: String, seconds: num(), pages: Schema.Types.Mixed, at: Date }), "readdays");
export const Design = model<T.DesignDoc>("Design", new Schema({ _id: String, user: Ref, task: String, html: str(), css: str(), best: num(), tries: num(), solvedAt: { type: Date, default: null }, last: { type: Schema.Types.Mixed, default: null }, review: { type: Schema.Types.Mixed, default: null }, at: Date }), "designs");
export const Solve = model<T.SolveDoc>("Solve", new Schema({ _id: String, user: Ref, problem: String, lang: String, code: str(), tries: num(), best: num(), total: num(), solvedAt: { type: Date, default: null }, at: Date }), "solves");
const marks = [new Schema({ passed: num(), total: num(), tries: num(), at: { type: Number, default: null } }, noId)];
export const Battle = model<T.BattleDoc>("Battle", new Schema({ a: Ref, b: Ref, kind: String, about: { type: Schema.Types.Mixed, default: null }, learner: Boolean, state: String, count: Number, minutes: Number, items: [String], am: marks, bm: marks, askUntil: Date, startsAt: { type: Date, default: null }, endsAt: { type: Date, default: null }, winner: { type: Schema.Types.ObjectId, default: null }, quit: { type: Schema.Types.ObjectId, default: null }, rev: num(), goneAt: Date }, timestamps), "battles");
export const Deed = model<T.DeedDoc>("Deed", new Schema({ by: Ref, name: String, did: String, at: Date }), "deeds");
export const Fault = model<T.FaultDoc>("Fault", new Schema({ _id: String, place: String, message: String, count: Number, first: Date, last: Date }), "faults");
export const Presence = model<T.PresenceDoc>("Presence", new Schema({ _id: String, path: String, at: Date, since: Date }), "presence");
export const Online = model<T.OnlineDoc>("Online", new Schema({ _id: String, learner: Boolean, at: Date }), "practiceonline");
export const DataLab = model<T.DataLabDoc>("DataLab", new Schema({ _id: String, user: Ref, track: String, task: String, code: str(), best: num(), tries: num(), solvedAt: { type: Date, default: null }, review: { type: Schema.Types.Mixed, default: null }, at: Date }), "datalabs");
export const Speaking = model<T.SpeakingDoc>("Speaking", new Schema({ _id: String, passed: Schema.Types.Mixed, at: Schema.Types.Mixed, seen: Date }), "speakingprogress");
export const Talk = model<T.TalkDoc>("Talk", new Schema({ _id: String, user: Ref, mode: String, topic: str(), lang: String, turns: [new Schema({ said: str(), right: str(), wrong: str(), nicer: str(), score: { type: Number, default: null } }, noId)], at: Date }), "talks");

export const Resume = model<T.ResumeDoc>("Resume", new Schema({ _id: String, file: str(), role: str(), job: str(), text: str(), report: Schema.Types.Mixed }, timestamps), "resumes");
const turn = new Schema({
  question: str(), say: str(), topic: str(), kind: String, followUp: { type: Boolean, default: false }, answer: { type: String, default: null }, spoken: { type: Boolean, default: false }, seconds: num(),
  score: { type: Number, default: null }, good: str(), missing: str(), better: str(), watch: { type: new Schema({ left: num(), away: num(), seen: Number, eyes: Number, warned: num() }, noId), default: null },
}, noId);
export const Interview = model<T.InterviewDoc>("Interview", new Schema({
  _id: String, role: str(), focus: String, level: String, lang: String, length: num(8), voice: String, name: str(), about: str(), resume: str(), status: { type: String, enum: ["active", "done", "left"], default: "active" },
  turns: [turn], report: { type: Schema.Types.Mixed, default: null }, finishedAt: { type: Date, default: null },
}, timestamps), "interviews");

export const Register = model<T.RegisterDoc>("Register", new Schema({
  _id: String, held: { type: Boolean, default: true }, kind: { type: String, enum: ["class", "test"], default: "class" }, note: str(), by: Ref,
  marks: [new Schema({ student: Ref, mark: { type: String, enum: ["offline", "online", "absent", "off", "present", "late"] } }, noId)],
}, timestamps), "registers");

export const Exam = model<T.ExamDoc>("Exam", new Schema({
  title: { type: String, required: true, trim: true, maxlength: 200 }, teacherId: ref("User"),
  class: { type: String, required: true }, subject: { type: String, required: true }, description: str(),
  duration: { type: Number, required: true, min: 1 }, totalMarks: num(), passingMarks: num(), passingPercent: Number,
  negativeMarking: num(), shuffleQuestions: { type: Boolean, default: false },
  shuffleOptions: { type: Boolean, default: false },
  status: { type: String, enum: ["draft", "published", "expired"], default: "draft" },
  startDate: { type: Date, required: true }, endDate: Date, questionCount: num(),
  difficulty: { type: String, enum: ["easy", "medium", "hard", "mixed"], default: "medium" },
  modules: [String], examType: { type: String, enum: ["classroom", "open"], default: "classroom" },
  examFormat: { type: String, enum: ["mcq", "practical", "mixed"], default: "mcq" },
  programmingLanguage: str("python"), learningObjectives: str(), notes: str(),
  batches: [{ type: Ref, ref: "Batch" }],
  // The original site has a TTL index that deletes exams at expiresAt (15 days by default).
  // This app always writes an explicit null, which that index ignores, so exams are kept.
  expiresAt: Date,
  // new
  kind: { type: String, enum: ["exam", "quiz"] }, maxAttempts: Number,
  monitoring: { type: String, enum: ["off", "standard", "strict"] }, violationLimit: Number,
  answerVisibility: { type: String, enum: ["after-submit", "after-close", "never"] }, answersOpen: Boolean,
  selfPractice: Boolean, level: Number, levelLabel: String,
}, timestamps));

export const Question = model<T.QuestionDoc>("Question", new Schema({
  examId: ref("Exam"), question: { type: String, required: true, trim: true },
  questionType: { type: String, enum: ["text", "image", "code", "practical"], default: "text" },
  imageUrl: str(), codeSnippet: str(), options: [option], correctAnswer: str(),
  testCases: [testCase], marks: { type: Number, required: true, min: 0 }, negativeMark: num(),
  difficulty: { type: String, enum: ["easy", "medium", "hard"], default: "medium" }, explanation: str(),
}, timestamps));

const attemptFields = {
  studentId: ref("User"), examId: ref("Exam"),
  answers: [new Schema({
    questionId: ref("Question"), selectedAnswer: { type: String, default: null },
    submittedCode: { type: String, default: null }, testCaseResults: [testResult],
    isCorrect: { type: Boolean, default: false }, marksEarned: num(), aiFeedback: str(),
    markedForReview: { type: Boolean, default: false }, timeTaken: num(),
    needsReview: Boolean, gradedBy: String, unsure: Boolean, // new
  }, noId)],
  score: num(), totalMarks: num(), percentage: num(), correctCount: num(), wrongCount: num(),
  skippedCount: num(), timeTaken: num(),
  status: { type: String, enum: ["in-progress", "submitted", "auto-submitted"], default: "in-progress" },
  violations: num(), startedAt: { type: Date, default: Date.now }, submittedAt: { type: Date, default: null },
  // new
  attemptNo: Number, extraMinutes: Number, lastSeenAt: Date, deviceId: String, currentQuestion: Number,
  submitReason: String, notices: [new Schema({ text: String, at: Date })],
};
export const Attempt = model<T.AttemptDoc>("Attempt", new Schema(attemptFields, timestamps));
/** Earlier attempts, kept when a student retakes. The live collection allows one per student. */
export const AttemptArchive = model<T.AttemptDoc>("AttemptArchive", new Schema(attemptFields, timestamps));

export const MonitorEvent = model<T.MonitorEventDoc>("MonitorEvent", new Schema({
  attemptId: ref("Attempt"), examId: ref("Exam"), studentId: ref("User"),
  type: { type: String, required: true }, at: { type: Date, required: true },
  durationMs: num(), detail: str(),
}));

/** One tap on the attendance card. */
const tapped = new Schema({ student: Ref, at: Date, how: { type: String, enum: ["offline", "online"] } }, noId);
export const LiveSession = model<T.LiveSessionDoc>("LiveSession", new Schema({
  batch: ref("Batch"), teacher: ref("User"), title: str("Live class"),
  status: { type: String, enum: ["live", "ended"], default: "live" },
  startedAt: { type: Date, default: Date.now }, endedAt: { type: Date, default: null },
  lastActivityAt: { type: Date, default: Date.now }, endReason: str(), emptyAt: Date,
  attendance: [new Schema({ student: ref("User"), joinedAt: { type: Date, default: Date.now }, name: String }, noId)], open: Boolean,
  meetingProvider: { type: String, enum: ["citadel", "google-meet"], default: "citadel" },
  direct: Boolean,
  streamAnnouncementId: { type: Ref, ref: "Announcement", default: null },
  conferenceRecordName: str(),
  meetJoins: [new Schema({
    student: ref("User"),
    requestedAt: { type: Date, default: Date.now },
    redirectedAt: { type: Date, default: null },
    status: { type: String, enum: ["requested", "redirected", "verified_joined", "verified_left"], default: "requested" },
    verifiedJoinedAt: { type: Date, default: null },
    verifiedLeftAt: { type: Date, default: null },
    participantName: str(),
    source: str("google-meet"),
  }, noId)],
  lab: { type: new Schema({ key: String, lang: String, task: str(), openedAt: Date, by: String }, noId), default: null }, signalAt: Date, signals: Number,
  roll: { type: new Schema({ key: String, by: Ref, openedAt: Date, closedAt: { type: Date, default: null }, until: Date, marks: [tapped], shut: [Ref] }, noId) }, rollDue: Date,
}, timestamps));
export const Meeting = model<T.MeetingDoc>("Meeting", new Schema({
  code: { type: String, required: true }, title: { type: String, required: true }, teacherId: ref("User"), by: ref("User"),
  at: { type: Date, default: null }, large: { type: Boolean, default: false }, closedAt: { type: Date, default: null },
}, timestamps), "meetings");
export const AutoRoll = model<T.AutoRollDoc>("AutoRoll", new Schema({
  _id: String, batch: ref("Batch"), status: { type: String, enum: ["waiting", "open", "done", "off"], default: "waiting" }, at: Date, session: { type: Ref, default: null },
  key: str(), openedAt: Date, marks: [tapped], shut: [Ref], claimedAt: Date,
}), "autorolls");
export const LiveMessage = model<T.LiveMessageDoc>("LiveMessage", new Schema({ _id: String, by: ref("User"), name: str(), staff: Boolean, text: str(), at: Date }), "livemessages");

export const LiveSignal = model<Omit<Signal, "at"> & { _id: string; at: Date }>("LiveSignal", new Schema({ _id: String, from: String, to: String, kind: String, sdp: str(), at: Date, re: String, name: String, staff: Boolean }), "livesignals");

export const LiveActivity = model<T.LiveActivityDoc>("LiveActivity", new Schema({
  session: ref("LiveSession"), batch: ref("Batch"),
  type: { type: String, enum: ["mcq", "practical"], required: true }, language: str("python"),
  question: { type: String, required: true }, options: [option], correctAnswer: str(),
  starterCode: str(), testCases: [new Schema({ input: str(), output: str(), isSample: { type: Boolean, default: true } }, noId)],
  explanation: str(), marks: num(1), status: { type: String, enum: ["open", "closed"], default: "open" },
  openedAt: { type: Date, default: Date.now }, closedAt: { type: Date, default: null },
}, timestamps));

export const LiveResponse = model<T.LiveResponseDoc>("LiveResponse", new Schema({
  activity: ref("LiveActivity"), session: ref("LiveSession"), batch: ref("Batch"), student: ref("User"),
  selectedOption: str(), changeCount: num(),
  answerHistory: [new Schema({ from: String, to: String, changedAt: Date })],
  submittedCode: str(), testResults: [testResult], isCorrect: { type: Boolean, default: false },
  marksEarned: num(), aiFeedback: str(), timeTakenMs: num(), submittedAt: { type: Date, default: Date.now },
  pendingReview: Boolean, // new
  open: Boolean,
}, timestamps));

/** What hangs on an announcement, whether it is out already or still waits. */
const attached = () => ({
  files: { type: [new Schema({ id: { type: String, required: true }, kind: { type: String, enum: ["photo", "pdf", "doc"] }, name: str(), title: String, bytes: num(), width: Number, height: Number }, noId)], default: undefined },
  links: { type: [new Schema({ label: str(), url: { type: String, required: true } }, noId)], default: undefined },
});
export const Announcement = model<T.AnnouncementDoc>("Announcement", new Schema({
  title: { type: String, required: true, maxlength: 200 }, message: { type: String, required: true },
  targetRole: { type: String, enum: ["all", "teacher", "student"], default: "all" },
  createdBy: ref("User"), batchId: ref("Batch", false),
  kind: { type: String, enum: NEWS_KIND_IDS }, // new
  liveMeta: {
    type: new Schema({
      sessionId: { type: Ref, ref: "LiveSession" },
      status: { type: String, enum: ["live", "ended"], default: "live" },
      timeLabel: str(),
    }, noId),
    default: null,
  },
  mentions, ...attached(),
}, timestamps));
export const PlannedPost = model<T.PlannedPostDoc>("PlannedPost", new Schema({
  batch: ref("Batch"), by: ref("User"), kind: { type: String, enum: NEWS_KIND_IDS }, message: { type: String, required: true }, mentions, told: String, ...attached(),
  at: { type: Date, required: true }, status: { type: String, enum: ["scheduled", "sending", "published", "cancelled"], default: "scheduled" }, claimedAt: Date, publishedAt: Date, cancelledAt: Date, why: String,
}, timestamps).index({ status: 1, at: 1 }).index({ batch: 1, status: 1, at: 1 }), "plannedposts");

export const Certificate = model<T.CertificateDoc>("Certificate", new Schema({
  certificateId: { type: String, required: true, uppercase: true, trim: true },
  studentName: { type: String, required: true }, courseName: { type: String, required: true },
  issueDate: { type: Date, default: Date.now }, duration: str(), grade: str(),
  instituteName: str("The Prime Step"), remarks: str(),
  status: { type: String, enum: ["valid", "revoked"], default: "valid" },
  issuedBy: { type: Ref, ref: "User", default: null },
}, timestamps));

export const CallbackRequest = model<T.CallbackDoc>("CallbackRequest", new Schema({
  name: { type: String, required: true }, classOrSchool: { type: String, required: true },
  contactNumber: { type: String, required: true }, address: str(), message: str(),
  status: { type: String, enum: ["pending", "contacted", "resolved"], default: "pending" }, adminNotes: str(),
  // For a company, `classOrSchool` is the company and `name` is the person to call. Older rows have none of these and are students.
  kind: { type: String, enum: ["student", "company"] }, email: String, roles: String, openings: Number, addedBy: String,
}, timestamps));

/** Read-only here for now. See docs/NOTES_MODULE_PLAN.md. */
export const ClassroomNote = model<T.NoteDoc>("ClassroomNote", new Schema({
  batch: ref("Batch"), teacher: ref("User"), date: Date, title: String, summary: String,
  keyPoints: [String], codeExamples: [new Schema({ title: String, language: String, code: String, explanation: String }, noId)],
  quickRevision: [String], status: String, isPublished: Boolean,
}, timestamps));

/* ---- Collections owned by this app ---- */
export const Classwork = model<T.ClassworkDoc>("Classwork", new Schema({
  batch: ref("Batch"), createdBy: ref("User"),
  type: { type: String, enum: ["assignment", "material"], required: true },
  title: { type: String, required: true }, instructions: str(), topic: str(), links: [link],
  points: { type: Number, default: null }, dueAt: { type: Date, default: null },
  allowLate: { type: Boolean, default: true },
  status: { type: String, enum: ["draft", "published"], default: "published" },
  code: { type: new Schema({ lang: String, starter: str(), solution: str(), tests: [new Schema({ input: str(), output: str(), hidden: Boolean }, { _id: false })] }, { _id: false }) },
  practice: { type: [String], default: undefined },
  courseId: { type: Ref, ref: "Course", default: null },
  notebook: { type: new Schema({ topics: [String], criteria: [String], templateId: str(), theme: str("classic") }, noId), default: null },
}, timestamps), "classwork");

export const Submission = model<T.SubmissionDoc>("Submission", new Schema({
  classwork: ref("Classwork"), batch: ref("Batch"), student: ref("User"), text: str(), notebookHtml: str(), paper: str(), links: [link],
  status: { type: String, enum: ["draft", "turned_in", "returned"], default: "draft" },
  turnedInAt: { type: Date, default: null }, late: { type: Boolean, default: false },
  grade: { type: Number, default: null }, feedback: str(), returnedAt: { type: Date, default: null },
  check: { type: new Schema({ rows: [new Schema({ pass: Boolean, hidden: Boolean, input: str(), expected: str(), got: str(), err: str(), ended: String, worth: Number }, { _id: false })], passed: Number, total: Number, marks: { type: Number, default: null }, at: Date }, { _id: false }) },
  aiReview: { type: new Schema({ marks: num(), maxMarks: num(), summary: str(), strengths: [String], improvements: [String], criteriaScores: [new Schema({ name: str(), score: num(), max: num(), note: str() }, noId)], at: Date }, noId), default: null }, noLook: Boolean,
  auto: Boolean,
}, timestamps), "classworksubmissions");

export const Comment = model<T.CommentDoc>("Comment", new Schema({
  batch: ref("Batch"), parent: { type: Ref, required: true }, author: ref("User"),
  text: { type: String, required: true, maxlength: 2000 }, mentions, privateFor: { type: Ref, ref: "User", default: null },
}, timestamps), "classcomments");

export const ProjectIdea = model<T.ProjectIdeaDoc>("ProjectIdea", new Schema({
  author: ref("User"), subject: { type: String, required: true }, title: { type: String, required: true }, summary: str(), level: num(1), days: num(3), steps: [String], skills: [String],
  links: [new Schema({ label: str(), url: str() }, noId)], published: { type: Boolean, default: false },
}, timestamps), "projectideas");
export const ProjectBuild = model<T.ProjectBuildDoc>("ProjectBuild", new Schema({ _id: String, idea: Ref, user: Ref, done: [Number], link: str(), doneAt: { type: Date, default: null }, at: Date }), "projectbuilds");
export const ProjectSection = model<T.ProjectSectionDoc>("ProjectSection", new Schema({
  name: { type: String, required: true, trim: true },
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  subtitle: str(),
  badge: str(),
  accent: { type: String, enum: ["indigo", "teal", "violet", "amber", "rose", "sky"], default: "indigo" },
  tags: [String],
  subjects: [String],
  ctaUrl: str(),
  order: num(0),
  published: { type: Boolean, default: true },
  author: { type: Ref, ref: "User", default: null },
  createdByEmail: { type: String, default: "satyamranatc@gmail.com" },
}, timestamps), "projectsections");

export const Course = model<T.CourseDoc>("Course", new Schema({
  author: ref("User"), topic: { type: String, required: true }, title: { type: String, required: true }, summary: str(), level: num(1), art: str(), learn: [String], published: { type: Boolean, default: false }, /** Students were told once. */ told: { type: Boolean, default: false },
  lessons: [new Schema({ id: String, section: str(), title: str(), video: str(), seconds: num(), notes: str(), links: [new Schema({ label: str(), url: str() }, noId)] }, { _id: false, id: false })],
}, timestamps), "videocourses");
export const CourseProgress = model<T.CourseProgressDoc>("CourseProgress", new Schema({ _id: String, course: Ref, user: Ref, done: [String], last: str(), place: num(), doneAt: { type: Date, default: null }, at: Date }), "videocourseprogress");

/* Community. `likes`, `saves` and `reports` hold user ids, so one atomic $addToSet can never count anyone twice. */
export const Post = model<T.PostDoc>("CommunityPost", new Schema({
  author: ref("User"), kind: { type: String, enum: ["talk", "built", "found", "help", "win", "placement", "pick", "reflection"], default: "talk" }, text: { ...str(), maxlength: 1000 }, mentions, code: { ...str(), maxlength: 4000 }, tags: [String],
  image: { type: new Schema({ id: Ref, width: Number, height: Number, cloud: Boolean, /** Seconds. Set when it is a video, and then the picture is its first moment. */ video: Number }, noId), default: null },
  images: { type: [new Schema({ id: Ref, width: Number, height: Number, cloud: Boolean }, noId)], default: undefined },
  likes: [Ref], saves: [Ref], reports: [Ref], replies: num(), group: { type: Ref, default: null }, checkedAt: Date,
  placement: { type: new Schema({ company: str(), subject: str(), link: str() }, noId), default: null },
  pick: { type: new Schema({ type: { type: String, enum: PICKS }, title: str(), link: str(), why: str() }, noId), default: null },
  reflection: {
    type: new Schema({
      title: str(),
      domain: { type: String, enum: REFLECTION_DOMAINS },
      label: { type: String, enum: ATTRIBUTION_LABELS },
      sourceTitle: str(),
      sourceType: str(),
      sourcePostId: str(),
      sourceLink: str(),
      connection: str(),
      question: str(),
    }, noId),
    default: null,
  },
  repost: { type: Ref, default: undefined }, plain: { type: Boolean, default: undefined }, reposts: { type: Number, default: undefined }, quiet: { type: Boolean, default: undefined },
}, timestamps), "communityposts");

/** Admin settings for Aethria's "Ideas Worth Thinking About" intellectual reflections. */
export const ReflectionConfig = model<T.ReflectionConfigDoc>("ReflectionConfig", new Schema({
  _id: String,
  enabled: { type: Boolean, default: true },
  maxPerDay: { type: Number, default: 1 },
  minGapHours: { type: Number, default: 18 },
  moderationMode: { type: Boolean, default: false },
  enabledDomains: { type: [String], default: [...REFLECTION_DOMAINS] },
  updatedBy: { type: Ref, default: null },
}, timestamps), "reflectionconfig");

/** Audit trail, duplicate guard, and moderation preview queue for Aethria's intellectual reflections. */
export const ReflectionRun = model<T.ReflectionRunDoc>("ReflectionRun", new Schema({
  status: { type: String, enum: ["published", "pending", "rejected", "failed", "disabled"], required: true },
  sourcePostId: { type: Ref, default: null },
  sourceTitle: str(),
  sourceType: str(),
  sourceAuthorId: { type: Ref, default: null },
  sourceLink: str(),
  domain: { type: String, enum: REFLECTION_DOMAINS, required: true },
  label: { type: String, enum: ATTRIBUTION_LABELS, default: "Original Reflection" },
  title: str(),
  reflection: str(),
  connection: str(),
  question: str(),
  tags: [String],
  postId: { type: Ref, default: null },
  validationIssues: [String],
  error: str(),
  triggeredBy: { type: String, enum: ["schedule", "admin"], default: "schedule" },
  publishedAt: { type: Date, default: null },
}, timestamps), "reflectionruns");

/** Manager/Architect academic intervention log per student to track outreach and follow-up outcomes. */
export const AcademicIntervention = model<T.AcademicInterventionDoc>("AcademicIntervention", new Schema({
  studentId: ref("User"),
  batchId: { type: Ref, default: null },
  category: { type: String, enum: ["attendance", "academics", "assignments", "engagement", "mentoring"], default: "academics" },
  status: { type: String, enum: ["open", "in_progress", "resolved"], default: "open" },
  note: { type: String, required: true, trim: true, maxlength: 1000 },
  outcome: { ...str(), maxlength: 600 },
  createdBy: ref("User"),
  createdByName: str(),
  resolvedAt: { type: Date, default: null },
}, timestamps), "academicinterventions");
/** Kept apart from the exams, which the original site shares. */
export const ExamNote = model<T.ExamNoteDoc>("ExamNote", new Schema({ exam: ref("Exam"), from: ref("User"), fromName: str(), text: { type: String, required: true, maxlength: 850 }, to: [Ref], at: Date }), "examnotes");

/** A teacher's 24-hour classroom praise for a student, displayed in the Home spotlight with Aethria cheering. */
export const StudentPraise = model<T.StudentPraiseDoc>(
  "StudentPraise",
  new Schema(
    {
      batch: ref("Batch"),
      student: ref("User"),
      teacher: ref("User"),
      comment: { ...str(), maxlength: 240 },
      manualOrder: { type: Number, default: null },
      likes: { type: [Ref], default: [] },
      cheers: {
        type: [
          new Schema(
            {
              from: ref("User"),
              text: { type: String, required: true, maxlength: 140 },
              at: { type: Date, default: Date.now },
            },
            noId,
          ),
        ],
        default: [],
      },
      expiresAt: { type: Date, required: true },
    },
    timestamps,
  )
    .index({ expiresAt: 1 })
    .index({ batch: 1, expiresAt: -1 })
    .index({ student: 1, expiresAt: -1 }),
  "studentpraises",
);
/** Another app sharing this database saves its own kind of post here, with `content` in place of `text`. Every list of posts asks for this, so only ours are read. */
export const OUR_POST = { text: { $type: "string" as const }, plain: { $ne: true } };
/** The same, with reposts that have no words of their own. Only the feed shows those: nobody wrote anything, so nothing else counts them as a post. */
export const FEED_POST = { text: OUR_POST.text };
/** Leaves out what was added as part of a long list, so forty recommendations at once never bury what people wrote. */
export const NOT_QUIET = { quiet: { $ne: true } };
export const Reply = model<T.ReplyDoc>("CommunityReply", new Schema({
  post: ref("CommunityPost"), author: ref("User"), text: { type: String, required: true, maxlength: 600 }, mentions, reports: [Ref],
  under: { type: Ref, default: undefined }, whom: { type: Ref, default: undefined }, /** By person, so one update can never give anyone two. */ reacts: { type: Schema.Types.Mixed, default: undefined },
}, timestamps), "communityreplies");
/** Photos are small JPEGs made in the browser. Kept apart from posts so reading a feed never loads them. */
export const PostImage = model<T.PostImageDoc>("CommunityImage", new Schema({ owner: ref("User"), /** Missing once the photo is on Cloudinary. */ data: Buffer, cloud: { type: Boolean, default: false }, video: Boolean, /** Sent, but not posted yet. */ waiting: Boolean }, timestamps), "communityimages");
/** Photos and PDFs on class announcements. Kept apart from the shared announcements, so opening a class never loads them. */
export const ClassFile = model<T.ClassFileDoc>("ClassFile", new Schema({ batch: ref("Batch"), owner: ref("User"), kind: { type: String, enum: ["photo", "pdf", "doc"], required: true }, name: str(), bytes: num(), width: Number, height: Number, cloud: { type: Boolean, default: false }, posted: { type: Boolean, default: false }, classes: { type: [Schema.Types.ObjectId], default: undefined }, data: Buffer }, timestamps).index({ posted: 1, createdAt: 1 }), "classfiles");
/** Announcements for every student, and their photos. Apart from the announcements of a class, which the original site also reads. */
export const Bulletin = model<T.BulletinDoc>("Bulletin", new Schema({
  kind: { type: String, enum: BULLETIN_KIND_IDS, default: "news" }, title: { type: String, required: true, maxlength: TITLE_MAX }, message: { ...str(), maxlength: MESSAGE_MAX }, links: [link], photos: [new Schema({ id: { type: String, required: true }, width: num(), height: num() }, noId)],
  from: { type: Date, required: true }, until: { type: Date, required: true }, by: ref("User", false), read: [Ref],
}, timestamps), "bulletins");
export const BulletinPhoto = model<T.BulletinPhotoDoc>("BulletinPhoto", new Schema({ owner: ref("User", false), bytes: num(), width: num(), height: num(), cloud: { type: Boolean, default: false }, posted: { type: Boolean, default: false }, data: Buffer }, timestamps), "bulletinphotos");
/** Complaints, suggestions and feedback from students. */
export const Letter = model<T.LetterDoc>("Letter", new Schema({
  by: ref("User"), kind: { type: String, enum: LETTER_KIND_IDS, required: true }, topic: { type: String, enum: LETTER_TOPIC_IDS, required: true }, title: { type: String, required: true, maxlength: LETTER_TITLE }, text: { type: String, required: true, maxlength: LETTER_TEXT }, state: { type: String, enum: LETTER_STATES, default: "sent" },
  steps: [new Schema({ by: ref("User", false), office: { type: Boolean, required: true }, text: { ...str(), maxlength: ANSWER_TEXT }, to: { type: String, enum: LETTER_STATES }, at: { type: Date, required: true } }, noId)], note: { ...str(), maxlength: NOTE_TEXT },
  waits: { type: Boolean, default: false }, news: { type: Boolean, default: false }, answeredAt: Date, doneAt: Date, lastAt: { type: Date, required: true },
}, timestamps), "letters");
export const Group = model<T.GroupDoc>("CommunityGroup", new Schema({ name: { type: String, required: true, trim: true, maxlength: 40 }, about: { ...str(), maxlength: 200 }, owner: ref("User"), members: [Ref] }, timestamps), "communitygroups");
/** _id is the user's id. A separate collection, so the shared users collection stays as the original site knows it. */
export const Member = model<T.MemberDoc>("CommunityMember", new Schema({
  _id: Ref, bio: { ...str(), maxlength: 160 }, link: str(), picks: { type: new Schema({ title: str(), about: str() }, noId), default: undefined }, socials: { type: new Schema({ github: str(), linkedin: str(), x: str(), instagram: str() }, noId), default: undefined }, following: [Ref], paused: { type: Boolean, default: false }, removed: { type: Boolean, default: false }, emailMuted: { type: Boolean, default: false }, noBattles: { type: Boolean, default: undefined }, call: { type: String, enum: ["sir", "maam", "name"], default: undefined }, strikes: [Date], triedAt: Date, seenAt: Date, classSeen: { type: Map, of: Date, default: undefined },
}, timestamps), "communitymembers");
export const Notice = model<T.NoticeDoc>("CommunityNotice", new Schema({
  to: ref("User"), from: ref("User"), kind: { type: String, enum: ["like", "reply", "follow", "repost", "react", "mention", "praise", "praise_like", "praise_cheer"], required: true }, post: { type: Ref, default: null }, at: { type: Date, required: true }, /** What a reply said, so the person reads it without opening the post. */ text: str(),
}), "communitynotices");

/* Private messages. Only the two people in a chat are ever sent its messages. Teachers see a message only when one of the two reports it. */
export const Chat = model<T.ChatDoc>("Chat", new Schema({
  _id: String, people: [Ref], startedBy: ref("User"), open: { type: Boolean, default: false }, asks: num(),
  last: { type: new Schema({ text: String, from: Ref, at: Date }, noId), default: null }, unread: { type: Schema.Types.Mixed, default: {} }, cleared: { type: Schema.Types.Mixed, default: {} }, gone: [String],
}, { ...timestamps, minimize: false }), "communitychats");
const chatImage = { type: new Schema({ id: Ref, width: Number, height: Number }, noId), default: undefined };
export const ChatMessage = model<T.ChatMessageDoc>("ChatMessage", new Schema({ chat: { type: String, required: true }, from: ref("User"), text: { ...str(), maxlength: 1000 }, mentions, image: chatImage, gone: Boolean }, timestamps), "communitychatmessages");
/** Photos in private messages. Never in with the community's, which every member may open. */
export const ChatPhoto = model<T.ChatPhotoDoc>("ChatPhoto", new Schema({ chat: { type: String, required: true }, /** Missing once the photo is on Cloudinary. */ data: Buffer, cloud: { type: Boolean, default: false } }, timestamps), "communitychatphotos");
/** What Aethria has already written to someone about: `exam:<attempt>` or `course:<course>:<person>`. Never the words. */
export const AethriaNote = model<{ _id: string; user: T.Id; about: string; at: Date }>("AethriaNote", new Schema({ _id: String, user: Ref, about: String, at: Date }), "aethrianotes");
/** _id is "who blocked:who is blocked", so blocking twice is one row. */
export const Block = model<T.BlockDoc>("Block", new Schema({ _id: String, by: ref("User"), who: ref("User") }, timestamps), "communityblocks");
export const ChatReport = model<T.ChatReportDoc>("ChatReport", new Schema({ _id: String, by: ref("User"), author: ref("User"), text: str(), image: chatImage, before: [new Schema({ mine: Boolean, text: String, image: chatImage }, noId)], sentAt: Date }, timestamps), "communitychatreports");

/** Someone asked for their account to be deleted. _id is the person. The office finishes it, and this goes with everything else. */
export const DeletionRequest = model<T.DeletionRequestDoc>("DeletionRequest", new Schema({ _id: Ref, at: { type: Date, default: Date.now } }), "deletionrequests");
/** An invitation to teach or to help run the place. The secret half of its link is never stored: see server/staff-invite.ts. */
export const StaffInvite = model<T.StaffInviteDoc>("StaffInvite", new Schema({ role: { type: String, enum: ["teacher", "management", "management_plus"], required: true }, email: str(), name: str(), by: ref("User"), byName: str(), endsAt: { type: Date, required: true }, usedBy: { type: Ref, default: null }, usedAt: { type: Date, default: null } }), "staffinvites");
/** Phones signed in to the app. Only a hash is stored, so a copy of the database can't sign in as anyone. */
export const AppSession = model<{ _id: string; user: T.Id; verified: boolean; kind: "code" | "token" | "sheet"; challenge: string; expiresAt: Date }>("AppSession", new Schema({
  _id: String, user: ref("User"), verified: Boolean, kind: String, challenge: String, expiresAt: Date,
}, timestamps), "appsessions");
/** _id is the address Expo gave this phone. `session` is the sign-in it belongs to, so signing out stops its notifications. `receipt` is asked about before the next one is sent. */
export const Browser = model<T.BrowserDoc>("Browser", new Schema({ _id: String, user: ref("User"), p256dh: String, auth: String, seenAt: Date }), "appbrowsers");
export const Device = model<T.DeviceDoc>("Device", new Schema({ _id: String, user: ref("User"), session: String, receipt: { type: String, default: "" }, seenAt: Date }), "appdevices");
/** Who pressed Start in our Telegram bot, what the office sent, and how much of each month ("2026-12") is used. */
export const TelegramLink = model<T.TelegramLinkDoc>("TelegramLink", new Schema({ _id: Ref, chat: String, at: Date }), "telegramlinks");
export const YouTubeLink = model<T.YouTubeLinkDoc>("YouTubeLink", new Schema({ _id: String, key: String, channel: String, title: String, at: Date }), "youtubelinks");
export const CallNumber = model<T.CallNumberDoc>("CallNumber", new Schema({ _id: Ref, number: String, at: Date }), "callnumbers");
export const TelegramSend = model<T.TelegramSendDoc>("TelegramSend", new Schema({ by: Ref, name: String, to: String, text: String, people: num(), sent: num(), done: { type: Boolean, default: false }, at: Date }), "telegramsends");
export const TelegramUse = model<{ _id: string; used: number }>("TelegramUse", new Schema({ _id: String, used: num() }), "telegramuse");
export const RateLimit = model<{ _id: string; count: number; expiresAt: Date }>("RateLimit", new Schema({
  _id: String, count: num(), expiresAt: Date,
}), "ratelimits");

/** Tech news Aethria chose. `_id` is the address of the story. `notes` is what the source wrote, kept only to write from, and never shown. */
export const News = model<T.NewsDoc>("News", new Schema({ _id: String, domain: String, title: str(), summary: str(), why: str(), from: str(), official: Boolean, also: [new Schema({ from: String, url: String }, noId)], notes: str(), at: Date, found: Date, posted: { type: Boolean, default: false } }), "technews");
/** What the AI said about one exact piece of work, so the same work is never paid for twice. */
export const AiAnswer = model<{ _id: string; value: unknown; until: Date }>("AiAnswer", new Schema({ _id: String, value: Schema.Types.Mixed, until: Date }), "aianswers");
export const AiUse = model<{ _id: string; day: string; job: string; calls: number; saved: number; input: number; cached: number; output: number }>("AiUse", new Schema({ _id: String, day: String, job: String, calls: num(), saved: num(), input: num(), cached: num(), output: num() }), "aiuse");

/** Written by AI after an exam and kept for good, one per attempt. */
export const Feedback = model<T.FeedbackDoc>("ExamFeedback", new Schema({
  student: ref("User"), exam: ref("Exam"), subject: str(), status: { type: String, enum: ["working", "ready", "failed", "busy"] },
  startedAt: Date, tries: num(), content: { type: Schema.Types.Mixed, default: null }, withAnswers: { type: Boolean, default: false }, basis: str(), readyAt: Date,
}), "examfeedback");
