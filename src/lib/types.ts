import type { NewsKind } from "./announcement";
import type { BulletinKind, BulletinPhoto } from "./bulletins";
import type { LetterKind, LetterState, LetterTopic } from "./letters";
import type { Mention } from "./mentions";
import type { PostFile } from "./post-files";
import type { PickMeta } from "./picks";
import type { AttributionLabel, ReflectionDomain, ReflectionMeta } from "./reflections";
import type { BattleKind, Tally } from "./battle";
import type { Part } from "./design/compare";
import type { CheckRow, CodeTask } from "./checks";
import type { Review } from "./review";
import type { Here, Mark, SessionKind, Slot } from "./attendance";
import type { Focus, InterviewReport, Lang, ResumeReport, Turn, Voice } from "./career";
import type { Types } from "mongoose";
import type { Place } from "./speaking/rules";
import type { PermissionOverrides, Role } from "./rbac";
import type { NotebookAiReview, NotebookConfig, NotebookTheme } from "./notebook-templates";

export type Id = Types.ObjectId;
export type AnyId = Id | string;
export type { Role };

export interface UserDoc {
  _id: Id; name: string; email: string; auth0Id?: string; externalId?: string;
  role: Role | null; isApproved: boolean; /** When this email was given a staff account: Educator, Management or ManagementPlus. It opens only once the email is confirmed. */ addedAsTeacher?: Date; permissions?: PermissionOverrides; class: string; rollNumber: string;
  profileImage: string; photo?: string; photoHidden?: boolean; photoCustom?: boolean; enrolledSubjects: string[]; createdAt: Date;
}

export interface Lecture {
  _id: Id; title: string; description: string; youtubeUrl: string; notesUrl: string;
  moduleTitle: string; date: Date; tags: string[]; order: number; createdAt: Date;
}
export interface Evaluation {
  score: number; maxScore: number; percentage: number; grade: string; summary: string;
  partScores: { partTitle: string; score: number; maxScore: number; remarks: string }[];
  strengths: string[]; improvements: string[]; evaluatedAt: Date;
}
export interface SyllabusSubmission {
  assignmentCode: string; answerText: string; link: string; notes: string;
  status: "pending" | "graded"; evaluation: Evaluation | null; submittedAt: Date;
}
export interface StudentProgress {
  _id?: Id; studentId: Id; completedSteps: string[]; completedLectures: Id[];
  completedAssignments: string[]; completedAssignmentTasks: string[];
  assignmentSubmissions: SyllabusSubmission[]; lastUpdated: Date;
}
export interface GoogleMeetSpaceConfig {
  provider: "google-meet";
  spaceName: string;
  meetingCode?: string;
  meetingUri?: string;
  connectedBy?: Id | null;
  configuredAt?: Date | null;
  lastCheckedAt?: Date | null;
}
export interface GoogleMeetAuthDoc {
  _id: Id;
  googleEmail: string;
  accessTokenEnc: string;
  refreshTokenEnc: string;
  expiresAt: Date | null;
  scope: string;
  connectedAt: Date;
  updatedAt?: Date;
}
export interface BatchDoc {
  _id: Id; name: string; code: string; teacherId: Id; subjectId?: Id; students: Id[];
  lectures: Lecture[]; studentProgress: StudentProgress[]; createdAt: Date;
  /* added by this app */
  section?: string; room?: string; description?: string; archivedAt?: Date | null;
  studentsCanComment?: boolean;
  slots?: Slot[]; /** Attendance takes itself, unless the teacher turned that off. */ autoRoll?: boolean;
  googleMeet?: GoogleMeetSpaceConfig | null;
}

export interface SyllabusAssignment {
  _id?: Id; code: string; title: string; topics: string;
  level: "Beginner" | "Intermediate" | "Advanced"; objective: string;
  parts: { title: string; tasks: string[] }[]; guidelines: string[];
  bonusChallenge: string; learningGoal: string; order: number;
}
export interface SubjectModule { _id: Id; title: string; description: string; order: number; roadmapSteps: string[] }
export interface SubjectDoc {
  _id: Id; name: string; class: string; createdBy: Id; modules: SubjectModule[];
  assignments: SyllabusAssignment[];
}

