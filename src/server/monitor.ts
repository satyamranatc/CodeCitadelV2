import "server-only";
import { after } from "next/server";
import { Types } from "mongoose";
import { cached } from "@/lib/cached";
import { deadlineOf, defaultMonitoring, GONE_AFTER_MS, isOverdue, isSignal, riskBand, riskScore, SIGNALS } from "@/lib/exam-core";
import { Attempt, MonitorEvent, User } from "@/lib/models";
import type { AnyId, AttemptDoc, ExamDoc, MonitorEventDoc, UserDoc } from "@/lib/types";
import { finalize, gradePendingCode } from "./exams";

type Row = Pick<AttemptDoc, "_id" | "studentId" | "status" | "startedAt" | "extraMinutes" | "lastSeenAt" | "submittedAt" | "submitReason" | "currentQuestion" | "score" | "totalMarks" | "violations"> & { answered: number; total: number; pending: boolean };

/** Counts answers inside the database, so nobody's code crosses the network every few seconds. */
const attemptRows = (exam: ExamDoc) => Attempt.aggregate<Row>([
  { $match: { examId: exam._id } },
  { $project: {
    studentId: 1, status: 1, startedAt: 1, extraMinutes: 1, lastSeenAt: 1, submittedAt: 1, submitReason: 1, currentQuestion: 1, score: 1, totalMarks: 1, violations: 1,
    total: { $size: "$answers" }, pending: { $in: [true, "$answers.needsReview"] },
    answered: { $size: { $filter: { input: "$answers", as: "a", cond: { $or: [
      { $gt: ["$$a.selectedAnswer", ""] }, { $ne: [{ $trim: { input: { $ifNull: ["$$a.submittedCode", ""] } } }, ""] },
    ] } } } },
  } },
]);

/**
 * Activity only ever gets added, so after the first read this asks for what's new. The 30 second
 * overlap covers servers whose clocks disagree slightly.
 */
const feeds = new Map<string, { readAt: number; events: Map<string, MonitorEventDoc> }>();
async function eventsOf(examId: AnyId) {
  const key = String(examId), now = Date.now();
  for (const [k, f] of feeds) if (now - f.readAt > 5 * 60_000) feeds.delete(k);
  const feed = feeds.get(key) ?? { readAt: 0, events: new Map<string, MonitorEventDoc>() };
  const since = feed.readAt ? { _id: { $gte: Types.ObjectId.createFromTime(Math.floor(feed.readAt / 1000) - 30) } } : {};
  for (const e of await MonitorEvent.find({ examId, ...since }).lean<MonitorEventDoc[]>()) feed.events.set(String(e._id), e);
  feed.readAt = now;
  feeds.set(key, feed);
  return [...feed.events.values()].sort((a, b) => +new Date(a.at) - +new Date(b.at));
}

export async function monitorSnapshot(exam: ExamDoc) {
  let attempts = await attemptRows(exam);
  const late = attempts.filter((a) => a.status === "in-progress" && isOverdue(deadlineOf(a, exam.duration))).map((a) => String(a._id));
  if (late.length) {
    await Promise.all(late.map((id) => finalize(id, "time")));
    after(() => Promise.all(late.map(gradePendingCode)));
    attempts = await attemptRows(exam);
  }
  const ids = attempts.map((a) => a.studentId);
  const [events, users] = await Promise.all([
    eventsOf(exam._id),
    cached(`names:${exam._id}:${ids.length}`, 60_000, () => User.find({ _id: { $in: ids } }).select("name rollNumber").lean<UserDoc[]>().exec()),
  ]);
  const people = new Map(users.map((u) => [String(u._id), u]));
  const byAttempt = new Map<string, MonitorEventDoc[]>();
  for (const e of events) { const own = byAttempt.get(String(e.attemptId)); if (own) own.push(e); else byAttempt.set(String(e.attemptId), [e]); }

  const now = Date.now();
  const rows = attempts.map((a) => {
    const own = byAttempt.get(String(a._id)) ?? [];
    const risk = riskScore(own);
    const started = +new Date(a.startedAt), working = a.status === "in-progress";
    return {
      id: String(a._id), name: people.get(String(a.studentId))?.name ?? "Removed student",
      roll: people.get(String(a.studentId))?.rollNumber ?? "",
      state: !working ? ("submitted" as const) : now - +new Date(a.lastSeenAt ?? a.startedAt) < GONE_AFTER_MS ? ("online" as const) : ("away" as const),
      reason: a.submitReason ?? "", answered: a.answered, total: a.total, current: (a.currentQuestion ?? 0) + 1, startedAt: started, deadline: deadlineOf(a, exam.duration),
      endedAt: a.submittedAt ? +new Date(a.submittedAt) : null, score: a.score, totalMarks: a.totalMarks,
      pending: a.pending, risk, band: riskBand(risk), violations: a.violations,
      events: own.slice(-30).map((e) => ({
        id: String(e._id), type: e.type, label: isSignal(e.type) ? SIGNALS[e.type].label : e.type,
        weight: isSignal(e.type) ? SIGNALS[e.type].weight : 0, at: +new Date(e.at), durationMs: e.durationMs, detail: e.detail,
      })),
    };
  }).sort((a, b) => Number(a.state === "submitted") - Number(b.state === "submitted") || b.risk - a.risk || a.name.localeCompare(b.name));
  return { now, monitoring: defaultMonitoring(exam), rows };
}
export type MonitorSnapshot = Awaited<ReturnType<typeof monitorSnapshot>>;
