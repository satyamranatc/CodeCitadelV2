import "server-only";
import { withKind } from "@/lib/announcement";
import type { HomeCard, Insights } from "@/lib/app-api";
import { cached } from "@/lib/cached";
import { dayKey } from "@/lib/format";
import { Announcement, Attempt, Feedback, NOT_QUIET, OUR_POST, Post, User } from "@/lib/models";
import { mergeTopics } from "@/lib/report-core";
import type { ReadyUser } from "@/lib/session";
import type { AnnouncementDoc, AttemptDoc, ExamDoc, FeedbackDoc, PostDoc, UserDoc } from "@/lib/types";
import type { studentHome } from "./dashboard";
import { facesOf } from "./once";

const DAY = 86_400_000;
const iso = (d: Date | string | null | undefined) => (d ? new Date(d).toISOString() : null);

/** Exams, work, notices and results for a student's home, most pressing first. */
export async function studentCards(user: ReadyUser, home: Awaited<ReturnType<typeof studentHome>>): Promise<HomeCard[]> {
  const { classes, todo, results, marked, upcoming } = home, nameOf = new Map(classes.map((c) => [c.id, c.name]));
  const [notices, notes] = await Promise.all([
    cached(`notices:${classes.map((c) => c.id).join()}`, 10_000, () => Announcement.find({ batchId: { $in: classes.map((c) => c.id) }, createdAt: { $gt: new Date(Date.now() - 10 * DAY) } }).sort({ createdAt: -1 }).limit(4).lean<AnnouncementDoc[]>().exec()),
    Feedback.find({ student: user.id, content: { $ne: null } }).sort({ readyAt: -1 }).limit(20).select("subject content.topics").lean<FeedbackDoc[]>(),
  ]);
  const people = await facesOf(notices.map((n) => n.createdBy));
  const work = todo.map((t): HomeCard => ({ kind: "todo", key: `t${t.key}`, href: t.href, title: t.title, what: t.kind, where: t.where, due: iso(t.due), urgent: t.urgent }));
  const said = notices.map((n): HomeCard => ({ kind: "notice", key: `n${n._id}`, href: `/classes/${n.batchId}`, className: withKind(nameOf.get(String(n.batchId)) ?? "Class", n.kind), author: people.get(String(n.createdBy))?.name ?? "Teacher", photo: people.get(String(n.createdBy))?.photo, title: n.message.startsWith(n.title) ? "" : n.title, text: n.message.slice(0, 400), at: iso(n.createdAt)! }));
  const done = results.filter((r) => r.exam).map(({ attempt: a, exam, pending }): HomeCard => ({ kind: "result", key: `r${a._id}`, href: `/attempts/${a._id}`, title: exam!.title, subject: exam!.subject, percentage: Math.round(a.percentage), score: a.score, total: a.totalMarks, pending, at: iso(a.submittedAt) }));
  const opens = upcoming.slice(0, 3).map(({ exam: e }): HomeCard => ({ kind: "opens", key: `o${e._id}`, href: `/exams/${e._id}`, title: e.title, where: e.subject, at: iso(e.startDate)!, minutes: e.duration, questions: e.questionCount }));
  const weak = mergeTopics(notes.map((n) => ({ subject: n.subject, topics: n.content?.topics ?? [] }))).weak.slice(0, 3);
  const practise: HomeCard[] = weak.length ? [{ kind: "practise", key: "practise", topics: weak }] : [];
  const progress: HomeCard[] = marked.length > 2 ? [{ kind: "progress", key: "progress", average: Math.round(marked.reduce((n, r) => n + r.attempt.percentage, 0) / marked.length), scores: [...marked].reverse().map(({ attempt, exam }) => ({ id: String(attempt._id), title: exam?.title ?? "Removed exam", percentage: Math.round(attempt.percentage) })) }] : [];
  // Two things to do, the newest result and the newest notice come first. The rest alternates.
  const first = [...work.slice(0, 1), ...done.slice(0, 1), ...said.slice(0, 1), ...work.slice(1, 2), ...progress, ...opens.slice(0, 1), ...practise], later = [work.slice(2, 8), said.slice(1), opens.slice(1), done.slice(1, 3)];
  for (let i = 0; i < 6; i++) for (const l of later) if (l[i]) first.push(l[i]!);
  return first;
}

/** Numbers for the teacher's home. Kept for a minute, since they read every recent attempt. */
export const insightsFor = (user: ReadyUser, exams: ExamDoc[]) => cached(`insights:${user.id}`, 60_000, async (): Promise<Insights> => {
  const since = new Date(Date.now() - 30 * DAY), titles = new Map(exams.map((e) => [String(e._id), e.title]));
  const [rows, posts, reported] = await Promise.all([
    Attempt.find({ examId: { $in: exams.map((e) => e._id) }, status: { $ne: "in-progress" }, submittedAt: { $gt: since } }).select("examId studentId percentage submittedAt answers.needsReview").sort({ submittedAt: -1 }).limit(3000).lean<AttemptDoc[]>(),
    Post.find({ ...OUR_POST, ...NOT_QUIET }).sort({ _id: -1 }).limit(3).select("author text image replies createdAt").lean<PostDoc[]>(),
    Post.countDocuments({ "reports.0": { $exists: true }, ...OUR_POST }),
  ]);
  const marked = rows.filter((a) => !a.answers.some((x) => x.needsReview)), mean = (l: AttemptDoc[]) => Math.round(l.reduce((n, a) => n + a.percentage, 0) / l.length);
  const struggling = [...Map.groupBy(marked, (a) => String(a.studentId))].filter(([, l]) => l.length >= 2 && mean(l) < 50).sort((a, b) => mean(a[1]) - mean(b[1])).slice(0, 5);
  const names = new Map((await User.find({ _id: { $in: [...struggling.map(([id]) => id), ...posts.map((p) => p.author)] } }).select("name photo").lean<UserDoc[]>()).map((u) => [String(u._id), u]));
  const perDay = Map.groupBy(rows, (a) => dayKey(a.submittedAt!));
  return {
    average: marked.length ? mean(marked) : null, taken: rows.length,
    days: Array.from({ length: 14 }, (_, i) => { const d = new Date(Date.now() - (13 - i) * DAY); return { at: d.toISOString(), count: perDay.get(dayKey(d))?.length ?? 0 }; }),
    exams: [...Map.groupBy(marked, (a) => String(a.examId))].slice(0, 5).map(([id, l]) => ({ id, title: titles.get(id) ?? "Removed exam", average: mean(l), count: l.length })),
    help: struggling.map(([id, l]) => ({ id, name: names.get(id)?.name ?? "Removed student", photo: names.get(id)?.photo, average: mean(l), count: l.length, attemptId: String(l[0]!._id) })),
    posts: posts.map((p) => ({ id: String(p._id), author: names.get(String(p.author))?.name ?? "Former member", face: names.get(String(p.author))?.photo, text: p.text.slice(0, 140), photo: Boolean(p.image), at: new Date(p.createdAt).toISOString(), replies: p.replies })), reported,
  };
});
