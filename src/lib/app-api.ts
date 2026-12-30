/** What the phone app and the server agree on. Types only, so the app can import this file directly. */
export type Role = "admin" | "management" | "management_plus" | "teacher" | "student" | "tester" | "fellowship";
export type ExamPhase = "draft" | "upcoming" | "open" | "closed";
/** Tech news Aethria found, twenty at a time. */
export interface NewsPage { domains: { id: string; name: string }[]; more: boolean; list: { url: string; domain: string; about: string; art: string; title: string; summary: string; why: string; official: boolean; sites: { from: string; url: string }[]; at: string }[] }
/** The institute at a glance, for management. Percents are null until there is something to count. */
export interface Institute { came: number | null; practise: number | null; score: number | null; todo: { count: number; title: string; sub: string; href: string; bad: boolean }[]; teachers: { id: string; name: string; photo?: string; classes: number; students: number; came: number | null; practise: number | null; score: number | null }[] }
export type Tone = "brand" | "warn" | "danger" | "neutral";
type At = string | null;

export interface Me { id: string; name: string; email: string; role: Role | null; approved: boolean; className: string; rollNumber: string; hasAi: boolean; inExam: boolean; photo: string; photoHidden: boolean;
  /** Set while the practice tools are closed to a student until they post. Newer servers only. `{tool}` stands for the tool's name. */ unlock?: Locked | null }
export interface Locked { paused: boolean; face: string; title: string; text: string; /** What one post now gives, with when the next one is due. */ offer: string; /** How posts add up. */ rule: string;
  /** For phones with an older copy of the app, which draws one circle for every post that is needed. One is always enough. */ done: number; goal: number }
export interface ClassCard { id: string; name: string; code: string; section: string; room: string; teacher: string; subject: string; students: number; live: boolean; plan?: { done: number; total: number; next: string } | null }
export interface WeekItem { at: string; title: string; href: string; what: string }
export interface StudentHome {
  kind: "student"; classes: ClassCard[]; week: WeekItem[];
  todo: { key: string; href: string; title: string; kind: string; where: string; due: At; urgent: string }[];
  scores: { id: string; title: string; percentage: number }[]; cards: HomeCard[]; day: StudentDay;
}
/** The newest app to download, and whether it is newer than the one asking. `url` is an address on this website. */
export interface NewestApp { version: string; newer: boolean; url: string }
/** What the student's home mixes in between community posts. */
export type HomeCard = { key: string } & (
  | { kind: "todo"; href: string; title: string; what: string; where: string; due: At; urgent: string }
  | { kind: "result"; href: string; title: string; subject: string; percentage: number; score: number; total: number; pending: boolean; at: At }
  | { kind: "notice"; href: string; className: string; author: string; photo?: string; title: string; text: string; at: string }
  | { kind: "opens"; href: string; title: string; where: string; at: string; minutes: number; questions: number }
  | { kind: "practise"; topics: Topic[] }
  | { kind: "progress"; average: number; scores: { id: string; title: string; percentage: number }[] });
