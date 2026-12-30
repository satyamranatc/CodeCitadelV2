"use server";
import { after } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { run, runWithPermission, UserError, zId, zOptional, zText } from "@/lib/action";
import { generateQuestions } from "@/lib/ai";
import { canCheck } from "@/lib/checks";
import { AUTO_CLOSE_HOURS, AUTO_CLOSE_MS, effectiveCloseAt } from "@/lib/exam-core";
import { fmtDateTime, fromLocalInput } from "@/lib/format";
import { deed } from "@/lib/log";
import { Attempt, AttemptArchive, Batch, Exam, ExamNote, MonitorEvent, Question, Subject, User } from "@/lib/models";
import { onlyNew, pickFor, type Asked } from "@/lib/question-bank";
import { parseRow } from "@/lib/question-import";
import type { Permission } from "@/lib/rbac";
import { rateLimit } from "@/lib/rate-limit";
import { LEVELS } from "@/lib/self-practice";
import type { AttemptDoc, BatchDoc, QuestionDoc, SubjectDoc, UserDoc } from "@/lib/types";
import { examForStaff, finalize, openAttempt, questionsOf, recompute, refreshExamTotals, resultReady, type Paper } from "../exams";
import { beginFeedback, finishExam, reportRecent } from "../feedback";
import { mailExam } from "../email-notify";
import { push } from "../push";
import { askedBefore, bankOf, withMisses } from "../question-bank";

/** Asked as a permission, so taking it away from one teacher really stops them. Each exam still checks whose it is. */
const MANAGE: Permission[] = ["exams:manage"];
const refresh = (id: string) => revalidatePath(`/exams/${id}`, "layout");
const zLocal = z.string().regex(/^\d{4}-\d\d-\d\dT\d\d:\d\d$/, "Enter a valid date and time.");

export async function saveExam(input: unknown) {
  const schema = z.object({
    id: zId.optional(), kind: z.enum(["exam", "quiz"]), title: zText(200, "Title"), subject: zText(100, "Subject"), description: zOptional(2000),
    duration: z.number("Enter the duration in minutes.").int().min(1, "Duration must be at least 1 minute.").max(600, "Duration can be at most 600 minutes."),
    startDate: zLocal, endDate: z.union([zLocal, z.literal("")]).default(""), examType: z.enum(["classroom", "open"]), batches: z.array(zId).max(50).default([]),
    passingPercent: z.number().min(0).max(100).default(40), negativeMarking: z.number().min(0).max(10).default(0), maxAttempts: z.number().int().min(0).max(20).default(1),
    shuffleQuestions: z.boolean(), shuffleOptions: z.boolean(), monitoring: z.enum(["off", "standard", "strict"]), violationLimit: z.number().int().min(0).max(100).default(0),
    answerVisibility: z.enum(["after-submit", "after-close", "never"]), programmingLanguage: zOptional(40),
  });
  return runWithPermission(MANAGE, schema, input, async ({ id, startDate, endDate, batches, passingPercent, ...d }, user) => {
    const start = fromLocalInput(startDate), rawEnd = endDate ? fromLocalInput(endDate) : null;
    if (rawEnd && rawEnd <= start) throw new UserError("The closing time must be after the opening time.");
    if (rawEnd && +rawEnd > +start + AUTO_CLOSE_MS) throw new UserError(`Exams and quizzes auto-close at most ${AUTO_CLOSE_HOURS} hours after opening.`);
    const end = rawEnd ?? new Date(+start + AUTO_CLOSE_MS);
    if (d.examType === "classroom" && !batches.length) throw new UserError("Choose at least one class, or switch visibility to Everyone on CodeCitadel.");
    const classes = await Batch.find({ _id: { $in: batches }, ...(user.role !== "admin" && { teacherId: user.id }) }).select("name").lean();
    if (classes.length !== new Set(batches).size) throw new UserError("You can only assign exams to your own classes.");
    const existing = id ? await examForStaff(id, user) : null;
    const doc = {
      ...d, startDate: start, endDate: end, batches: d.examType === "open" ? [] : classes.map((c) => c._id),
      class: d.examType === "open" ? "Open" : classes.map((c) => c.name).join(", ").slice(0, 200), programmingLanguage: d.programmingLanguage || "python",
      passingPercent, passingMarks: Math.round(((existing?.totalMarks ?? 0) * passingPercent) / 100), expiresAt: null,
    };
    if (id) await Exam.updateOne({ _id: id }, doc);
    else id = String((await Exam.create({ ...doc, teacherId: user.id, status: "draft" }))._id);
    revalidatePath("/exams");
    refresh(id);
    return { message: existing ? "Settings saved" : "Draft created. Add your questions next.", data: { id } };
  });
}

