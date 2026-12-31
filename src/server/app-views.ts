import "server-only";
import { isValidObjectId } from "mongoose";
import { headers } from "next/headers";
import { APP_VERSION, GET_APP } from "@/lib/app-release";
import { isNewer } from "@/lib/newer";
import { aiConfigured } from "@/lib/ai";
import type * as A from "@/lib/app-api";
import { connectDb } from "@/lib/db";
import { labWeeks, langOf } from "@/lib/labs";
import { gradeOf, kindsOf } from "@/lib/performance";
import { jokeFor, NO_CLASS, offerAt, PAUSED, RULE } from "@/lib/unlock";
import { attemptsAllowed, defaultMonitoring, examPhase } from "@/lib/exam-core";
import { SITE_URL } from "@/lib/site";
import { dayKey, isPast, plural, youtubeId } from "@/lib/format";
import { Announcement, Attempt, ClassroomNote, Classwork, Comment, Exam, Submission, User } from "@/lib/models";
import { UserError } from "@/lib/action";
import { AuthError, getUser, isStaff, requireUser, type ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, AttemptDoc, ClassworkDoc, ExamDoc, LinkItem, NoteDoc, SubmissionDoc, UserDoc } from "@/lib/types";
import { COURSE_LEVELS, pageOfNotes } from "@/lib/courses";
import { planOfGraph } from "@/lib/graph-plan";
import type { Block } from "@/lib/notes-types";
import { DOMAINS, domainOf } from "@/lib/news";
import { notebookHtmlToText } from "@/lib/notebook-templates";
import { isLearnerRole, seesInstitute } from "@/lib/rbac";
import { findClass, listClasses, progressIn, subjectOf } from "./classes";
import { commentsFor } from "./comments";
import { attendance, labs, reminders, studentDay, teacherDay, timetable } from "./app-day";
import { activity, around, feed, inExam, onePost, profile, refuseInExam, repliesTo, reported } from "./community";
import { courseProgressFor } from "./course-homework";
import { courseFor, courses, learnersOf, lessonFor, type CourseCard } from "./courses";
import { examsForStudent, resultsForStudent, studentHome, teacherHome } from "./dashboard";
import { findExam, ownsExam, studentCanOpen } from "./exams";
import { feedbackFor } from "./feedback";
import { insightsFor, studentCards } from "./home";
import { leaderboard, periodOf } from "./leaderboard";
import { activeSession } from "./live";
import { rollsFor } from "./roll";
import { logicSummary, workbook } from "./logic";
import { aethriaFor, chatRows, chatWith, inWords, messagesShut, unreadChats } from "./messages";
import { attendanceHome, managementHome } from "./management";
import { newsFor } from "./news";
import { performanceOf } from "./performance";
import { planChoices, planView } from "./plan";
import { reportFor } from "./report";
import { attemptForPage, examResults } from "./results";
import { doneIn, progressOf } from "./homework";
import { refuseLocked, unlockOf } from "./unlock";

/**
 * The phone app's screens as data. Each one uses the same checks as the matching web page, and picks
 * its fields by name, so a new database field can never reach a phone by accident.
 */
const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);
const at = (d: Date | string | null | undefined) => iso(d) ?? new Date(0).toISOString();
const links = (l: LinkItem[] | undefined) => (l ?? []).map(({ label, url }) => ({ label, url }));

export async function view(path: string[], q: URLSearchParams): Promise<unknown> {
  const [area, id, part, sub] = path;
  if (area === "me") return me();
  const user = await requireUser();
  await connectDb();
  switch (area) {
    case "home": return home(user);
    case "classes": return id ? classView(user, id, q, part, sub) : listClasses(user);
    case "timetable": return timetable(user);
    case "news": return news(q);
    case "institute": return seesInstitute(user) ? institute(user) : null;
    case "labs": await refuseLocked(user); return labs(user);
    case "practice": await refuseLocked(user); return practice(user, q.get("stage"));
    case "reminders": return reminders(user);
    case "roll": return rollsFor(user) satisfies Promise<A.Roll>;
    case "exams": return id ? exam(user, id) : exams(user);
    case "results": return isLearnerRole(user.role) ? results(user) : null;
    case "report": return isLearnerRole(user.role) ? report(user, q.get("subject") ?? undefined) : null;
    case "attempts": return id ? attempt(user, id) : null;
    case "leaderboard": { await refuseLocked(user); const c = q.get("class") ?? ""; return (await leaderboard(user, isValidObjectId(c) ? c : undefined, periodOf(q.get("period")))) satisfies A.Board; }
    case "courses": return id ? (part ? lesson(user, id, part) : course(user, id)) : (await courses(user)).map(courseCard) satisfies A.CourseCard[];
    case "messages": return id ? chat(user, id, q) : chats(user);
    case "community": return community(user, q, id, part);
    default: return null;
  }
}