/** The teacher's and office's numbers for the last 30 days. */
export interface Insights {
  average: number | null; taken: number; days: { at: string; count: number }[]; exams: { id: string; title: string; average: number; count: number }[];
  help: { id: string; name: string; photo?: string; average: number; count: number; attemptId: string }[]; posts: { id: string; author: string; face?: string; text: string; photo: boolean; at: string; replies: number }[]; reported: number;
}
export interface TeacherHome {
  kind: "teacher"; classes: ClassCard[]; week: WeekItem[]; students: number; liveCode: number;
  review: { href: string; title: string; count: number }[]; running: { id: string; title: string; working: number; end: At }[]; insights: Insights; day: TeacherDay;
}
/** The one thing to do next. */
export interface NextUp { label: string; title: string; text: string; href: string; cta: string; live: boolean }
export interface StudentDay {
  next: NextUp; blocks: number; lead: string; came: { held: number; attended: number } | null;
  coding: { total: string; compare: string; any: boolean; days: { day: string; at: string; seconds: number; text: string }[] };
  soon: { href: string; title: string; kind: string; what: string; at: At; urgent: string }[];
}
export interface TodayRow { key: string; id: string; name: string; teacher: string; time: string; room: string; phase: "later" | "now" | "over"; students: number; register: { held: boolean; note: string; here: number; of: number } | null }
export interface TeacherDay { next: NextUp; today: TodayRow[]; timed: boolean; away: { student: string; classId: string; name: string; photo?: string; className: string; missed: number }[] }
export interface Timetable { days: { day: string; at: string; items: { key: string; id: string; name: string; time: string; sub: string }[] }[]; without: { id: string; name: string }[]; classes: number }
export type Mark = "offline" | "online" | "absent" | "off" | "present" | "late";
export interface MyAttendance { kind: "mine"; held: number; attended: number; late: number; absent: number; percent: number | null; days: { day: string; at: string; mark: Mark | null; /** The exact mark. Newer servers only. */ how?: Mark | null; note: string }[] }
export interface TakeAttendance {
  kind: "take"; day: string; at: string; today: boolean; time: string; before: string | null; after: string | null; taken: boolean; held: boolean; note: string;
  students: { id: string; name: string; photo?: string; roll: string; mark: Mark | null; how?: Mark | null }[]; all: { id: string; name: string; photo?: string; percent: number; low: boolean; sub: string }[];
}
export type Attendance = MyAttendance | TakeAttendance;
interface LabLook { lang: string; short: string; tint: string; href: string }
export type Labs = { closed: true } | {
  closed: false; week: string; today: string; streak: number; langs: (LabLook & { about: string })[];
  problems: (LabLook & { id: string; title: string; where: string; due: At; points: number | null })[]; tasks: (LabLook & { id: string; title: string; text: string; where: string })[]; work: (LabLook & { id: string; title: string; at: string })[];
};
/** `later` is shown by the phone at that time. `news` has already happened, and each key is shown once. */
export interface Reminder { key: string; at: number; title: string; body: string; href: string }
export interface Reminders { later: Reminder[]; news: Omit<Reminder, "at">[] }
export type Home = StudentHome | TeacherHome;

export interface Comment { id: string; author: string; photo?: string; text: string; at: string; canDelete: boolean }
export interface ClassHead { id: string; name: string; section: string; room: string; description: string; code: string; students: number; canTeach: boolean; canComment: boolean; archived: boolean; live: boolean }
export interface Stream { head: ClassHead; posts: { id: string; author: string; photo?: string; at: string; title: string; /** Newer servers only, and never on an old announcement. */ kind?: "resource" | "casual" | "timing"; /** A Class Off. It comes as "timing" too, because a phone app from before it existed closes when it meets a type it doesn't know. */ off?: true; message: string; comments: Comment[] }[]; soon: { key: string; href: string; title: string; at: At; when: "opens" | "closes" | "due" | "open" }[] }
export interface Classwork {
  work: { id: string; type: "assignment" | "material"; title: string; topic: string; due: At; posted: string; status: string; tone: Tone }[];
  exams: { id: string; title: string; starts: string; minutes: number; draft: boolean }[];
}
export interface LinkItem { label: string; url: string }
export interface Submission { status: "draft" | "turned_in" | "returned"; text: string; links: LinkItem[]; late: boolean; at: At; grade: number | null; feedback: string; /** Tests passed, for a coding problem. */ tests: { passed: number; total: number } | null }
export interface Work {
  id: string; classId: string; type: "assignment" | "material"; title: string; instructions: string; links: LinkItem[]; points: number | null; due: At; allowLate: boolean; draft: boolean; posted: string;
  canTeach: boolean; canComment: boolean; comments: Comment[];
  /** A coding problem is solved in Labs, where the tests mark it. */
  coding: { lang: string; tests: number } | null;
  /** Homework made of Practice questions. It hands itself in, so there is nothing to send. `done` is the student's own. */
  homework: { done: number; total: number; items: { key: string; title: string; about: string; href: string; state: "done" | "late" | "closed" | "tried" | "none" | "" }[]; solved: Record<string, number> } | null;
  /** Written notes, kept in the notebook on the website. Newer servers only, like `course`. */
  notebook?: { topics: string[]; criteria: string[]; first: { marks: number; max: number; summary: string } | null } | null;
  /** Homework that is a whole course. It hands itself in with the last lesson. `finished` counts the class, for its teacher. */
  course?: { id: string; title: string; done: number; total: number; all: boolean; finished: number } | null;
  mine: Submission | null; privateComments: Comment[];
  students: { id: string; name: string; photo?: string; submission: Submission | null; comments: Comment[] }[];
}
export type DayState = "todo" | "now" | "done";
export type DayMark = "clear" | "stuck" | "";
/** One class of the syllabus. Students get their own answer; only the teacher gets the numbers and names. */
/** `percent` and `place` are the student's own. `watched` and `opened` count the class, for its teacher. */
export interface RecordingView { id: string; video: string; name: string; at: At; percent: number; place: number; watched: number; opened: number }
/** One student against one recording. */
export interface WatchRow { id: string; name: string; photo?: string; percent: number; opened: boolean; at: At; absent: boolean }
export interface PlanDayView { videos: RecordingView[]; /** The student was absent that day. */ missed: boolean; id: string; part: string; title: string; goal: string; points: string[]; practice: string; note: string; link: string; state: DayState; at: At; mark: DayMark; clear: number; stuck: string[] }
export interface PlanView {
  name: string; canTeach: boolean; /** Only the admin writes the syllabus. */ canEdit: boolean; isStudent: boolean; classSize: number; days: PlanDayView[]; finish: At;
  students: { id: string; name: string; photo?: string; clear: number; stuck: number }[];
}
export interface PlanChoice { key: string; name: string; about: string; days: number; parts: { name: string; titles: string[] }[] }
export interface Syllabus {
  /** The day-by-day plan. When a class has one, the older topic list is left out. */
  plan: PlanView | null; choices: PlanChoice[];
  student: boolean; subject: string | null; classSize: number;
  lectures: { id: string; title: string; description: string; at: string; video: string; notes: string; done: boolean }[];
  modules: { id: string; title: string; description: string; steps: { text: string; done: boolean; classDone: number }[] }[];
  practice: { code: string; title: string; level: string; objective: string; bonus: string; parts: { title: string; tasks: { key: string; text: string; done: boolean }[] }[]; submitted: boolean; result: { percentage: number; grade: string; summary: string; improvements: string[] } | null }[];
}
export interface People { teacher: string; teacherPhoto?: string; students: { id: string; name: string; photo?: string; email: string; me: boolean }[] }
export interface Note { id: string; title: string; at: string; summary: string; keyPoints: string[]; code: { title: string; code: string; explanation: string }[]; revision: string[] }

