"use client";

import { useState } from "react";
import { useAction } from "@/components/client";
import { MessageCircle } from "@/components/icons";
import Link from "@/components/link";
import { Button, cx, Panel } from "@/components/ui";
import { fmtDateTime, fmtDuration, plural } from "@/lib/format";
import { saveTeacherStudentNote } from "@/server/actions/exam-intelligence";

interface BreakdownItem {
  label: string;
  right: number;
  total: number;
  pct: number;
}

interface TeacherNoteItem {
  id: string;
  category: string;
  status: string;
  note: string;
  createdByName: string;
  createdAt: string;
}

/**
 * Staff-only Individual Student Learning Profile & Action Panel on `/attempts/[id]`.
 * Surfaces data-derived strengths, weak concepts, time management, and real teacher actions
 * (message student, assign revision work, open academic profile, save private teacher note).
 */
export function AttemptTeacherPanel({
  examId,
  attemptId,
  studentId,
  studentName,
  primaryBatch,
  durationMin,
  timeTakenSec,
  skippedCount,
  totalQuestions,
  strengths,
  weakAreas,
  initialNotes,
}: {
  examId: string;
  attemptId: string;
  studentId: string;
  studentName: string;
  primaryBatch: { id: string; name: string } | null;
  durationMin: number;
  timeTakenSec: number;
  skippedCount: number;
  totalQuestions: number;
  strengths: BreakdownItem[];
  weakAreas: BreakdownItem[];
  initialNotes: TeacherNoteItem[];
}) {
  const [notes, setNotes] = useState<TeacherNoteItem[]>(initialNotes);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [category, setCategory] = useState<"academics" | "assignments" | "mentoring" | "engagement">("academics");
  const { pending, run } = useAction();

  const timePct = durationMin > 0 ? Math.min(100, Math.round((timeTakenSec / (durationMin * 60)) * 100)) : 0;
  const profileHref = primaryBatch ? `/classes/${primaryBatch.id}/people/${studentId}` : `/community/people/${studentId}`;
  const assignHref = primaryBatch ? `/classes/${primaryBatch.id}/classwork` : "/exams/new";

  return (
    <Panel className="mb-6 overflow-hidden">
      {/* Actionable Teacher Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line bg-sunken/50 px-5 py-3.5 sm:px-6">
        <div>
          <h2 className="text-sm font-semibold text-ink">Teacher Learning Profile · {studentName}</h2>
          <p className="text-xs text-muted">
            Data-derived concept breakdown, pacing summary, and private follow-up notes.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`/messages/${studentId}`}
            className="inline-flex min-h-9 items-center gap-1.5 rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-sunken"
          >
            <MessageCircle className="size-3.5" />
            Message student
          </Link>
          <Link
            href={assignHref}
            className="inline-flex min-h-9 items-center rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-sunken"
          >
            {primaryBatch ? `Assign revision (${primaryBatch.name})` : "Assign revision"}
          </Link>
          <Link
            href={profileHref}
            className="inline-flex min-h-9 items-center rounded-xl border border-line-strong bg-surface px-3 text-xs font-medium text-ink transition-colors hover:bg-sunken"
          >
            Academic profile
          </Link>
          <Button size="sm" variant="secondary" onClick={() => setShowNoteForm((v) => !v)}>
            {showNoteForm ? "Close note" : "Add private note"}
          </Button>
        </div>
      </div>

      {/* Strengths, Weak Concepts & Time Management */}
      <div className="grid grid-cols-1 gap-5 p-5 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-teal-700 uppercase dark:text-teal-400">Strengths</p>
          {strengths.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm">
              {strengths.map((s) => (
                <li key={s.label} className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-ink">{s.label}</span>
                  <span className="num shrink-0 text-xs font-semibold text-teal-700 dark:text-teal-400">
                    {s.pct}% ({s.right}/{s.total})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">No category reached ≥70% accuracy on this attempt.</p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-rose-600 uppercase dark:text-rose-400">Needs Reinforcement</p>
          {weakAreas.length > 0 ? (
            <ul className="mt-2 space-y-1.5 text-sm">
              {weakAreas.map((w) => (
                <li key={w.label} className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-ink">{w.label}</span>
                  <span className="num shrink-0 text-xs font-semibold text-rose-600 dark:text-rose-400">
                    {w.pct}% ({w.right}/{w.total})
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-xs text-muted">Consistent performance across all evaluated categories.</p>
          )}
        </div>

        <div>
          <p className="text-xs font-semibold tracking-wide text-muted uppercase">Time Management</p>
          <p className="num mt-2 text-sm font-semibold text-ink">
            {timeTakenSec > 0 ? fmtDuration(timeTakenSec) : "Not recorded"}{" "}
            <span className="font-normal text-muted">of {durationMin} min ({timePct}%)</span>
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-sunken">
            <div
              className={cx("h-full rounded-full", timePct > 90 ? "bg-amber-500" : "bg-teal-600")}
              style={{ width: `${timePct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-muted">
            {skippedCount > 0
              ? `Left ${plural(skippedCount, "question")} of ${totalQuestions} unanswered.`
              : `Attempted all ${plural(totalQuestions, "question")}.`}
          </p>
        </div>
      </div>

      {/* Inline Private Teacher Note composer */}
      {showNoteForm && (
        <form
          className="space-y-3 border-t border-line bg-sunken/40 px-5 py-4 sm:px-6"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              () =>
                saveTeacherStudentNote({
                  examId,
                  attemptId,
                  studentId,
                  batchId: primaryBatch?.id,
                  category,
                  note: noteText,
                }),
              (created) => {
                if (created) setNotes((prev) => [created, ...prev]);
                setNoteText("");
                setShowNoteForm(false);
              },
            );
          }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold text-ink">Private teacher note (only visible to staff, never students)</p>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as typeof category)}
              aria-label="Note category"
              className="rounded-lg border border-line-strong bg-surface px-2.5 py-1 text-xs font-medium text-ink"
            >
              <option value="academics">Academics</option>
              <option value="assignments">Revision work</option>
              <option value="mentoring">1-on-1 discussion</option>
              <option value="engagement">Engagement</option>
            </select>
          </div>
          <textarea
            rows={3}
            required
            minLength={5}
            maxLength={1000}
            value={noteText}
            onChange={(e) => setNoteText(e.target.value)}
            placeholder={`Record an observation or follow-up plan for ${studentName}…`}
            className="field"
          />
          <div className="flex justify-end gap-2">
            <Button type="button" size="sm" variant="secondary" onClick={() => setShowNoteForm(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending || noteText.trim().length < 5}>
              {pending ? "Saving…" : "Save private note"}
            </Button>
          </div>
        </form>
      )}

      {/* Existing Private Teacher Notes */}
      {notes.length > 0 && (
        <div className="border-t border-line px-5 py-3.5 sm:px-6">
          <p className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">
            Private staff notes ({notes.length})
          </p>
          <ul className="space-y-2">
            {notes.slice(0, 4).map((n) => (
              <li key={n.id} className="rounded-lg border border-line bg-sunken/50 px-3 py-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-muted">
                  <span className="font-medium text-ink">{n.createdByName}</span>
                  <span>{fmtDateTime(n.createdAt)}</span>
                </div>
                <p className="mt-1 text-ink">{n.note}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