/** A class's day-by-day syllabus. _id is the class's id. */
export interface PlanDayDoc {
  _id: Id; order: number; part: string; title: string; goal: string; points: string[]; practice: string; note: string; link: string;
  state: "todo" | "now" | "done"; startedAt: Date | null; doneAt: Date | null; clear: Id[]; stuck: Id[];
  /** Recordings of this class on YouTube. Missing on syllabuses from before they existed. */ videos?: RecordingDoc[];
}
export interface RecordingDoc { _id: Id; video: string; name: string; at: Date }
/** How much of one recording one student has played. `_id` is "class:recording:student". `seen` has the ten-second pieces that really played. */
export interface WatchDoc { _id: string; user: Id; seen: number[]; length: number; place: number; percent: number; at: Date }
export interface ClassPlanDoc { _id: Id; key: string; name: string; days: PlanDayDoc[] }

/** `_id` starts with the owner's id, so the built-in index finds one person's work and no new one is needed. */
export interface LabDoc { _id: string; title: string; lang: string; files: { name: string; content: string }[]; task: string; seconds: number; runs: number; /** What the last run in a live class printed. */ out?: string; /** The writer's own clock at that version, in a live class. */ rev?: number; /** The last practice check, for that version of the code. */ review?: Review | null; /** Only a meeting guest's: when the database lets it go. */ goneAt?: Date; createdAt: Date; updatedAt: Date }
/** A resume's words and what was said about it. The file itself is never kept. `_id` starts with the owner's id. */
export interface ResumeDoc { _id: string; file: string; role: string; job: string; text: string; report: ResumeReport; createdAt: Date }
/** One practice interview. `about` is the resume it asks from, kept only until it ends. `_id` starts with the owner's id. */
export interface InterviewDoc {
  _id: string; role: string; focus: Focus; level: string; lang?: Lang; length: number; voice: Voice; name: string; about: string; resume: string; /** "left" is incomplete: they closed it, went back, or ended it early. */ status: "active" | "done" | "left";
  turns: Turn[]; report: InterviewReport | null; createdAt: Date; finishedAt: Date | null;
}
/** One person's coding on one day. `_id` is "person:yyyy-mm-dd". */
export interface LabDayDoc { _id: string; seconds: number; runs: number; ok: number; lines: number; langs: Record<string, number>; at: Date }

/** One person's note reading on one day. `_id` is "person:yyyy-mm-dd" and `pages` has the seconds for each page. */
export interface ReadDayDoc { _id: string; seconds: number; pages: Record<string, number>; at: Date }

/** One person's work on one workbook question in one language. `_id` is "person:question:language". */
/** One person's page for one design. `_id` is "person:design". The best points stay, whatever is tried later. */
export interface DesignDoc { _id: string; user: Id; task: string; html: string; css: string; best: number; tries: number; solvedAt: Date | null; last: { points: number; parts: { part: Part; got: number; of: number }[]; found: string[] } | null; review: DesignReview | null; at: Date }
/** What the AI said about the code, after the points were measured. */
export interface DesignReview { good: string[]; fix: { file: "html" | "css"; line: number | null; text: string } | null; next: string }
export interface SolveDoc { _id: string; user: Id; problem: string; lang: string; code: string; tries: number; best: number; total: number; solvedAt: Date | null; at: Date }
/** Two people solving the same questions. `a` sent the challenge. `rev` moves with every change, so an open page can ask "anything new?" cheaply. */
export interface BattleDoc { _id: Id; a: Id; /** Empty while a challenge is open to everyone. */ b: Id | null; /** Missing on battles from before there were kinds: those are "logic". */ kind?: BattleKind; /** What the challenger chose, and the questions it may come from. Missing when it is a surprise. */ about?: { name: string; one: boolean; pool: string[] } | null; /** Which group an open challenge is for. */ learner?: boolean; state: "asked" | "on" | "over" | "no"; count: number; minutes: number; items: string[]; am: Tally[]; bm: Tally[]; askUntil: Date; startsAt: Date | null; endsAt: Date | null; winner: Id | null; quit: Id | null; rev: number; /** When the database clears it away. */ goneAt: Date; createdAt: Date }
/** _id is the person. The database forgets it by itself soon after they leave. */
/** Something staff did that changes what another person can see or keep. */
export interface DeedDoc { _id: Id; by: Id; name: string; did: string; at: Date }
/** One kind of failure on the server, counted instead of repeated. The id is what an error page shows as its reference. */
export interface FaultDoc { _id: string; place: string; message: string; count: number; first: Date; last: Date }
/** Who is here and on which page, for The Architect. The id is the person. Forgotten an hour after they leave. */
export interface PresenceDoc { _id: string; path: string; at: Date; since: Date }
export interface OnlineDoc { _id: string; learner: boolean; at: Date }
/** `best` is the share of the checks that passed, out of 100. `tries` stops counting once it is solved. */
export interface DataLabDoc { _id: string; user: Id; track: string; task: string; code: string; best: number; tries: number; solvedAt: Date | null; review?: Review | null; at: Date }