export interface ExamRow { id: string; title: string; subject: string; questions: number; minutes: number; phase: ExamPhase; starts: string; ends: At; tag: string; tone: Tone }
export interface ExamLobby {
  kind: "lobby"; id: string; title: string; subject: string; description: string; questions: number; minutes: number; marks: number; pass: number; phase: ExamPhase; starts: string; ends: At;
  negative: number; monitoring: "off" | "standard" | "strict"; violationLimit: number; attemptId: string | null; working: boolean; used: number; left: number | null;
}
export interface ExamStaff {
  kind: "staff"; id: string; title: string; subject: string; phase: ExamPhase; starts: string; ends: At; questions: number; minutes: number; marks: number;
  rows: { id: string; name: string; score: number; total: number; percentage: number; toMark: number; band: string }[];
}
export interface ResultRow { id: string; title: string; subject: string; percentage: number; score: number; total: number; at: At; attemptNo: number; pending: boolean; open: boolean }
export interface Feedback {
  summary: string; goodAt: string[]; topics: { name: string; right: number; total: number }[]; mistakes: { question: number; whatHappened: string; remember: string }[];
  roadmap: { title: string; what: string; practice: string; days: number }[]; nextGoal: string;
}
/** todo: can be written now. busy: the AI is full, and this turns back into todo by itself. marking and later: not yet. none: nothing to show. Content can be there while a newer one is written. */
export interface FeedbackView { state: "ready" | "working" | "todo" | "busy" | "failed" | "marking" | "later" | "none"; content: Feedback | null; at: At; /** Who to ask when something looks wrong. */ teacher?: string }
export interface ReportRow extends ResultRow { /** Which exam it was, so tries at the same one can be told apart. */ exam: string; /** Picked by the student from the practice levels, not given by a teacher. */ practice: boolean; kind: "Exam" | "Quiz"; passed: boolean | null; correct: number; wrong: number; skipped: number; seconds: number; minutes: number | null; classAverage: number | null; feedback: boolean }
export interface Report {
  student: { name: string; roll: string; className: string }; subjects: string[]; subject: string; rows: ReportRow[];
  totals: { marked: number; average: number; best: number; passed: number; judged: number; correct: number; wrong: number; skipped: number; seconds: number };
  bySubject: { name: string; average: number; best: number; count: number }[]; progress: { id: string; title: string; at: At; you: number; classAverage: number | null }[];
  topics: { weak: Topic[]; strong: Topic[]; main: Topic[] }; notes: string[]; /** Newer servers only, and not when one subject is chosen. */ whole?: Whole;
}
/** Everything a student does, joined into one score. */
export interface Whole {
  overall: number | null; grade: string; streak: number; active: number; solved: number; /** Newer servers only: the same points as on the leaderboard, and the questions behind them. */ points?: number; branches?: { name: string; n: number; points: number }[]; parts: { key: string; name: string; value: number | null; detail: string; href: string; counts: number }[];
  next: { title: string; text: string; href: string; cta: string }[]; month: { name: string; text: string }[]; /** The last 18 weeks, oldest first, Monday first. 0 to 3 for how much was done, null for a day still to come. */ weeks: (number | null)[][];
}
/** The workbook. Questions are solved on the website, where the tests mark them. */
export type Practice = { closed: true } | {
  closed: false; solved: number; total: number; week: number; next: { title: string; where: string; href: string; half: boolean } | null; stages: { n: number; name: string; done: number; total: number; open: boolean }[]; shown: number; goal: string;
  levels: { name: string; tip: string; open: boolean; done: number; need: string; problems: { id: string; title: string; href: string; solved: boolean; tried: boolean }[] }[];
};
export interface Topic { name: string; subject: string; right: number; total: number }
export interface AttemptView {
  id: string; examId: string; title: string; student: string; staff: boolean; working: boolean; score: number; total: number; percentage: number; passed: boolean; waiting: number;
  correct: number; wrong: number; skipped: number; seconds: number; at: At; showKey: boolean; keyRule: "never" | "later" | ""; canMark: boolean;
  items: { id: string; n: number; text: string; imageUrl: string; code: string; coding: boolean; options: { id: string; text: string }[]; chosen: string; right: string; answerCode: string; verdict: string; tone: Tone; marks: number; max: number; feedback: string; byAi: boolean; explanation: string }[];
  aiFeedback: FeedbackView; reason: string;
}
export interface Standing { id: string; name: string; photo?: string; points: number; exams: number; average: number | null; /** Questions solved. Newer servers only. */ practice?: number; rank: number }
export interface Board { classes: { id: string; name: string }[]; rows: Standing[] }