async function me(): Promise<A.Me> {
  const u = await getUser();
  if (!u) throw new AuthError("Your session has ended. Sign in again.");
  await connectDb();
  const { id, name, email, role, approved, className, rollNumber, photo, photoHidden } = u;
  return { id, name, email, role, approved, className, rollNumber, photo, photoHidden, hasAi: aiConfigured(), inExam: role ? await inExam(u as ReadyUser) : false, unlock: role && approved ? await locked(u as ReadyUser) : null };
}
async function locked(user: ReadyUser): Promise<A.Locked | null> {
  const u = await unlockOf(user);
  if (!u || u.open) return null;
  const [face, title, text] = u.noClass ? NO_CLASS : jokeFor(u, "Practice"), paused = !u.until;
  return { paused, face, title, text: paused && !u.noClass ? PAUSED : text, offer: offerAt(u.at), rule: RULE, done: 0, goal: 1 };
}

/** The report card, with the joined score on top unless one subject was asked for. */
async function report(user: ReadyUser, subject?: string): Promise<A.Report> {
  const [r, p] = await Promise.all([reportFor(user, subject), subject ? null : performanceOf(user)]);
  if (!p) return r;
  const share = p.parts.filter((x) => x.value !== null).reduce((n, x) => n + x.weight, 0);
  return { ...r, whole: {
    overall: p.overall, grade: p.overall === null ? "" : gradeOf(p.overall), streak: p.streak, active: p.active, solved: p.points.solved, points: p.points.total, branches: p.points.branches.map(({ name, n, points }) => ({ name, n, points })), next: p.next.map(({ title, text, href, cta }) => ({ title, text, href, cta })), month: p.month.map(({ name, text }) => ({ name, text })),
    parts: p.parts.map(({ key, name, value, detail, href, weight }) => ({ key, name, value, detail, href, counts: value === null ? 0 : Math.round((weight / share) * 100) })),
    weeks: labWeeks(p.days.map((d) => ({ day: d.day, seconds: kindsOf(d), runs: 0, lines: 0, langs: {} })), dayKey(new Date()), 18).map((w) => w.map((d) => (d ? Math.min(3, d.seconds) : null))),
  } };
}

async function practice(user: ReadyUser, stage: string | null): Promise<A.Practice> {
  if (await inExam(user)) return { closed: true };
  const [b, s] = await Promise.all([workbook(user, stage && /^\d$/.test(stage) ? Number(stage) : undefined), logicSummary(user.id)]), href = (id: string) => `/problems/${id}`;
  return {
    closed: false, solved: b.solved, total: b.total, week: s.week, next: b.next && { title: b.next.title, where: b.next.where, href: href(b.next.id), half: b.next.half }, shown: b.shown, goal: b.stages[b.shown]!.goal,
    stages: b.stages.map(({ n, name, done, total, open }) => ({ n, name, done, total, open })),
    /** Nothing is locked any more. Phones with an older app still ask. */ levels: b.levels.map((l) => ({ name: l.name, tip: l.tip, open: l.open, done: l.done, problems: l.problems.map((p) => ({ ...p, href: href(p.id) })), need: "" })),
  };
}

/**
 * Apps before 1.4 don't say which version they are and can't tell anyone about a newer one, so a student on one sees it
 * as a notice, which even the first app knows how to show. Its button opens the download on the website.
 */
