"use client";

import { useState, useTransition } from "react";
import { Button, Panel, cx } from "@/components/ui";
import { fmtDateTime } from "@/lib/format";
import { logAcademicIntervention, updateInterventionStatus } from "@/server/actions/management-ops";

export interface InterventionItem {
  id: string;
  category: "attendance" | "academics" | "assignments" | "engagement" | "mentoring";
  status: "open" | "in_progress" | "resolved";
  note: string;
  outcome: string;
  createdByName: string;
  createdAt: string;
  resolvedAt: string | null;
}

const CATEGORIES = [
  ["attendance", "Attendance follow-up"],
  ["academics", "Exam / Academic support"],
  ["assignments", "Assignment completion"],
  ["engagement", "Learning engagement"],
  ["mentoring", "Mentoring / 1:1 check-in"],
] as const;

const STATUS_STYLE = {
  open: "bg-danger-soft text-danger",
  in_progress: "bg-warn-soft text-warn",
  resolved: "bg-teal-50 text-teal-700 dark:bg-teal-950/60 dark:text-teal-300",
} as const;

export function InterventionPanel({
  studentId,
  defaultBatchId,
  initialItems,
}: {
  studentId: string;
  defaultBatchId?: string;
  initialItems: InterventionItem[];
}) {
  const [items, setItems] = useState<InterventionItem[]>(initialItems);
  const [category, setCategory] = useState<InterventionItem["category"]>("academics");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [outcomeText, setOutcomeText] = useState("");

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    startTransition(async () => {
      const res = await logAcademicIntervention({
        studentId,
        ...(defaultBatchId && { batchId: defaultBatchId }),
        category,
        note,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (res.data) setItems((prev) => [res.data as InterventionItem, ...prev]);
      setNote("");
      setNotice("Intervention logged.");
    });
  };

  const handleStatus = (id: string, status: InterventionItem["status"], outcome?: string) => {
    setError(null);
    startTransition(async () => {
      const res = await updateInterventionStatus({ id, studentId, status, outcome });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      if (res.data) {
        setItems((prev) =>
          prev.map((it) =>
            it.id === id
              ? { ...it, status: res.data!.status, outcome: res.data!.outcome, resolvedAt: res.data!.resolvedAt }
              : it,
          ),
        );
      }
      setResolvingId(null);
      setOutcomeText("");
    });
  };

  return (
    <div className="space-y-4">
      <Panel className="p-4">
        <form onSubmit={handleCreate} className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold">Log academic intervention</h3>
            <select
              aria-label="Intervention category"
              value={category}
              onChange={(e) => setCategory(e.target.value as InterventionItem["category"])}
              className="field min-h-11! w-full py-2! text-base sm:min-h-9! sm:w-auto! sm:py-1! sm:text-xs"
            >
              {CATEGORIES.map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            required
            minLength={5}
            maxLength={1000}
            placeholder="Record observation, parent/student outreach, or specific academic action plan..."
            className="field min-h-18! text-base sm:text-sm"
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs">
              {error && <span className="text-danger">{error}</span>}
              {notice && <span className="text-teal-700 dark:text-teal-400">{notice}</span>}
            </div>
            <Button type="submit" size="sm" disabled={pending || note.trim().length < 5}>
              {pending ? "Saving..." : "Log follow-up"}
            </Button>
          </div>
        </form>
      </Panel>

      {items.length === 0 ? (
        <Panel className="p-5 text-center text-sm text-muted">
          No academic interventions recorded for this student yet.
        </Panel>
      ) : (
        <Panel className="divide-y divide-line overflow-hidden">
          {items.map((it) => (
            <div key={it.id} className="space-y-2 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className={cx("rounded-full px-2.5 py-0.5 text-xs font-medium capitalize", STATUS_STYLE[it.status])}>
                    {it.status.replace("_", " ")}
                  </span>
                  <span className="text-xs font-medium text-ink capitalize">{it.category}</span>
                  <span className="text-xs text-muted">
                    by {it.createdByName} · {fmtDateTime(new Date(it.createdAt))}
                  </span>
                </div>

                {it.status !== "resolved" && (
                  <div className="flex items-center gap-1.5">
                    {it.status === "open" && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => handleStatus(it.id, "in_progress")}
                        className="rounded-md border border-line px-2 py-1 text-xs font-medium text-muted hover:bg-sunken hover:text-ink"
                      >
                        Mark in progress
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => {
                        setResolvingId(resolvingId === it.id ? null : it.id);
                        setOutcomeText(it.outcome);
                      }}
                      className="rounded-md border border-teal-200 bg-teal-50 px-2 py-1 text-xs font-medium text-teal-800 hover:bg-teal-100 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200"
                    >
                      Resolve
                    </button>
                  </div>
                )}
              </div>

              <p className="text-sm text-ink">{it.note}</p>

              {it.outcome && (
                <p className="rounded-lg bg-sunken px-3 py-2 text-xs text-muted">
                  <strong className="text-ink">Outcome:</strong> {it.outcome}
                </p>
              )}

              {resolvingId === it.id && (
                <div className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={outcomeText}
                    onChange={(e) => setOutcomeText(e.target.value)}
                    placeholder="Optional outcome summary (e.g., attendance improved to 85%)"
                    className="field min-h-9! flex-1 py-1! text-xs"
                  />
                  <Button
                    size="sm"
                    disabled={pending}
                    onClick={() => handleStatus(it.id, "resolved", outcomeText)}
                  >
                    Confirm resolved
                  </Button>
                </div>
              )}
            </div>
          ))}
        </Panel>
      )}
    </div>
  );
}
