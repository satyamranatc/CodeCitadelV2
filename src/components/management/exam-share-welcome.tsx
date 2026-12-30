"use client";

import { useCallback, useEffect, useState } from "react";
import * as m from "motion/react-m";
import { toast } from "sonner";
import { ArrowRight, Check, Share, ShieldCheck, X } from "@/components/icons";
import { Button, Logo, cx } from "@/components/ui";

/** Copies a shareable Management Exam Report Card link that greets other managers with a welcome overlay. */
export function ShareReportButton({
  examId,
  examTitle,
  senderName,
  className,
}: {
  examId: string;
  examTitle: string;
  senderName: string;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  const onShare = async () => {
    const q = new URLSearchParams({ shared: "1" });
    const cleanSender = senderName.trim().slice(0, 40);
    if (cleanSender) q.set("by", cleanSender);
    const url = `${window.location.origin}/management/exams/${examId}?${q.toString()}`;

    // On touch phones (iPhone/Android), offer native share sheet first when available; fallback to instant copy.
    const isTouchPhone = typeof window !== "undefined" && window.matchMedia("(pointer: coarse)").matches;
    if (isTouchPhone && typeof navigator.share === "function") {
      try {
        await navigator.share({
          title: `${examTitle} — Exam Report Card`,
          text: `Review the exam analytics & student report card for ${examTitle} on CodeCitadel.`,
          url,
        });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
      }
    }

    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Report link copied — managers opening it will see the welcome screen");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      if (typeof navigator.share === "function") {
        try {
          await navigator.share({ title: `${examTitle} — Exam Report Card`, url });
          return;
        } catch {
          // Cancelled by user.
        }
      }
      toast.error("Couldn't copy the report link.");
    }
  };

  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={onShare}
      title="Share report link"
      className={cx("min-h-11 sm:min-h-9", className)}
    >
      {copied ? <Check className="size-4 text-teal-600 dark:text-teal-400" /> : <Share className="size-4" />}
      {copied ? "Link copied" : "Share"}
    </Button>
  );
}

/**
 * Animated executive welcome overlay shown when a manager opens a shared exam report card link (`?shared=1`).
 * Built for iPhones & desktop alike: 100dvh safe-area framing, scroll-safe on compact/landscape phones,
 * body scroll lock while active, and smooth dismiss on tap, Enter, or Escape.
 */
export function ManagerWelcomeOverlay({
  recipientName,
  roleLabel,
  sharedBy,
  examTitle,
  subject,
  teacherName,
  avgScore,
  passRate,
  studentCount,
}: {
  recipientName: string;
  roleLabel: string;
  sharedBy?: string;
  examTitle: string;
  subject: string;
  teacherName: string;
  avgScore: number | null;
  passRate: number | null;
  studentCount: number;
}) {
  const [open, setOpen] = useState(true);
  const [closing, setClosing] = useState(false);

  const dismiss = useCallback(() => {
    if (closing) return;
    setClosing(true);
    try {
      window.history.replaceState(null, "", window.location.pathname);
    } catch {
      // Ignore history restrictions.
    }
    setTimeout(() => setOpen(false), 320);
  }, [closing]);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === "Enter") dismiss();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, dismiss]);

  if (!open) return null;

  const firstName = recipientName.trim().split(/\s+/)[0] || "Manager";
  const sender = sharedBy?.trim().slice(0, 40);

  return (
    <m.div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mgmt-welcome-title"
      initial={{ opacity: 0 }}
      animate={{ opacity: closing ? 0 : 1 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-0 z-50 flex h-dvh items-end justify-center bg-bg/84 pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] backdrop-blur-md sm:items-center print:hidden"
    >
      {/* Subtle decorative radial teal-indigo aura */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 overflow-hidden"
        style={{
          background:
            "radial-gradient(ellipse 56% 40% at 50% 30%, rgba(20, 184, 166, 0.15), transparent 72%), radial-gradient(ellipse 48% 36% at 62% 70%, rgba(79, 70, 229, 0.11), transparent 72%)",
        }}
      />

      <m.div
        initial={{ opacity: 0, y: 28, scale: 0.96 }}
        animate={closing ? { opacity: 0, y: 16, scale: 0.98 } : { opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="relative max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-line bg-surface p-5 shadow-2xl sm:p-8"
      >
        {/* Crisp top accent hairline */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-teal-500 via-brand to-teal-400"
        />

        {/* 44px Apple HIG dismiss tap target */}
        <button
          type="button"
          onClick={dismiss}
          aria-label="Close welcome screen"
          className="absolute top-3 right-3 grid size-11 place-items-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink active:scale-95"
        >
          <X className="size-5" />
        </button>

        {/* Brand & role pill */}
        <m.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08, duration: 0.35 }}
          className="flex items-center gap-3 pr-10"
        >
          <Logo className="size-9 shrink-0" />
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wider text-teal-700 uppercase dark:text-teal-400">
              <ShieldCheck className="size-3.5 shrink-0" />
              <span className="truncate">{roleLabel}</span>
            </span>
            <p className="truncate text-xs text-muted">
              {sender ? `Shared with you by ${sender}` : "Shared Academic Report Card"}
            </p>
          </div>
        </m.div>

        {/* Personalized greeting */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.16, duration: 0.38 }}
          className="mt-5 sm:mt-6"
        >
          <h2 id="mgmt-welcome-title" className="text-2xl font-semibold tracking-tight sm:text-[1.75rem]">
            Welcome, {firstName}
          </h2>
          <p className="mt-1.5 text-sm text-muted">
            Here is the executive analytics overview and student report card ready for your review.
          </p>
        </m.div>

        {/* Shared exam snapshot card */}
        <m.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.24, duration: 0.4 }}
          className="mt-5 rounded-2xl border border-line bg-sunken/70 p-4"
        >
          <p className="truncate text-xs font-medium text-teal-700 dark:text-teal-400">
            {subject} · {teacherName}
          </p>
          <p className="mt-0.5 text-base font-semibold break-words text-ink">{examTitle}</p>

          <div className="mt-4 grid grid-cols-3 gap-2 border-t border-line pt-3.5 text-center">
            <div>
              <p className="num text-lg font-semibold text-ink">{avgScore !== null ? `${avgScore}%` : "—"}</p>
              <p className="text-[11px] text-muted">Avg Score</p>
            </div>
            <div className="border-x border-line px-1">
              <p
                className={cx(
                  "num text-lg font-semibold",
                  passRate !== null && passRate >= 70
                    ? "text-teal-700 dark:text-teal-400"
                    : passRate !== null && passRate < 55
                      ? "text-danger"
                      : "text-ink",
                )}
              >
                {passRate !== null ? `${passRate}%` : "—"}
              </p>
              <p className="text-[11px] text-muted">Pass Rate</p>
            </div>
            <div>
              <p className="num text-lg font-semibold text-ink">{studentCount}</p>
              <p className="text-[11px] text-muted">Students</p>
            </div>
          </div>
        </m.div>

        {/* Primary CTA — full-width 48px touch target on iPhone */}
        <m.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.32, duration: 0.38 }}
          className="mt-5 flex flex-col-reverse gap-2.5 sm:mt-6 sm:flex-row sm:items-center sm:justify-between"
        >
          <span className="text-center text-xs text-muted sm:text-left">Verified institute access</span>
          <Button onClick={dismiss} className="group min-h-12 w-full sm:min-h-11 sm:w-auto">
            Open Report Card
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Button>
        </m.div>
      </m.div>
    </m.div>
  );
}