async function oldApp(): Promise<A.HomeCard[]> {
  if ((await headers()).has("x-app-version") || !isNewer(APP_VERSION, "1.3.0")) return [];
  return [{ kind: "notice", key: `app${APP_VERSION}`, href: GET_APP, className: "App update", author: "CodeCitadel", title: "A new version of the app is ready", text: "Press the button below to download it, then open the file to install it over this one. You stay signed in, and from then on most updates arrive by themselves.", at: new Date().toISOString() }];
}
async function news(q: URLSearchParams): Promise<A.NewsPage> {
  const domain = DOMAINS.find((d) => d.id === q.get("about"))?.id ?? null, { list, more } = await newsFor(domain, Math.min(50, Math.max(0, Number(q.get("page")) || 0)));
  return { more, domains: DOMAINS.map(({ id, name }) => ({ id, name })), list: list.map((n) => ({ url: n.url, domain: n.domain, about: domainOf(n.domain).name, art: domainOf(n.domain).art, title: n.title, summary: n.summary, why: n.why, official: n.official, sites: [{ from: n.from, url: n.url }, ...n.also], at: n.at })) };
}
async function institute(user: ReadyUser): Promise<A.Institute> {
  const [d, att] = await Promise.all([managementHome(user, ""), attendanceHome()]);
  const todo: [number, string, string, string, boolean][] = [
    [d.waiting, "Teachers waiting to be let in", "Approve them to let them work", "/admin/people", false], [att.away, "Students missing class", "Three in a row, or below 75%", "/attendance", true],
    [d.low.length, "Students low in exams", "Below 50% over two exams or more", "/exams", true], [d.quiet.length, "Students who didn't practise", "Nothing in the last seven days", "/students?show=quiet", false],
  ];
  return {
    came: att.percent, practise: d.practising, score: d.average, todo: todo.filter(([n]) => n > 0).map(([count, title, sub, href, bad]) => ({ count, title, sub, href, bad })),
    teachers: d.teachers.map((t) => ({ id: t.id, name: t.name, photo: t.photo, classes: t.classes, students: t.students, came: t.came, practise: t.practising, score: t.average })),
  };
}
async function home(user: ReadyUser): Promise<A.Home> {
  const week = (w: { at: Date | string; title: string; href: string; what: string }[]) => w.map((x) => ({ ...x, at: at(x.at) }));
  if (isLearnerRole(user.role)) {
    const h = await studentHome(user);
    return { kind: "student", classes: h.classes, week: week(h.week), todo: h.todo.map((t) => ({ ...t, due: iso(t.due), urgent: t.urgent || "" })), scores: h.marked.map(({ attempt: a, exam: e }) => ({ id: String(a._id), title: e?.title ?? "Removed exam", percentage: Math.round(a.percentage) })), cards: [...(await oldApp()), ...(await studentCards(user, h))], day: await studentDay(user, h) };
  }
  const h = await teacherHome(user);
  return { kind: "teacher", classes: h.classes, week: week(h.week), students: h.students, liveCode: h.liveCode, review: h.review, running: h.running.map((r) => ({ ...r, end: iso(r.end) })), insights: await insightsFor(user, h.exams), day: await teacherDay(user, h) };
}