export async function setExamStatus(input: unknown) {
  return runWithPermission(MANAGE, z.object({ id: zId, status: z.enum(["draft", "published", "expired"]) }), input, async ({ id, status }, user) => {
    const exam = await examForStaff(id, user);
    if (status === "published" && !(await Question.exists({ examId: id }))) throw new UserError("Add at least one question before publishing.");
    if (status === "draft" && (await Attempt.exists({ examId: id }))) throw new UserError("Students have already started, so this can't go back to draft. Close it instead.");
    // Re-opening an exam whose 36-hour window has passed starts a fresh 36-hour window.
    const now = Date.now();
    const closeAt = effectiveCloseAt({ ...exam, status: "published" });
    const reopen = status === "published" && (exam.status === "expired" || (closeAt !== null && closeAt <= now));
    const closingNow = status === "expired" && (!exam.endDate || +new Date(exam.endDate) > now);
    await Exam.updateOne({ _id: id }, {
      status, expiresAt: null, /** The teacher's own word opens the answers, even while someone is still writing. */ answersOpen: status === "expired",
      ...(reopen && { startDate: new Date(now), endDate: new Date(now + AUTO_CLOSE_MS) }),
      ...(closingNow && { endDate: new Date(now) }),
    });
    // Results that waited for the exam to close are open now, so each student hears how it went.
    if (status === "expired") after(() => reportRecent({ exam: id, until: Date.now() + 40_000 }));
    const opens = +new Date(exam.startDate);
    if (status === "published" && exam.status !== "published" && exam.batches.length) {
      push(async () => (await Batch.find({ _id: { $in: exam.batches } }).select("students").lean<BatchDoc[]>()).flatMap((b) => b.students), { title: `New ${exam.kind === "quiz" ? "quiz" : "exam"}: ${exam.title}`, body: opens > Date.now() ? `Opens ${fmtDateTime(opens)}.` : "It is open now.", href: `/exams/${id}`, channel: "reminders", tag: `exam:${id}` });
      mailExam(reopen ? { ...exam, startDate: new Date(now) } : exam);
    }
    revalidatePath("/exams"); refresh(id);
    return { message: { draft: "Moved to drafts", published: "Published", expired: "Closed. No new attempts can start." }[status] };
  });
}
export async function deleteExam(input: unknown) {
  return runWithPermission(MANAGE, z.object({ id: zId }), input, async ({ id }, user) => {
    const { title } = await examForStaff(id, user);
    await Promise.all([
      Question.deleteMany({ examId: id }),
      Attempt.deleteMany({ examId: id }),
      AttemptArchive.deleteMany({ examId: id }),
      MonitorEvent.deleteMany({ examId: id }),
      ExamNote.deleteMany({ exam: id }),
      Exam.deleteOne({ _id: id }),
    ]);
    await deed(user, `Deleted the exam “${title}” and its results`);
    revalidatePath("/exams");
    return { message: "Exam deleted" };
  });
}
export async function duplicateExam(input: unknown) {
  return runWithPermission(MANAGE, z.object({ id: zId }), input, async ({ id }, user) => {
    const { _id, createdAt: _c, ...exam } = await examForStaff(id, user);
    // A copy of a "Try by yourself" level is an ordinary exam, or the subject would have that level twice.
    const copy = await Exam.create({ ...exam, selfPractice: false, level: undefined, levelLabel: undefined, title: `${exam.title} (copy)`.slice(0, 200), teacherId: user.id, status: "draft", answersOpen: false, startDate: new Date(), endDate: null, expiresAt: null });
    const qs = await questionsOf(_id);
    await Question.insertMany(qs.map(({ _id: _q, createdAt: _t, ...q }, i) => ({ ...q, examId: copy._id, createdAt: new Date(Date.now() + i) })));
    revalidatePath("/exams");
    return { message: "Copied as a new draft", data: { id: String(copy._id) } };
  });
}