/** The exam itself: same shape the website's exam room uses. */
export interface Paper {
  attemptId: string; title: string; subject: string; language: string; monitoring: "off" | "standard" | "strict"; violationLimit: number; violations: number; /** Newer servers only. */ leaves?: number; deadline: number; serverNow: number;
  questions: { id: string; text: string; practical: boolean; imageUrl: string; code: string; marks: number; options: { id: string; text: string }[]; samples: { input: string; output: string }[]; hidden?: number; selected: string | null; answerCode: string | null; marked: boolean }[];
}
export type PulseReply = { state: "ok"; deadline: number; serverNow: number; violations: number; leaves?: number; notices: { id: string; text: string }[] } | { state: "submitted"; reason: string } | { state: "moved" };

export interface Person { id: string; name: string; role: Role; photo?: string; ai?: true }
export interface Post { id: string; author: Person; text: string; code: string; image: { id: string; width: number; height: number; video?: { url: string; seconds: number } } | null; likes: number; liked: boolean; saved: boolean; replies: number; at: string; canDelete: boolean; reported: boolean; reports: number }
export interface Reply { id: string; author: Person; text: string; at: string; canDelete: boolean; reported: boolean; reports: number }
export interface FeedPage { posts: Post[]; next: string | null }
export interface Around { tags: { tag: string; count: number }[]; people: Person[]; paused: boolean; news: boolean; /** Chats with something new. Newer servers only. */ unread?: number }
export interface Profile { id: string; name: string; photo?: string; role: Role; since: string; bio: string; paused: boolean; followers: number; following: number; posts: number; isFollowed: boolean; isMe: boolean; blocked: boolean; canModerate: boolean }
export interface Activity { id: string; kind: "like" | "reply" | "follow"; from: Person; at: string; isNew: boolean; post: string; text: string }