/** How far one person is in the two speaking courses. `_id` is the person. Keys are "english_hello". */
export interface SpeakingDoc { _id: string; passed: Record<string, { at: Date; score: number | null }>; at: Record<string, Place & { sum: number; marked: number }>; seen: Date }
/** One talk with the speaking coach. `_id` is "person:when it began", so a person's talks are found in order without an index of their own. */
export interface TalkDoc { _id: string; user: Id; mode: "english" | "explain"; topic: string; lang: string; turns: { said: string; right: string; wrong: string; nicer: string; score: number | null }[]; at: Date }

/** One class's register for one day. `_id` is "class:yyyy-mm-dd", so a class has at most one a day and no new index is needed. */
export interface RegisterDoc { _id: string; held: boolean; kind?: SessionKind; note: string; marks: { student: Id; mark: Mark }[]; by: Id; updatedAt: Date }

export type MonitoringLevel = "off" | "standard" | "strict";
export type AnswerVisibility = "after-submit" | "after-close" | "never";

export interface ExamDoc {
  _id: Id; title: string; teacherId: Id; class: string; subject: string; description: string;
  duration: number; totalMarks: number; passingMarks: number; negativeMarking: number;
  shuffleQuestions: boolean; shuffleOptions: boolean; status: "draft" | "published" | "expired";
  startDate: Date; endDate?: Date | null; questionCount: number;
  difficulty: "easy" | "medium" | "hard" | "mixed"; examType: "classroom" | "open";
  examFormat: "mcq" | "practical" | "mixed"; programmingLanguage: string; batches: Id[];
  modules?: string[];
  expiresAt?: Date | null; createdAt: Date;
  /* added by this app */
  kind?: "exam" | "quiz"; maxAttempts?: number; monitoring?: MonitoringLevel;
  violationLimit?: number; answerVisibility?: AnswerVisibility; /** The teacher opened the results by hand. */ answersOpen?: boolean;
  /** The pass mark as a share, so it stays right while questions are added. Older exams only have the marks. */
  passingPercent?: number;
  selfPractice?: boolean; level?: number; levelLabel?: string;
}

export interface TestCase { input: string; output: string; isSample?: boolean }
export interface QuestionDoc {
  _id: Id; examId: Id; question: string; questionType: "text" | "image" | "code" | "practical";
  imageUrl: string; codeSnippet: string; options: { id: string; text: string }[];
  correctAnswer?: string; testCases: TestCase[]; marks: number; negativeMark: number;
  difficulty: "easy" | "medium" | "hard"; explanation: string; createdAt: Date;
}

export interface TestResult { input: string; expectedOutput: string; actualOutput: string; passed: boolean; error: string | null }
export interface AnswerDoc {
  questionId: Id; selectedAnswer: string | null; submittedCode: string | null;
  testCaseResults: TestResult[]; isCorrect: boolean; marksEarned: number; aiFeedback: string;
  markedForReview: boolean; timeTaken: number;
  /* added by this app */
  needsReview?: boolean; gradedBy?: "auto" | "ai" | "teacher"; /** The AI's marks and the tests didn't agree, so a teacher decides. */ unsure?: boolean;
}
export interface AttemptDoc {
  _id: Id; studentId: Id; examId: Id; answers: AnswerDoc[]; score: number; totalMarks: number;
  percentage: number; correctCount: number; wrongCount: number; skippedCount: number;
  timeTaken: number; status: "in-progress" | "submitted" | "auto-submitted"; violations: number;
  startedAt: Date; submittedAt: Date | null; createdAt: Date;
  /* added by this app */
  attemptNo?: number; extraMinutes?: number; lastSeenAt?: Date; deviceId?: string;
  currentQuestion?: number; submitReason?: string;
  notices?: { _id: Id; text: string; at: Date }[];
}