/** Starts one of the five "Try by yourself" levels of a subject as a draft. The admin adds its questions and publishes it like any exam. */
export async function makeLevel(input: unknown) {
  return run(["admin"], z.object({ subject: zText(100, "Subject"), level: z.number().int().min(1).max(5) }), input, async ({ subject, level }, user) => {
    const known = await Subject.findOne({ name: subject }).select("name").lean<SubjectDoc>(), step = LEVELS[level - 1]!;
    if (!known) throw new UserError("That subject isn't here any more. Reload the page.");
    if (await Exam.exists({ selfPractice: true, subject: known.name, level })) throw new UserError("This level is made already. Reload the page.");
    await Exam.create({
      title: `${known.name}: ${step.label}`, subject: known.name, description: step.about, class: "Open", teacherId: user.id, kind: "quiz", selfPractice: true, level, levelLabel: step.label,
      examType: "open", batches: [], status: "draft", duration: 30, startDate: new Date(), endDate: null, passingPercent: 40, passingMarks: 0, maxAttempts: 0, monitoring: "off", shuffleQuestions: true, shuffleOptions: true, answerVisibility: "after-submit",
    });
    revalidatePath("/exams");
    return { message: `${step.label} is a draft now. Open it to add questions, then publish.` };
  });
}

/* ---- Questions ---- */
const zQuestion = z.object({
  question: zText(8000, "Question"), questionType: z.enum(["text", "code", "practical"]), codeSnippet: z.string().max(10_000).default(""),
  options: z.array(z.object({ id: z.enum(["A", "B", "C", "D", "E"]), text: zText(1000, "Each option") })).max(5).default([]), correctAnswer: z.string().default(""),
  testCases: z.array(z.object({ input: z.string().max(4000).default(""), output: zText(4000, "Expected output"), isSample: z.boolean() })).max(20).default([]),
  marks: z.number("Enter the marks.").min(0.5, "Marks must be at least 0.5.").max(100), negativeMark: z.number().min(0).max(100).default(0),
  difficulty: z.enum(["easy", "medium", "hard"]), explanation: zOptional(8000),
}).superRefine((q, ctx) => {
  const fail = (message: string) => ctx.addIssue({ code: "custom", message });
  if (q.questionType === "practical") { if (!q.testCases.length) fail("Add at least one test case so the code can be checked."); }
  else if (q.options.length < 2) fail("Add at least two options.");
  else if (!q.options.some((o) => o.id === q.correctAnswer)) fail("Mark which option is correct.");
});
async function assertEditable(examId: string, user: Parameters<typeof examForStaff>[1]) {
  await examForStaff(examId, user);
  if (await Attempt.exists({ examId })) throw new UserError("Students have already started this exam, so its questions are locked. Duplicate it to make changes.");
}
export async function saveQuestion(input: unknown) {
  return runWithPermission(MANAGE, z.object({ examId: zId, questionId: zId.optional(), data: zQuestion }), input, async ({ examId, questionId, data }, user) => {
    await assertEditable(examId, user);
    const doc = data.questionType === "practical" ? { ...data, options: [], correctAnswer: "" } : { ...data, testCases: [] };
    if (questionId) await Question.updateOne({ _id: questionId, examId }, doc);
    else await Question.create({ ...doc, examId });
    await refreshExamTotals(examId); refresh(examId);
    return { message: questionId ? "Question saved" : "Question added" };
  });
}
export async function deleteQuestion(input: unknown) {
  return runWithPermission(MANAGE, z.object({ examId: zId, questionId: zId }), input, async ({ examId, questionId }, user) => {
    await assertEditable(examId, user);
    await Question.deleteOne({ _id: questionId, examId });
    await refreshExamTotals(examId); refresh(examId);
    return { message: "Question deleted" };
  });
}
export async function importQuestions(input: unknown) {
  return runWithPermission(MANAGE, z.object({ examId: zId, rows: z.array(z.record(z.string(), z.unknown())).min(1, "That file has no rows.").max(2000, "Import at most 2000 rows at a time.") }), input, async ({ examId, rows }, user) => {
    await assertEditable(examId, user);
    const parsed = rows.map(parseRow);
    const good = parsed.flatMap((r) => (r.ok ? [r.question] : []));
    const skipped = parsed.flatMap((r, i) => (r.ok ? [] : [`Row ${i + 2}: ${r.reason}`]));
    if (!good.length) throw new UserError(`Nothing could be imported. ${skipped[0]}.`);
    await Question.insertMany(good.map((q, i) => ({ ...q, examId, createdAt: new Date(Date.now() + i) })));
    await refreshExamTotals(examId); refresh(examId);
    return { message: `${good.length} imported${skipped.length ? `, ${skipped.length} skipped` : ""}`, data: { skipped: skipped.slice(0, 50) } };
  });
}
export async function copyFromBank(input: unknown) {
  return runWithPermission(MANAGE, z.object({ examId: zId, questionIds: z.array(zId).min(1, "Choose at least one question.").max(1000, "Add at most 1000 questions at a time.") }), input, async ({ examId, questionIds }, user) => {
    await assertEditable(examId, user);
    const own = await Exam.find(user.role === "admin" ? {} : { teacherId: user.id }).distinct("_id");
    const [found, here] = await Promise.all([Question.find({ _id: { $in: questionIds }, examId: { $in: own } }).lean<QuestionDoc[]>(), questionsOf(examId)]), qs = onlyNew(found, here), left = found.length - qs.length;
    if (!qs.length) throw new UserError("This exam already has those questions.");
    await Question.insertMany(qs.map(({ _id: _q, createdAt: _t, ...q }, i) => ({ ...q, examId, createdAt: new Date(Date.now() + i) })));
    await refreshExamTotals(examId); refresh(examId);
    return { message: `${qs.length} ${qs.length === 1 ? "question" : "questions"} added${left ? `. ${left} left out, because the exam has ${left === 1 ? "it" : "them"} already` : ""}` };
  });
}
/** Makes a draft out of earlier tests, or fills one up. A question that was in several of them, or is only worded differently, comes once. */
export async function testFromOld(input: unknown) {
  const schema = z.object({ from: z.array(zId).min(1, "Tick at least one test.").max(100), count: z.number("Enter how many questions.").int().min(1, "Ask for at least one question.").max(200, "A test can take at most 200 questions this way."), kind: z.enum(["all", "mcq", "coding"]), order: z.enum(["mix", "hard", "rest"]), title: zOptional(200), into: zId.optional() });
  return runWithPermission(MANAGE, schema, input, async ({ from, count, kind, order, title, into }, user) => {
    if (into) await assertEditable(into, user); else if (!title) throw new UserError("Give the new test a name.");
    const bank = await bankOf(user), newest = bank.exams.find((e) => from.includes(String(e._id)));
    if (!newest || from.some((id) => !bank.exams.some((e) => String(e._id) === id))) throw new UserError("One of those tests was deleted. Reload the page.");
    const here = into ? await questionsOf(into) : [], chosen = bank.list.filter((x) => x.exams.some((e) => from.includes(e)) && (kind === "all" || (x.q.questionType === "practical") === (kind === "coding")));
    const fresh = new Set(onlyNew(chosen.map((x) => x.q), here)), pool = chosen.filter((x) => fresh.has(x.q)), picked = pickFor(order === "hard" ? await withMisses(pool) : pool.map((x) => ({ ...x, wrong: null })), from, count, order);
    if (!picked.length) throw new UserError(into ? "This exam already has every question of that kind from those tests." : "Those tests have no questions of that kind.");
    let id = into, pass = 0;
    if (!id) {
      const { _id: _o, createdAt: _c, ...like } = await examForStaff(String(newest._id), user);
      pass = like.totalMarks ? like.passingMarks / like.totalMarks : 0.4;
      id = String((await Exam.create({ ...like, selfPractice: false, level: undefined, levelLabel: undefined, title, teacherId: user.id, status: "draft", startDate: new Date(), endDate: null, expiresAt: null }))._id);
    }
    const full = new Map((await Question.find({ _id: { $in: picked.map((x) => x.q._id) } }).lean<QuestionDoc[]>()).map((q) => [String(q._id), q]));
    await Question.insertMany(picked.flatMap((x) => full.get(String(x.q._id)) ?? []).map(({ _id: _q, createdAt: _t, ...q }, i) => ({ ...q, examId: id, createdAt: new Date(Date.now() + i) })));
    await refreshExamTotals(id);
    // The pass mark is kept as a share of the paper, because this paper has another size.
    if (!into) await Exam.updateOne({ _id: id }, { passingMarks: Math.round(pass * picked.reduce((n, x) => n + x.q.marks, 0)) });
    revalidatePath("/exams"); refresh(id);
    return { message: `${picked.length} ${picked.length === 1 ? "question" : "questions"} added.${picked.length < count ? ` That is every different one there is.` : ""}${into ? "" : " Check the class and the time in Settings, then publish."}`, data: { id } };
  });
}
export async function generateWithAi(input: unknown) {
  const schema = z.object({ examId: zId, topic: zText(12_000, "Topic or notes"), mcqCount: z.number().int().min(0).max(100, "Draft at most 100 multiple choice questions at a time."), codeCount: z.number().int().min(0).max(5), difficulty: z.enum(["easy", "medium", "hard"]) });
  return runWithPermission(MANAGE, schema, input, async ({ examId, topic, mcqCount, codeCount, difficulty }, user) => {
    if (!mcqCount && !codeCount) throw new UserError("Ask for at least one question.");
    await assertEditable(examId, user);
    await rateLimit("ai", user.id, 20, 3600);
    const exam = await examForStaff(examId, user);
    const lang = exam.programmingLanguage || "python", [before, here] = await Promise.all([askedBefore(user, exam.subject, topic), questionsOf(examId)]), made = await generateQuestions({ topic, mcqCount, codeCount, difficulty, subject: exam.subject, language: lang, avoid: before.near });
    const all = [
      ...made.mcq.map((q) => ({ ...q, questionType: "text", marks: 1 })),
      ...made.coding.map(({ starterCode, solution, explanation, ...q }) => ({ ...q, explanation: [solution, explanation && `${/^(python|ruby)$/.test(lang) ? "#" : "//"} ${explanation.replace(/\s+/g, " ")}`].filter(Boolean).join("\n\n"), codeSnippet: starterCode, questionType: "practical", marks: 5, testCases: q.testCases.map((t, i) => ({ ...t, isSample: i === 0 })) })),
    ];
    if (!all.length) throw new UserError("The AI returned no questions. Try giving it more detail.");
    // It is asked not to repeat itself, and it still does now and then.
    const docs = onlyNew(all as (Asked & (typeof all)[number])[], [...before.rows, ...here]), again = all.length - docs.length;
    if (!docs.length) throw new UserError("The AI only wrote questions you already have. Add more detail, or ask about a smaller part of the topic.");
    await Question.insertMany(docs.map((q, i) => ({ ...q, examId, difficulty, createdAt: new Date(Date.now() + i) })));
    await refreshExamTotals(examId); refresh(examId);
    // The teacher's browser runs each solution against its own tests, because nothing is ever run on our servers.
    const toRun = canCheck(lang) ? made.coding.filter((q) => q.solution.trim() && docs.some((d) => d.question === q.question)).map((q) => ({ text: q.question, solution: q.solution, tests: q.testCases })) : [];
    const short = mcqCount + codeCount - all.length;
    return { message: `${docs.length} ${docs.length === 1 ? "question" : "questions"} added.${again ? ` ${again} left out, because you have asked ${again === 1 ? "it" : "them"} before.` : ""} ${short > 0 ? `There wasn’t time for the other ${short}, so draft again for more.` : "Read each one before you publish."}`, data: { lang, toRun } };
  });
}