/* ---- Courses: a teacher's videos with notes ---- */
export interface CourseCard { id: string; topic: string; title: string; summary: string; level: string; art: string; published: boolean; by: string; students: number; count: number; seconds: number; mine: { done: number; percent: number; next: string; title: string } | null }
export interface LessonRow { id: string; title: string; video: boolean; seconds: number }
export interface CoursePage extends CourseCard { learn: string[]; photo: string; done: string[]; canEdit: boolean; sections: { name: string; items: LessonRow[] }[]; learners: { id: string; name: string; photo?: string; done: number; percent: number; last: string; at: string }[] }
/** A diagram as plain numbers, the same ones the website draws. */
export interface GraphPlan {
  high: number; says: string; boxes: { x: number; y: number; w: number; h: number; kind: "first" | "middle" | "last"; lines: { x: number; y: number; text: string }[] }[];
  arrows: { d: string; tip: string; back: boolean }[]; labels: { x: number; y: number; w: number; text: string }[];
}
/** One piece of a lesson's notes. A kind added later is skipped by older apps. */
export type Piece =
  | { t: "h2" | "h3" | "p"; text: string } | { t: "ul" | "ol"; items: string[] } | { t: "table"; head: string[]; rows: string[][] } | { t: "code"; text: string; lang: string }
  | { t: "note"; kind: "class" | "mistake" | "remember"; blocks: Piece[] } | { t: "ask"; q: string; blocks: Piece[] } | { t: "graph"; plan: GraphPlan; caption: string } | { t: "pic"; id: string; caption: string };
export interface Lesson {
  id: string; section: string; title: string; video: string; notes: Piece[]; links: LinkItem[]; n: number; /** Seconds into the video to go on from. */ start: number; done: string[]; before: { id: string; title: string } | null; after: { id: string; title: string } | null;
  course: { id: string; title: string; art: string; count: number; sections: { name: string; items: LessonRow[] }[] };
}

/* ---- Private messages ---- */
export interface ChatRow { person: Person; last: string; mine: boolean; at: string; unread: number; isNew: boolean }
export interface Chats { shut: "exam" | "removed" | "tester" | null; rows: ChatRow[]; /** The AI friend, until someone has written to it. */ aethria: Person | null }
export interface ChatLine { id: string; mine: boolean; text: string; at: string }
export interface Chat { person: Person; messages: ChatLine[]; more: boolean; gone: string[]; blocked: boolean; /** Why nothing can be written here. */ shut: string; asking: boolean; follow: { mine: boolean; theirs: boolean } | null; ai: boolean }

export interface LiveActivity {
  id: string; type: "mcq" | "practical"; language: string; question: string; options: { id: string; text: string }[]; marks: number; open: boolean; openedAt: number; starterCode: string; samples: { input: string; output: string }[];
  correctAnswer: string | null; explanation: string; responses: number; correct: number | null; counts: Record<string, number> | null;
  answers: { id: string; name: string; option: string; code: string; isCorrect: boolean; marks: number; pending: boolean; feedback: string }[];
  mine: { option: string; code: string; changesLeft: number; pending: boolean; feedback: string; marks: number; isCorrect: boolean | null } | null;
}
export type Live = { live: false } | { live: true; id: string; title: string; startedAt: number; presentCount: number; joined: boolean; roster: { id: string; name: string; photo?: string; present: boolean; /** When they tapped, after the teacher asked. */ marked?: { at: number; how: "offline" | "online" } | null; /** The teacher has marked them absent or off since asking. */ away?: boolean }[]; /** Asking for attendance. For a student, open means they still have to answer. */ roll?: { key: string; open: boolean; at: number; /** When it closes by itself. */ until?: number; /** It has closed by itself, and who didn't answer is marked absent. */ byItself?: boolean } | null; /** When the card comes up by itself. */ rollDue?: number | null; activities: LiveActivity[] };
/** Whether a student still has to connect Telegram, and their own link for it. The website's window reads the same. */
export interface TelegramAsk { connected: boolean; /** Connected, but the bot still waits for Share my number, which turns calls on. */ share?: boolean; /** Not now: an exam is running. */ wait?: boolean; url?: string; /** For a computer without Telegram: the phone's camera opens the same link. */ qr?: string }
/** What the app asks for now and then: whether a teacher is taking attendance. */
export interface Roll { live: boolean; asks: { key: string; classId: string; className: string }[] }
export interface MonitorRow { id: string; name: string; state: "submitted" | "online" | "away"; answered: number; total: number; deadline: number; score: number; totalMarks: number; risk: number; band: "high" | "medium" | "low"; violations: number; events: { id: string; label: string; at: number }[] }
export interface Monitor { now: number; monitoring: string; rows: MonitorRow[] }
export type Result<T = unknown> = { ok: true; message?: string; data?: T } | { ok: false; message: string };