export interface MonitorEventDoc {
  _id: Id; attemptId: Id; examId: Id; studentId: Id; type: string; at: Date;
  durationMs: number; detail: string;
}

export type MeetJoinStatus = "requested" | "redirected" | "verified_joined" | "verified_left";
export interface MeetJoinRecord {
  student: Id;
  requestedAt: Date;
  redirectedAt?: Date | null;
  status: MeetJoinStatus;
  verifiedJoinedAt?: Date | null;
  verifiedLeftAt?: Date | null;
  participantName?: string;
  source: "google-meet";
}
export interface LiveSessionDoc {
  _id: Id; batch: Id; teacher: Id; title: string; status: "live" | "ended"; startedAt: Date;
  endedAt: Date | null; lastActivityAt: Date; endReason: string; /** When it ends by itself, unless somebody is there before that. Classes from before this was kept have none. */ emptyAt?: Date;
  attendance: { student: Id; joinedAt: Date; /** Only in a meeting, where people may have no account to read it from. */ name?: string }[]; createdAt: Date; updatedAt: Date;
  /** A meeting that anybody with its link may enter. `batch` is then the meeting's id, and nothing in it counts as attendance. */
  open?: boolean;
  meetingProvider?: "citadel" | "google-meet";
  /** The screen goes straight from the teacher's browser to each student's. Decided once, when the class starts, so everybody is on the same road. */
  direct?: boolean;
  streamAnnouncementId?: Id | null;
  conferenceRecordName?: string;
  meetJoins?: MeetJoinRecord[];
  /** A lab the teacher opened for this class. Everyone codes in their own copy, whose program id is `key`. `by` is the person whose copy the class sees. */
  lab?: { key: string; lang: string; task: string; openedAt: Date; by?: string } | null;
  /** The teacher asked who is here. */
  roll?: RollDoc | null; /** When attendance starts by itself. */ rollDue?: Date;
  /** When browsers were last introduced to each other, so the hub knows to look. */
  signalAt?: Date; /** How many introductions were saved. */ signals?: number;
}
/**
 * Asking for attendance in a live class. `marks` are the students who tapped, once each, and nothing they do later changes it.
 * `shut` are the ones the teacher has marked absent or off since asking. They can't mark themselves either, until the teacher asks again.
 */
export interface RollDoc { key: string; by: Id; openedAt: Date; closedAt: Date | null; /** When it closes by itself. Without it, it stays until the teacher stops it. */ until?: Date | null; marks: { student: Id; at: Date; how: Here }[]; shut: Id[] }
/** Attendance that takes itself, one row for each class and day (the same id as its register). `at` is when the next step is due: opening the card while it waits, closing it while it is open. */
export interface AutoRollDoc {
  _id: string; batch: Id; status: "waiting" | "open" | "done" | "off"; at: Date; /** The live class it belongs to. Without one the card is kept here, for a class in the room only. */ session?: Id | null;
  key: string; openedAt?: Date; marks: RollDoc["marks"]; shut: Id[]; claimedAt?: Date;
}
/** Something said in a live class. _id is "session:message", so one class's messages are read without another index. */
export interface LiveMessageDoc { _id: string; by: Id; name: string; staff: boolean; text: string; at: Date }
/** A live class that belongs to no classroom. `code` is its link, and it stays the same however often the meeting is held. */
export interface MeetingDoc {
  _id: Id; code: string; title: string; /** Who runs it. */ teacherId: Id; /** Who made it: they may run it too. */ by: Id;
  /** When it is planned for. Without one it can be started at any time. */ at: Date | null; /** More people than one teacher's internet can carry. */ large: boolean;
  /** Taken away. Its link says so, and nobody can start it again. */ closedAt: Date | null; createdAt: Date; updatedAt: Date;
}
export interface LiveActivityDoc {
  _id: Id; session: Id; batch: Id; type: "mcq" | "practical"; language: string; question: string;
  options: { id: string; text: string }[]; correctAnswer: string; starterCode: string;
  testCases: TestCase[]; explanation: string; marks: number; status: "open" | "closed";
  openedAt: Date; closedAt: Date | null; createdAt: Date;
}
export interface LiveResponseDoc {
  _id: Id; activity: Id; session: Id; batch: Id; student: Id; selectedOption: string;
  changeCount: number; answerHistory: { from: string; to: string; changedAt: Date }[];
  submittedCode: string; testResults: TestResult[]; isCorrect: boolean; marksEarned: number;
  aiFeedback: string; timeTakenMs: number; submittedAt: Date; pendingReview?: boolean;
  /** Given in a meeting, which counts for nobody's points or marks. */ open?: boolean;
}

