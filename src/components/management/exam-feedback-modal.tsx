"use client";

import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Check, MessageCircle, Send, X } from "@/components/icons";
import { Button, cx } from "@/components/ui";
import { sendExamFeedback } from "@/server/actions/management-ops";

type Audience = "all" | "submitted" | "passed" | "failed" | "not_taken";

const TEMPLATES: { label: string; audience: Audience; text: string }[] = [
  {
    label: "Overall feedback",
    audience: "all",
    text: "Thank you for participating in this exam. Please review your report card, go through the questions you missed, and reach out to your teacher if you need help on any topic.",
  },
  {
    label: "Congratulate passers",
    audience: "passed",
    text: "Well done on passing this exam! Keep up the consistent effort, continue practising daily, and aim even higher in the upcoming assessment.",
  },
  {
    label: "Support & revision",
    audience: "failed",
    text: "We noticed this exam was challenging. Don't be discouraged — review the missed topics in your notes, practise similar problems, and connect with your teacher this week so we can help you improve before the next test.",
  },
  {
    label: "Missed exam follow-up",
    audience: "not_taken",
    text: "You missed this scheduled exam. Please let your teacher or management know if you faced any issue, and make sure to attend the next assessment on time.",
  },
];

export function ExamFeedbackButton({
  examId,
  examTitle,
  isClosed,
  counts,
}: {
  examId: string;
  examTitle: string;
  isClosed: boolean;
  counts: { all: number; submitted: number; passed: number; failed: number; notTaken: number };
}) {
  const [open, setOpen] = useState(false);
  const [audience, setAudience] = useState<Audience>("all");
  const [message, setMessage] = useState("");
  const [includeScore, setIncludeScore] = useState(true);
  const [alsoEmail, setAlsoEmail] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sentCount, setSentCount] = useState<number | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const audiences: { id: Audience; label: string; count: number }[] = [
    { id: "all", label: "All students", count: counts.all },
    { id: "submitted", label: "Submitted", count: counts.submitted },
    { id: "passed", label: "Passed", count: counts.passed },
    { id: "failed", label: "Below pass", count: counts.failed },
    ...(counts.notTaken > 0 ? [{ id: "not_taken" as const, label: "Not taken", count: counts.notTaken }] : []),
  ];

  const selectedCount = audiences.find((a) => a.id === audience)?.count ?? 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await sendExamFeedback({
        examId,
        audience,
        message,
        includeScore,
        alsoEmail,
      });
      if (!res.ok) {
        setError(res.message);
        return;
      }
      const n = res.data?.sent ?? selectedCount;
      setSentCount(n);
      setMessage("");
      toast.success(`Feedback delivered to ${n} ${n === 1 ? "student" : "students"}`);
      setOpen(false);
    });
  };

  return (
    <>
      <Button
        variant="secondary"
        size="sm"
        disabled={!isClosed || counts.all === 0}
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        title={
          !isClosed
            ? "Available once this exam ends"
            : counts.all === 0
              ? "No students to message yet"
              : "Send management message & feedback to students"
        }
        className="min-h-11 w-full sm:min-h-9 sm:w-auto"
      >
        {sentCount !== null ? (
          <Check className="size-4 text-teal-600 dark:text-teal-400" />
        ) : (
          <MessageCircle className="size-4" />
        )}
        <span>{!isClosed ? "Feedback (after close)" : sentCount !== null ? `Sent (${sentCount})` : "Message students"}</span>
      </Button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="exam-feedback-title"
          className="fixed inset-0 z-50 flex h-dvh items-end justify-center bg-black/50 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(0.75rem,env(safe-area-inset-right))] pb-[max(0.75rem,env(safe-area-inset-bottom))] pl-[max(0.75rem,env(safe-area-inset-left))] backdrop-blur-xs sm:items-center sm:p-4 print:hidden"
          onClick={(e) => {
            if (e.target === e.currentTarget && !pending) setOpen(false);
          }}
        >
          <div className="relative max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full max-w-xl overflow-y-auto overscroll-contain rounded-3xl border border-line bg-surface p-5 shadow-2xl sm:p-6">
            <div className="flex items-start justify-between gap-3 border-b border-line pb-3.5">
              <div className="min-w-0">
                <p className="text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
                  Management Feedback
                </p>
                <h2 id="exam-feedback-title" className="mt-0.5 text-lg font-semibold break-words">
                  Message students — {examTitle}
                </h2>
              </div>
              <button
                type="button"
                disabled={pending}
                onClick={() => setOpen(false)}
                aria-label="Close modal"
                className="grid size-10 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"
              >
                <X className="size-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              {/* Target Audience Selector */}
              <div>
                <p className="mb-2 text-xs font-medium tracking-wide text-muted uppercase">Recipients</p>
                <div className="flex flex-wrap gap-1.5">
                  {audiences.map((a) => (
                    <button
                      key={a.id}
                      type="button"
                      disabled={a.count === 0}
                      onClick={() => setAudience(a.id)}
                      className={cx(
                        "min-h-9 rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-45",
                        audience === a.id
                          ? "border-teal-600 bg-teal-50 text-teal-800 dark:border-teal-400 dark:bg-teal-950/60 dark:text-teal-200"
                          : "border-line bg-surface text-muted hover:text-ink",
                      )}
                    >
                      {a.label} <span className="num opacity-75">({a.count})</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Quick Templates */}
              <div>
                <p className="mb-1.5 text-xs font-medium tracking-wide text-muted uppercase">Quick templates</p>
                <div className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:flex-wrap sm:overflow-visible">
                  {TEMPLATES.filter((t) => t.audience !== "not_taken" || counts.notTaken > 0).map((t) => (
                    <button
                      key={t.label}
                      type="button"
                      onClick={() => {
                        setAudience(t.audience);
                        setMessage(t.text);
                      }}
                      className="min-h-8 shrink-0 rounded-lg border border-line bg-sunken/70 px-2.5 py-1 text-xs font-medium text-ink transition-colors hover:border-line-strong hover:bg-sunken"
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Message Composer (16px on phones to avoid iOS Safari auto-zoom) */}
              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="mgmt-exam-fb-msg" className="text-xs font-medium tracking-wide text-muted uppercase">
                    Message &amp; Feedback
                  </label>
                  <span className="num text-[11px] text-muted">{message.length}/850</span>
                </div>
                <textarea
                  id="mgmt-exam-fb-msg"
                  rows={4}
                  required
                  minLength={5}
                  maxLength={850}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Write constructive feedback, next steps, or remarks for these students..."
                  className="field min-h-28! text-base sm:text-sm"
                />
              </div>

              {/* Delivery Options */}
              <div className="space-y-2 rounded-xl bg-sunken/60 p-3 text-sm">
                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={includeScore}
                    onChange={(e) => setIncludeScore(e.target.checked)}
                    className="mt-1 size-4.5 shrink-0 accent-teal-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-ink">Include each student&rsquo;s personal score summary</span>
                    <span className="block text-xs text-muted">
                      Prepends their own marks, percentage, and pass/fail status privately in their message.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5">
                  <input
                    type="checkbox"
                    checked={alsoEmail}
                    onChange={(e) => setAlsoEmail(e.target.checked)}
                    className="mt-1 size-4.5 shrink-0 accent-teal-600"
                  />
                  <span>
                    <span className="block text-sm font-medium text-ink">Also notify by email (for students without the app)</span>
                    <span className="block text-xs text-muted">
                      Everyone receives the direct message in CodeCitadel Messages + push notification automatically.
                    </span>
                  </span>
                </label>
              </div>

              {error && <p className="rounded-lg bg-danger-soft px-3 py-2 text-xs font-medium text-danger">{error}</p>}

              <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <Button variant="secondary" size="sm" disabled={pending} onClick={() => setOpen(false)} className="min-h-11 sm:min-h-9">
                  Cancel
                </Button>
                <Button
                  type="submit"
                  size="sm"
                  disabled={pending || selectedCount === 0 || message.trim().length < 5}
                  className="min-h-11 sm:min-h-9"
                >
                  <Send className="size-4" />
                  {pending
                    ? "Sending..."
                    : `Send to ${selectedCount} ${selectedCount === 1 ? "student" : "students"}`}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