/* ---- Classes ---- */
async function classView(user: ReadyUser, id: string, q: URLSearchParams, part?: string, sub?: string) {
  const found = await findClass(id, user);
  if (!found || found.looking) return null;
  const { batch, canTeach } = found, viewer = { id: user.id, canTeach };
  if (!part) {
    const now = new Date();
    const [posts, due, exams, live] = await Promise.all([
      Announcement.find({ batchId: id }).sort({ createdAt: -1 }).limit(50).lean<AnnouncementDoc[]>(),
      Classwork.find({ batch: id, status: "published", dueAt: { $gt: now } }).select("title dueAt").sort({ dueAt: 1 }).limit(5).lean<ClassworkDoc[]>(),
      Exam.find({ batches: id, status: "published", $or: [{ endDate: null }, { endDate: { $gt: now } }] }).sort({ startDate: 1 }).limit(5).lean<ExamDoc[]>(),
      activeSession(batch._id),
    ]);
    const [people, comments] = await Promise.all([User.find({ _id: { $in: posts.map((p) => p.createdBy) } }).select("name photo").lean<UserDoc[]>(), commentsFor(posts.map((p) => p._id), viewer)]);
    const names = new Map(people.map((u) => [String(u._id), u]));
    return {
      head: { id, name: batch.name, section: batch.section ?? "", room: batch.room ?? "", description: batch.description ?? "", code: canTeach ? batch.code : "", students: batch.students.length, canTeach, canComment: canTeach || batch.studentsCanComment !== false, archived: Boolean(batch.archivedAt), live: Boolean(live) },
      posts: posts.map((p) => ({ id: String(p._id), author: names.get(String(p.createdBy))?.name ?? "Teacher", photo: names.get(String(p.createdBy))?.photo, at: at(p.createdAt), title: p.message.startsWith(p.title) ? "" : p.title, ...(p.kind === "off" ? { kind: "timing" as const, off: true as const } : { kind: p.kind }), message: [p.message, ...(p.links ?? []).map((l) => `${l.label}\n${l.url}`), ...(p.files?.length ? [`${plural(p.files.length, "file")} on this one. Open them here: ${SITE_URL}/classes/${id}`] : [])].join("\n\n"), comments: comments.get(String(p._id)) ?? [] })),
      soon: [
        ...exams.map((e) => { const later = +new Date(e.startDate) > +now; return { key: String(e._id), href: `/exams/${e._id}`, title: e.title, at: iso(later ? e.startDate : e.endDate), when: later ? "opens" as const : e.endDate ? "closes" as const : "open" as const }; }),
        ...due.map((w) => ({ key: String(w._id), href: `/classes/${id}/classwork/${w._id}`, title: w.title, at: iso(w.dueAt), when: "due" as const })),
      ].sort((a, b) => +new Date(a.at ?? 8e15) - +new Date(b.at ?? 8e15)),
    } satisfies A.Stream;
  }
  if (part === "classwork" && !sub) {
    const [work, exams, subs] = await Promise.all([
      Classwork.find({ batch: id, ...(canTeach ? {} : { status: "published" }) }).select("type title topic dueAt createdAt status points allowLate practice").sort({ createdAt: -1 }).lean<ClassworkDoc[]>(),
      Exam.find({ batches: id, ...(canTeach ? {} : { status: { $ne: "draft" } }) }).sort({ startDate: -1 }).lean<ExamDoc[]>(),
      Submission.find({ batch: id, ...(canTeach ? { status: { $ne: "draft" } } : { student: user.id }) }).select("classwork status grade").lean<SubmissionDoc[]>(),
    ]);
    const homework = canTeach ? [] : work.filter((w) => w.practice?.length), solved = homework.length ? await doneIn(homework, user.id) : null;
    const status = (w: ClassworkDoc): [string, A.Tone] => {
      if (w.status === "draft") return ["Draft", "neutral"];
      if (w.type === "material") return ["", "neutral"];
      const own = subs.filter((s) => String(s.classwork) === String(w._id)), s = own[0];
      if (canTeach) return [`${own.length} of ${batch.students.length} in`, "neutral"];
      if (s?.status === "returned") return [s.grade !== null ? `${s.grade}/${w.points}` : "Returned", "brand"];
      if (s?.status === "turned_in") return ["Turned in", "brand"];
      const mine = solved?.get(String(w._id));
      if (mine) return [`${mine.done} of ${mine.total} solved`, isPast(w.dueAt) ? "danger" : "warn"];
      return isPast(w.dueAt) ? ["Missing", "danger"] : ["To do", "warn"];
    };
    return {
      work: work.map((w) => { const [text, tone] = status(w); return { id: String(w._id), type: w.type, title: w.title, topic: w.topic ?? "", due: iso(w.dueAt), posted: at(w.createdAt), status: text, tone }; }),
      exams: exams.map((e) => ({ id: String(e._id), title: e.title, starts: at(e.startDate), minutes: e.duration, draft: e.status === "draft" })),
    } satisfies A.Classwork;
  }
  if (part === "classwork" && sub) {
    const w = isValidObjectId(sub) ? await Classwork.findOne({ _id: sub, batch: id }).lean<ClassworkDoc>() : null;
    if (!w || (w.status === "draft" && !canTeach)) return null;
    const shape = (s: SubmissionDoc): A.Submission => ({ status: s.status, text: s.text ?? "", links: links(s.links), late: Boolean(s.late), at: iso(s.turnedInAt), grade: s.grade ?? null, feedback: s.feedback ?? "", tests: s.check ? { passed: s.check.passed, total: s.check.total } : null });
    const teach = canTeach && w.type === "assignment";
    const [pub, priv, subs, people] = await Promise.all([
      commentsFor([w._id], viewer), canTeach ? null : commentsFor([w._id], viewer, user.id),
      Submission.find({ classwork: sub, ...(canTeach ? {} : { student: user.id }) }).lean<SubmissionDoc[]>(),
      teach ? User.find({ _id: { $in: batch.students } }).select("name photo").sort({ name: 1 }).lean<UserDoc[]>() : [],
    ]);
    // Only the students who wrote something privately, so a big class doesn't mean a query each.
    const asked = teach ? (await Comment.distinct("privateFor", { parent: sub, privateFor: { $ne: null } })).map(String) : [];
    const asides = new Map(await Promise.all(asked.map(async (s) => [s, (await commentsFor([w._id], viewer, s)).get(sub) ?? []] as const)));
    const byStudent = new Map(subs.map((s) => [String(s.student), s])), hw = w.practice?.length ? await progressOf(w, canTeach ? people.map((p) => String(p._id)) : [user.id]) : null, own = hw && !canTeach ? hw.of(user.id) : null, review = subs[0]?.aiReview;
    const lessons = w.courseId ? await courseProgressFor(w, canTeach ? people.map((p) => String(p._id)) : [user.id]) : null;
    return {
      id: sub, classId: id, type: w.type, title: w.title, instructions: w.notebook ? notebookHtmlToText(w.instructions ?? "") : w.instructions ?? "", links: links(w.links), points: w.points ?? null, due: iso(w.dueAt), allowLate: Boolean(w.allowLate), draft: w.status === "draft", posted: at(w.createdAt),
      canTeach, canComment: canTeach || batch.studentsCanComment !== false, comments: pub.get(sub) ?? [], privateComments: priv?.get(sub) ?? [],
      coding: w.code ? { lang: langOf(w.code.lang)?.name ?? w.code.lang, tests: w.code.tests.length } : null,
      homework: hw && { done: own?.done ?? 0, total: hw.items.length, items: hw.items.map((i, n) => ({ key: i.key, title: i.title, about: `${i.kind}, ${i.where}`, href: i.href, state: own?.cells[n]!.state ?? "" as const })), solved: canTeach ? Object.fromEntries(people.map((p) => [String(p._id), hw.of(String(p._id)).done])) : {} },
      notebook: w.notebook ? { topics: w.notebook.topics ?? [], criteria: w.notebook.criteria ?? [], first: !canTeach && review ? { marks: review.marks, max: review.maxMarks, summary: review.summary } : null } : null,
      course: lessons && { id: String(w.courseId), title: lessons.course.title, ...(({ done, total, all }) => ({ done, total, all }))(lessons.of(canTeach ? "" : user.id)), finished: canTeach ? people.filter((p) => lessons.of(String(p._id)).all).length : 0 },
      mine: !canTeach && subs[0] ? shape(subs[0]) : null,
      // A student's unfinished draft stays private until they turn it in, as on the website.
      students: people.map((p) => { const s = byStudent.get(String(p._id)); return { id: String(p._id), name: p.name, photo: p.photo, submission: s && s.status !== "draft" ? shape(s) : null, comments: asides.get(String(p._id)) ?? [] }; }),
    } satisfies A.Work;
  }
  if (part === "attendance") return attendance(user, batch, canTeach, q.get("day"));
  if (part === "syllabus") {
    const [subject, progress, plan] = await Promise.all([subjectOf(batch), progressIn(batch._id), planView(batch._id, batch.students, user, canTeach)]), student = isLearnerRole(user.role);
    const mine = progress.find((p) => String(p.studentId) === user.id), steps = new Set(mine?.completedSteps), seen = new Set(mine?.completedLectures.map(String)), tasks = new Set(mine?.completedAssignmentTasks);
    const ordered = <T extends { order: number }>(l: T[] | undefined) => [...(l ?? [])].sort((a, b) => a.order - b.order);
    return {
      // Phones with an older app don't know recordings yet, so they get the first one as the day's link.
      plan: plan && { ...plan, days: plan.days.map((d) => ({ ...d, link: d.link || (d.videos[0] ? `https://youtu.be/${d.videos[0].video}` : "") })) }, choices: plan || user.role !== "admin" ? [] : planChoices(), student, subject: subject?.name ?? null, classSize: batch.students.length,
      lectures: [...batch.lectures].sort((a, b) => +new Date(b.date) - +new Date(a.date)).map((l) => ({ id: String(l._id), title: l.title, description: l.description ?? "", at: at(l.date), video: youtubeId(l.youtubeUrl ?? "") ? `https://youtu.be/${youtubeId(l.youtubeUrl)}` : l.youtubeUrl ?? "", notes: l.notesUrl ?? "", done: seen.has(String(l._id)) })),
      modules: ordered(subject?.modules).map((m) => ({ id: String(m._id), title: m.title, description: m.description ?? "", steps: m.roadmapSteps.map((s) => ({ text: s, done: steps.has(s), classDone: canTeach ? progress.filter((p) => p.completedSteps.includes(s)).length : 0 })) })),
      practice: ordered(subject?.assignments).map((a) => {
        const s = mine?.assignmentSubmissions.find((x) => x.assignmentCode === a.code), e = s?.evaluation;
        return { code: a.code, title: a.title, level: a.level, objective: a.objective ?? "", bonus: a.bonusChallenge ?? "", parts: a.parts.map((p, pi) => ({ title: p.title, tasks: p.tasks.map((t, ti) => { const key = `${a.code}::${pi}::${ti}`; return { key, text: t, done: tasks.has(key) }; }) })), submitted: Boolean(s), result: e ? { percentage: e.percentage, grade: e.grade, summary: e.summary, improvements: e.improvements ?? [] } : null };
      }),
    } satisfies A.Syllabus;
  }
  if (part === "people") {
    const [teacher, students] = await Promise.all([User.findById(batch.teacherId).select("name photo").lean<UserDoc>(), User.find({ _id: { $in: batch.students } }).select("name email photo").sort({ name: 1 }).lean<UserDoc[]>()]);
    return { teacher: teacher?.name ?? "Teacher left", teacherPhoto: teacher?.photo, students: students.map((s) => ({ id: String(s._id), name: s.name, photo: s.photo, email: canTeach ? s.email : "", me: String(s._id) === user.id })) } satisfies A.People;
  }
  if (part === "notes") {
    const notes = await ClassroomNote.find({ batch: id, status: "ready", isPublished: { $ne: false } }).sort({ date: -1 }).limit(60).lean<NoteDoc[]>();
    return notes.map((n) => ({ id: String(n._id), title: n.title, at: at(n.date), summary: n.summary ?? "", keyPoints: n.keyPoints ?? [], code: (n.codeExamples ?? []).map((c) => ({ title: c.title, code: c.code, explanation: c.explanation ?? "" })), revision: n.quickRevision ?? [] })) satisfies A.Note[];
  }
  return null;
}