export interface AnnouncementDoc {
  _id: Id; title: string; message: string; mentions?: Mention[]; targetRole: "all" | "teacher" | "student";
  createdBy: Id; batchId?: Id; createdAt: Date; kind?: NewsKind;
  liveMeta?: { sessionId: Id; status: "live" | "ended"; timeLabel?: string } | null;
  /** Photos, PDFs and other files on it, in the order the teacher put them. */
  files?: PostFile[];
  /** Links on a Resource, each with the name the teacher gave it. */
  links?: LinkItem[];
}
/** An announcement that waits for its time. It gets the same id on the stream. `sending` lasts only while it goes out. */
export interface PlannedPostDoc {
  _id: Id; batch: Id; by: Id; kind?: NewsKind; message: string; mentions?: Mention[]; told?: string; files?: PostFile[]; links?: LinkItem[]; at: Date;
  status: "scheduled" | "sending" | "published" | "cancelled"; claimedAt?: Date; publishedAt?: Date; cancelledAt?: Date; /** Why it was cancelled, when no teacher did it. On a Class Off that went out, what became of the calls. */ why?: string; createdAt: Date;
}
/** One file of a class. `data` is missing once it is on Cloudinary. `posted` is false until its announcement is. */
export interface ClassFileDoc { _id: Id; batch: Id; owner: Id; kind: PostFile["kind"]; name: string; bytes: number; width?: number; height?: number; cloud: boolean; posted: boolean; /** Every class it was posted in. One announcement can go to several, and they share its files. */ classes?: Id[]; data?: Buffer; createdAt: Date }
/** An announcement for every student. It shows on their home page from `from` until `until`, and nothing has to run for that. */
export interface BulletinDoc {
  _id: Id; kind: BulletinKind; title: string; message: string; links: LinkItem[]; photos: BulletinPhoto[]; from: Date; until: Date; /** Gone once the writer's account is. */ by?: Id; /** Who pressed "Got it". */ read: Id[]; createdAt: Date;
}
/** One photo of these. `data` is missing once it is on Cloudinary. `posted` is false until its announcement is saved. */
export interface BulletinPhotoDoc { _id: Id; owner?: Id; bytes: number; width: number; height: number; cloud: boolean; posted: boolean; data?: Buffer; createdAt: Date }
/** A complaint, a suggestion or feedback. Only its student, The Architect and management ever read it. */
export interface LetterDoc {
  _id: Id; by: Id; kind: LetterKind; topic: LetterTopic; title: string; text: string; state: LetterState;
  steps: { by?: Id; office: boolean; text: string; to?: LetterState; at: Date }[]; /** For the office only. Never sent to the student. */ note: string;
  /** The student wrote after the office did. */ waits: boolean; /** The office did something the student hasn't seen yet. */ news: boolean; /** The office's first words. */ answeredAt?: Date; doneAt?: Date; lastAt: Date; createdAt: Date;
}
export interface CertificateDoc {
  _id: Id; certificateId: string; studentName: string; courseName: string; issueDate: Date;
  duration: string; grade: string; instituteName: string; remarks: string;
  status: "valid" | "revoked"; issuedBy: Id | null; createdAt: Date;
}
export interface CallbackDoc {
  _id: Id; name: string; classOrSchool: string; contactNumber: string; address: string;
  message: string; status: "pending" | "contacted" | "resolved"; adminNotes: string; createdAt: Date;
  kind?: "student" | "company"; email?: string; /** What a company is hiring for, and how many. */ roles?: string; openings?: number | null; /** Who in the office wrote it down. Missing when it came from the website. */ addedBy?: string;
}
export interface NoteDoc {
  _id: Id; batch: Id; teacher: Id; date: Date; title: string; summary: string; keyPoints: string[];
  codeExamples: { title: string; language: string; code: string; explanation: string }[];
  quickRevision: string[]; status: string; isPublished: boolean;
}