/* ---- Taking and supervising ---- */
export async function beginAttempt(input: unknown) {
  return run<z.ZodObject<{ examId: typeof zId; deviceId: z.ZodString }>, Paper>(["student", "fellowship"], z.object({ examId: zId, deviceId: z.string().min(8).max(64) }), input,
    async ({ examId, deviceId }, user) => ({ data: await openAttempt(examId, user, deviceId) }));
}
export async function superviseAttempt(input: unknown) {
  const schema = z.discriminatedUnion("action", [
    z.object({ action: z.literal("message"), examId: zId, attemptId: zId, text: zText(300, "Message") }),
    z.object({ action: z.literal("extend"), examId: zId, attemptId: zId, minutes: z.number().int().min(1).max(120) }),
    z.object({ action: z.literal("submit"), examId: zId, attemptId: zId }),
  ]);
  return runWithPermission(MANAGE, schema, input, async (d, user) => {
    await examForStaff(d.examId, user);
    const target = { _id: d.attemptId, examId: d.examId, status: "in-progress" as const };
    if (!(await Attempt.exists(target))) throw new UserError("That student has already submitted.");
    if (d.action === "message") { await Attempt.updateOne(target, { $push: { notices: { text: d.text, at: new Date() } } }); return { message: "Message sent. It appears on their screen within 30 seconds." }; }
    if (d.action === "extend") { await Attempt.updateOne(target, { $inc: { extraMinutes: d.minutes } }); return { message: `${d.minutes} minutes added` }; }
    await finalize(d.attemptId, "teacher");
    after(() => finishExam(d.attemptId));
    return { message: "Exam submitted for the student" };
  });
}
export async function markAnswer(input: unknown) {
  return runWithPermission(MANAGE, z.object({ attemptId: zId, questionId: zId, marks: z.number("Enter the marks.").min(0), feedback: zOptional(4000) }), input, async ({ attemptId, questionId, marks, feedback }, user) => {
    const attempt = await Attempt.findById(attemptId).lean<AttemptDoc>();
    if (!attempt) throw new UserError("Earlier attempts can't be re-marked.");
    const exam = await examForStaff(String(attempt.examId), user);
    if (attempt.status === "in-progress") throw new UserError("Wait until the student submits.");
    const q = await Question.findOne({ _id: questionId, examId: attempt.examId }).lean<QuestionDoc>();
    if (!q) throw new UserError("That question was removed.");
    if (marks > q.marks) throw new UserError(`The most this question can score is ${q.marks}.`);
    await Attempt.updateOne({ _id: attemptId, "answers.questionId": questionId }, { $set: {
      "answers.$.marksEarned": marks, "answers.$.isCorrect": marks >= q.marks * 0.8, "answers.$.aiFeedback": feedback, "answers.$.needsReview": false, "answers.$.gradedBy": "teacher",
    } });
    // Marking for the first time is ordinary work. Changing marks that were already there is written down.
    const before = attempt.answers.find((a) => String(a.questionId) === questionId);
    if (before && !before.needsReview && before.marksEarned !== marks) await deed(user, `Changed a mark of ${(await User.findById(attempt.studentId).select("name").lean<UserDoc>())?.name ?? "a student"} in “${exam.title}” from ${before.marksEarned} to ${marks}`);
    await recompute(attemptId);
    if (attempt.answers.some((a) => a.needsReview)) await resultReady(attemptId);
    revalidatePath(`/attempts/${attemptId}`); refresh(String(attempt.examId));
    return { message: "Marks saved" };
  });
}
/** Begins writing exam feedback and returns at once. The page keeps checking until it is ready. */
export async function startFeedback(input: unknown) {
  return run(["student", "fellowship"], z.object({ attemptId: zId }), input, async ({ attemptId }, user) => { await beginFeedback(attemptId, user); });
}