/* ---- Exams ---- */
async function exams(user: ReadyUser): Promise<A.ExamRow[]> {
  const row = (e: ExamDoc, tag: string, tone: A.Tone): A.ExamRow => ({ id: String(e._id), title: e.title, subject: e.subject, questions: e.questionCount, minutes: e.duration, phase: examPhase(e), starts: at(e.startDate), ends: iso(e.endDate), tag, tone });
  if (isLearnerRole(user.role) || user.role === "fellowship") return (await examsForStudent(user)).map(({ exam: e, phase, attempt: a }) => a?.status === "in-progress" ? row(e, "In progress", "warn") : a ? row(e, `${Math.round(a.percentage)}%`, "brand") : phase === "open" ? row(e, "To do", "warn") : row(e, phase === "closed" ? "Not taken" : "", "neutral"));
  const list = await Exam.find(user.role === "admin" ? {} : { teacherId: user.id }).sort({ startDate: -1 }).limit(300).lean<ExamDoc[]>();
  const attempts = await Attempt.find({ examId: { $in: list.map((e) => e._id) } }).select("examId status").lean<AttemptDoc[]>(), byExam = Map.groupBy(attempts, (a) => String(a.examId));
  return list.map((e) => { const own = byExam.get(String(e._id)) ?? [], now = own.filter((a) => a.status === "in-progress").length; return now ? row(e, `${now} writing now`, "brand") : row(e, `${own.length} ${own.length === 1 ? "attempt" : "attempts"}`, "neutral"); });
}
async function exam(user: ReadyUser, id: string): Promise<A.ExamLobby | A.ExamStaff | null> {
  const e = await findExam(id);
  if (!e) return null;
  const base = { id, title: e.title, subject: e.subject, phase: examPhase(e), starts: at(e.startDate), ends: iso(e.endDate), questions: e.questionCount, minutes: e.duration, marks: e.totalMarks };
  if (isStaff(user)) {
    if (!ownsExam(e, user)) return null;
    const { rows } = await examResults(e);
    return { kind: "staff", ...base, rows: rows.map((r) => ({ id: r.id, name: r.name, score: r.score, total: r.total, percentage: r.percentage, toMark: r.toMark, band: r.band })) };
  }
  if (!(await studentCanOpen(e, user))) return null;
  const a = await Attempt.findOne({ examId: id, studentId: user.id }).select("attemptNo status").lean<AttemptDoc>();
  const used = a ? a.attemptNo ?? 1 : 0, left = attemptsAllowed(e) - used;
  return { kind: "lobby", ...base, description: e.description ?? "", pass: e.passingMarks, negative: e.negativeMarking ?? 0, monitoring: defaultMonitoring(e), violationLimit: e.violationLimit ?? 0, attemptId: a ? String(a._id) : null, working: a?.status === "in-progress", used, left: Number.isFinite(left) ? left : null };
}
async function results(user: ReadyUser): Promise<A.ResultRow[]> {
  return (await resultsForStudent(user.id)).map(({ attempt: a, exam: e, pending }) => ({ id: String(a._id), title: e?.title ?? "Removed exam", subject: e?.subject ?? "", percentage: Math.round(a.percentage), score: a.score, total: a.totalMarks, at: iso(a.submittedAt), attemptNo: a.attemptNo ?? 1, pending, open: Boolean(e) }));
}
async function attempt(user: ReadyUser, id: string): Promise<A.AttemptView | null> {
  const r = await attemptForPage(id, user);
  if (!r) return null;
  const { attempt: a, exam: e, staff, showKey } = r, working = a.status === "in-progress";
  return {
    id, examId: String(e._id), title: e.title, student: r.student?.name ?? "Removed student", staff, working, score: a.score, total: a.totalMarks, percentage: Math.round(a.percentage), passed: a.score >= e.passingMarks, waiting: r.items.filter((x) => x.a.needsReview).length,
    correct: a.correctCount, wrong: a.wrongCount, skipped: a.skippedCount, seconds: a.timeTaken, at: iso(a.submittedAt), showKey, keyRule: showKey ? "" : e.answerVisibility === "never" ? "never" : e.writing || examPhase(e) !== "closed" ? "later" : "", canMark: staff && !r.archived && !working, aiFeedback: await feedbackFor(r), reason: staff ? "" : a.submitReason ?? "",
    // While the exam is being written nothing is sent, and afterwards the key only if the teacher's rule allows it.
    items: working ? [] : r.items.map(({ a: ans, q }, i) => {
      const coding = q.questionType === "practical", skipped = coding ? !ans.submittedCode?.trim() : !ans.selectedAnswer, show = showKey || coding || skipped;
      return {
        id: String(q._id), n: i + 1, text: q.question, imageUrl: q.imageUrl ?? "", code: coding ? "" : q.codeSnippet ?? "", coding, options: q.options.map((o) => ({ id: o.id, text: o.text })), chosen: ans.selectedAnswer ?? "", right: showKey ? q.correctAnswer ?? "" : "", answerCode: ans.submittedCode ?? "",
        verdict: !show ? "" : skipped ? "Skipped" : ans.needsReview ? "Being marked" : `${ans.marksEarned} of ${q.marks} marks`, tone: !show || skipped ? "neutral" : ans.needsReview ? "warn" : ans.isCorrect ? "brand" : ans.marksEarned ? "warn" : "danger",
        marks: show ? ans.marksEarned ?? 0 : 0, max: q.marks, feedback: ans.aiFeedback ?? "", byAi: ans.gradedBy === "ai", explanation: showKey ? q.explanation ?? "" : "",
      } satisfies A.AttemptView["items"][number];
    }),
  };
}