/* New collections owned by this app */
export interface LinkItem { label: string; url: string }
export interface ClassworkDoc {
  _id: Id; batch: Id; createdBy: Id; type: "assignment" | "material"; title: string;
  instructions: string; topic: string; links: LinkItem[]; points: number | null;
  dueAt: Date | null; allowLate: boolean; status: "draft" | "published"; createdAt: Date;
  /** Set for a coding problem that marks itself. */
  code?: CodeTask | null;
  /** Set for homework picked from Practice: what to solve, such as `logic:ID`, `data:ID` or `design:ID`. */
  practice?: string[];
  /** Set for homework assigned from Courses: students finish all lessons in this course. */
  courseId?: Id | null;
  /** Set for theory/writing notebook assignments with topics, criteria, and paper theme. */
  notebook?: NotebookConfig | null;
}
export interface SubmissionDoc {
  _id: Id; classwork: Id; batch: Id; student: Id; text: string; links: LinkItem[];
  status: "draft" | "turned_in" | "returned"; turnedInAt: Date | null; late: boolean;
  grade: number | null; feedback: string; returnedAt: Date | null; updatedAt: Date;
  /** The last time this work was run against the tests. `marks` is what the tests alone gave. */
  check?: { rows: CheckRow[]; passed: number; total: number; marks: number | null; at: Date } | null;
  /** Homework from Practice that handed itself in, with its marks or waiting for them. Marks a teacher gives clear it. */
  auto?: boolean;
  /** Rich HTML content authored in the digital notebook (sanitized). */
  notebookHtml?: string;
  /** The paper this student chose. Empty means the teacher's choice. */
  paper?: NotebookTheme | "";
  /** AI evaluation of a notebook submission. */
  aiReview?: NotebookAiReview | null;
  /** The AI's looks for the day are used up, so none is coming for this one. */
  noLook?: boolean;
}
export interface CommentDoc {
  _id: Id; batch: Id; parent: Id; author: Id; text: string; mentions?: Mention[];
  /** Set for private comments: only this student and the teacher can read them. */
  privateFor: Id | null; createdAt: Date;
}

/** What a Mongo document becomes once it crosses to the browser as JSON. */
export type Json<T> = T extends Types.ObjectId | Date ? string
  : T extends (infer U)[] ? Json<U>[]
  : T extends object ? { [K in keyof T]: Json<T[K]> }
  : T;
export const plain = <T,>(value: T): Json<T> => JSON.parse(JSON.stringify(value));

/* ---- Community ---- */
/** Project ideas a teacher publishes. Each names its subject, so renaming or removing a subject never breaks one. */
export interface ProjectIdeaDoc { _id: Id; author: Id; subject: string; title: string; summary: string; level: 1 | 2 | 3; days: number; steps: string[]; skills: string[]; links: { label: string; url: string }[]; published: boolean; createdAt: Date }
/** A student building one. _id is "idea:student", so starting twice can't make two. */
export interface ProjectBuildDoc { _id: string; idea: Id; user: Id; done: number[]; link: string; doneAt: Date | null; at: Date }
/** Dynamic showcase/filter cards on /projects controlled exclusively by The Architect (satyamranatc@gmail.com). */
export type ProjectSectionAccent = "indigo" | "teal" | "violet" | "amber" | "rose" | "sky";
export interface ProjectSectionDoc {
  _id: Id;
  name: string;
  slug: string;
  subtitle: string;
  badge: string;
  accent: ProjectSectionAccent;
  tags: string[];
  subjects: string[];
  ctaUrl: string;
  order: number;
  published: boolean;
  author?: Id | null;
  createdByEmail: string;
  createdAt: Date;
  updatedAt: Date;
}

/* ---- Courses ---- */
/** `video` is YouTube's own id, and empty for a lesson that is only to read. `seconds` is learnt from the player. */
export interface LessonDoc { id: string; section: string; title: string; video: string; seconds: number; notes: string; links: LinkItem[] }
export interface CourseDoc { _id: Id; author: Id; topic: string; title: string; summary: string; level: 1 | 2 | 3; art: string; learn: string[]; published: boolean; told?: boolean; lessons: LessonDoc[]; createdAt: Date; updatedAt: Date }
/** _id is "course:student". `last` is the lesson that was open and `place` how many seconds into it. */
/** _id is the person. */
export interface TelegramLinkDoc { _id: Id; chat: string; at: Date }
/** The YouTube channel recordings go to. `key` is locked: see lib/youtube.ts. */
export interface YouTubeLinkDoc { _id: string; key: string; channel: string; title: string; at: Date }
/** The number a student gave for calls when a class is off. */
export interface CallNumberDoc { _id: Id; number: string; at: Date }
export interface TelegramSendDoc { _id: Id; by: Id; name: string; to: string; text: string; people: number; sent: number; done: boolean; at: Date }
/** A browser that may show our notifications. Its id is its address at the browser's maker. */
export interface BrowserDoc { _id: string; user: Id; p256dh: string; auth: string; seenAt: Date }
export interface DeviceDoc { _id: string; user: Id; session: string; receipt: string; seenAt: Date }
export interface CourseProgressDoc { _id: string; course: Id; user: Id; done: string[]; last: string; place: number; doneAt: Date | null; at: Date }

export type PostKind = "talk" | "built" | "found" | "help" | "win" | "placement" | "pick" | "reflection";
export interface PlacementMeta { company: string; subject: string; link?: string }
export interface PostMediaRef { id: Id; width: number; height: number; cloud?: boolean; /** Seconds, when it is a video. */ video?: number }
export interface PostDoc { _id: Id; author: Id; /** Missing on posts from before kinds existed, which read as "talk". */ kind?: PostKind; text: string; mentions?: Mention[]; code: string; tags: string[]; image: PostMediaRef | null; /** Set when a post has 2-4 photos; `image` always holds the first photo for compatibility. */ images?: PostMediaRef[]; group?: Id | null; placement?: PlacementMeta | null; /** Only on a teacher's recommendation. `text` then holds the same in words. */ pick?: PickMeta | null; /** Only on Aethria's intellectual reflections ("Ideas Worth Thinking About"). */ reflection?: ReflectionMeta | null; /** Came with a long list: on the profile and under Recommendations, not in the main feed. */ quiet?: boolean; /** When an admin last had the AI read it again. */ checkedAt?: Date; likes: Id[]; saves: Id[]; reports: Id[]; replies: number; /** The post this one passes on. */ repost?: Id | null; /** Passed on without a word of its own. */ plain?: boolean; /** How many people passed this one on. */ reposts?: number; createdAt: Date }

export interface ReflectionConfigDoc {
  _id: string;
  enabled: boolean;
  maxPerDay: number;
  minGapHours: number;
  moderationMode: boolean;
  enabledDomains: ReflectionDomain[];
  updatedBy?: Id | null;
  updatedAt?: Date;
}

export type ReflectionRunStatus = "published" | "pending" | "rejected" | "failed" | "disabled";
export interface ReflectionRunDoc {
  _id: Id;
  status: ReflectionRunStatus;
  sourcePostId?: Id | null;
  sourceTitle: string;
  sourceType: string;
  sourceAuthorId?: Id | null;
  sourceLink?: string;
  domain: ReflectionDomain;
  label: AttributionLabel;
  title: string;
  reflection: string;
  connection: string;
  question?: string;
  tags: string[];
  postId?: Id | null;
  validationIssues: string[];
  error?: string;
  triggeredBy: "schedule" | "admin";
  publishedAt?: Date | null;
  createdAt: Date;
}