/* ---- Courses ---- */
const courseCard = ({ id, topic, title, summary, level, art, published, by, students, count, seconds, mine }: CourseCard): A.CourseCard => ({ id, topic, title, summary, level: COURSE_LEVELS[level] ?? "", art, published, by, students, count, seconds, mine: mine && { done: mine.done, percent: mine.percent, next: mine.next, title: mine.title } });
const parts = (s: { name: string; items: A.LessonRow[] }[]) => s.map((x) => ({ name: x.name, items: x.items.map(({ id, title, video, seconds }) => ({ id, title, video, seconds })) }));
async function course(user: ReadyUser, id: string): Promise<A.CoursePage | null> {
  const c = await courseFor(user, id);
  return c && { ...courseCard(c), learn: c.learn, photo: c.photo, done: c.done, canEdit: c.canEdit, sections: parts(c.sections), learners: isStaff(user) ? await learnersOf(user, id) : [] };
}
/** The website's blocks, without the kinds that only its own chapters have. */
const pieces = (l: Block[]): A.Piece[] => l.flatMap((b): A.Piece[] => b.t === "graph" ? [{ t: "graph", plan: planOfGraph(b), caption: b.caption }] : b.t === "code" ? [{ t: "code", text: b.sql, lang: b.lang ?? "text" }] : b.t === "note" ? [{ t: "note", kind: b.kind, blocks: pieces(b.blocks) }] : b.t === "ask" || b.t === "try" ? [{ t: "ask", q: b.q, blocks: pieces(b.blocks) }] : b.t === "art" ? [] : [b as A.Piece]);
async function lesson(user: ReadyUser, id: string, which: string): Promise<A.Lesson | null> {
  const v = await lessonFor(user, id, which); if (!v) return null;
  const { course: c, lesson: l, n, start, done, before, after } = v;
  return { id: l.id, section: l.section, title: l.title, video: l.video, notes: pieces(pageOfNotes(l.notes)), links: links(l.links), n, start, done, before, after, course: { id: c.id, title: c.title, art: c.art, count: c.count, sections: parts(c.sections) } };
}