export type InterventionCategory = "attendance" | "academics" | "assignments" | "engagement" | "mentoring";
export type InterventionStatus = "open" | "in_progress" | "resolved";
export interface AcademicInterventionDoc {
  _id: Id;
  studentId: Id;
  batchId?: Id | null;
  category: InterventionCategory;
  status: InterventionStatus;
  note: string;
  outcome?: string;
  createdBy: Id;
  createdByName: string;
  resolvedAt?: Date | null;
  createdAt: Date;
  updatedAt?: Date;
}
export interface ReplyDoc { _id: Id; post: Id; author: Id; text: string; mentions?: Mention[]; /** The comment this one answers. Answers are one level deep, so it is always a comment that answers nothing itself. */ under?: Id; /** Who is answered, when that is somebody other than the writer of that comment. */ whom?: Id; /** One reaction for each person, by their id. */ reacts?: Record<string, string>; reports: Id[]; createdAt: Date }
export interface PostImageDoc { _id: Id; owner: Id; data?: Buffer; cloud?: boolean; video?: boolean; /** Sent, but not posted yet. */ waiting?: boolean }
export interface GroupDoc { _id: Id; name: string; about: string; owner: Id; members: Id[]; createdAt: Date }
export interface SocialLinks { github?: string; linkedin?: string; x?: string; instagram?: string }
export interface MemberDoc { _id: Id; bio: string; link?: string; /** A heading for this person's own recommendations. */ picks?: { title: string; about: string }; socials?: SocialLinks; following: Id[]; paused: boolean; removed?: boolean; emailMuted?: boolean; /** Doesn't want to be seen in Battle or challenged. */ noBattles?: boolean; /** How a teacher or management asked Aethria to call them. */ call?: "sir" | "maam" | "name"; /** When something this person wrote was refused. */ strikes?: Date[]; /** When a good post last couldn't be checked, which keeps practice open for a day. */ triedAt?: Date; seenAt?: Date; /** When this person last opened each class, by its id. */ classSeen?: Record<string, Date> }
/** One for each pair of people. Its id is both ids in order, so a pair can never have two. `unread` and `cleared` are kept by person. */
export interface ChatDoc {
  _id: string; people: Id[]; startedBy: Id; /** False until the other person answers. Until then only a few messages may be sent. */ open: boolean; asks: number;
  last: { text: string; from: Id; at: Date } | null; unread?: Record<string, number>; /** Someone who deletes the chat sees only what came after. */ cleared?: Record<string, Date>; /** The latest messages taken back, so an open screen can take them away too. */ gone: string[]; updatedAt?: Date;
}
export interface ChatImage { id: Id; width: number; height: number }
export interface ChatMessageDoc { _id: Id; chat: string; from: Id; /** Empty when it is only a photo. */ text: string; mentions?: Mention[]; image?: ChatImage | null; gone?: boolean; createdAt: Date }
export interface ChatPhotoDoc { _id: Id; chat: string; data?: Buffer; cloud?: boolean; createdAt: Date }
export interface BlockDoc { _id: string; by: Id; who: Id; createdAt: Date }
/** A copy of what was reported and the few messages before it. Taking a message back doesn't take it out of a report. */
export interface ChatReportDoc { _id: string; by: Id; author: Id; text: string; image?: ChatImage | null; before: { mine: boolean; text: string; image?: ChatImage | null }[]; sentAt: Date; createdAt: Date }
export interface NoticeDoc { _id: Id; to: Id; from: Id; kind: "like" | "reply" | "follow" | "repost" | "react" | "mention" | "praise" | "praise_like" | "praise_cheer"; post: Id | null; at: Date; /** The words of a reply or a mention, or the emoji of a reaction. */ text?: string }

/* ---- Exam feedback ---- */
export interface FeedbackContent {
  summary: string; goodAt: string[]; topics: { name: string; right: number; total: number }[];
  mistakes: { question: number; whatHappened: string; remember: string }[];
  roadmap: { title: string; what: string; practice: string; days: number }[]; nextGoal: string;
}
/** Its id is the attempt's id, which stays the same when a retake moves the attempt to the archive. */
export interface FeedbackDoc {
  _id: Id; student: Id; exam: Id; subject: string; status: "working" | "ready" | "failed" | "busy";
  startedAt: Date; tries: number; content?: FeedbackContent | null; withAnswers: boolean; basis: string; readyAt?: Date | null;
}
/** What management wrote to students after an exam. Chats are deleted after six hours, so this is the copy that stays, with the exam. */
export interface ExamNoteDoc { _id: Id; exam: Id; from: Id; fromName: string; text: string; /** The students it was sent to. */ to: Id[]; at: Date }
export interface DeletionRequestDoc { _id: Id; at: Date }
export interface PraiseCheerDoc {
  from: Id;
  text: string;
  at: Date;
}
/** A teacher's 24-hour shoutout for a student inside a classroom, celebrated on the Home screen. */
export interface StudentPraiseDoc {
  _id: Id;
  batch: Id;
  student: Id;
  teacher: Id;
  comment: string;
  /** The teacher's own order (0, 1, 2...). Null means by exam average. */
  manualOrder?: number | null;
  likes?: Id[];
  cheers?: PraiseCheerDoc[];
  expiresAt: Date;
  createdAt: Date;
  updatedAt?: Date;
}
/** `email` is empty when anybody who holds the link may use it. */
export interface StaffInviteDoc { _id: Id; role: "teacher" | "management" | "management_plus"; email: string; name: string; by: Id; byName: string; endsAt: Date; usedBy?: Id | null; usedAt?: Date | null }
export interface NewsDoc { _id: string; domain: string; title: string; summary: string; why: string; from: string; official: boolean; also: { from: string; url: string }[]; notes: string; at: Date; found: Date; posted: boolean }