/* ---- Messages ---- */
async function chats(user: ReadyUser): Promise<A.Chats> {
  const shut = await messagesShut(user); if (shut) return { shut, rows: [], aethria: null };
  const rows = await chatRows(user);
  return { shut, rows, aethria: await aethriaFor(user, rows) };
}
async function chat(user: ReadyUser, id: string, q: URLSearchParams): Promise<A.Chat | null> {
  if (await messagesShut(user)) throw new UserError("Messages are closed to you right now.");
  const one = (k: string) => { const v = q.get(k); return v && isValidObjectId(v) ? v : undefined; };
  return isValidObjectId(id) ? inWords(await chatWith(user, id, { after: one("after"), before: one("before") })) : null;
}

/* ---- Community ---- */
async function community(user: ReadyUser, q: URLSearchParams, id?: string, sub?: string) {
  await refuseInExam(user);
  if (!id) {
    const tab = q.get("tab") ?? "all", query = { tab, tag: q.get("tag")?.slice(0, 30) || undefined, by: q.get("by") ?? undefined, before: q.get("before") ?? undefined };
    const page = await feed(user, query, false);
    // The app shows words and nothing inside them, so what a post passes on is written under its words.
    return { ...page, posts: page.posts.map((p) => (p.repost ? { ...p, text: `${p.text}\n\n${p.repost.author.name}: “${p.repost.text.slice(0, 280)}”` } : p)) } satisfies A.FeedPage;
  }
  if (id === "around") { const [near, unread] = await Promise.all([around(user), unreadChats(user)]); return { ...near, unread } satisfies A.Around; }
  if (id === "activity") return (await activity(user)).flatMap((r) => (r.kind === "repost" || r.kind === "react" || r.kind === "mention" ? [] : [{ ...r, kind: r.kind, at: at(r.at) }])) satisfies A.Activity[];
  if (id === "reports") return isStaff(user) ? reported(user) : null;
  if (id === "people" && sub) { const p = await profile(sub, user); return p && ({ ...p, since: at(p.since) } satisfies A.Profile); }
  const post = await onePost(id, user);
  return post && { post, replies: await repliesTo(id, user) };
}
