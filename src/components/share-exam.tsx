"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Check, Share } from "./icons";
import { cx } from "./ui";

const STYLE = {
  cover: "size-10 rounded-full bg-white/15 text-white backdrop-blur-sm hover:bg-white/25 hover:scale-105",
  surface: "size-11 rounded-xl border border-line-strong bg-surface text-muted hover:border-brand hover:bg-brand-soft hover:text-brand-strong",
  ghost: "size-9 rounded-full text-muted hover:bg-brand-soft hover:text-brand-strong",
} as const;

export function ShareExamButton({
  examId,
  title,
  variant = "ghost",
  className,
}: {
  examId: string;
  title: string;
  variant?: keyof typeof STYLE;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onShare() {
    const url = `${window.location.origin}/exams/${examId}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Exam link copied");
      setTimeout(() => setCopied(false), 1800);
    } catch {
      if (navigator.share) {
        try {
          await navigator.share({ title, url });
          return;
        } catch {
          // User cancelled native share sheet.
        }
      }
      toast.error("Couldn't copy the exam link.");
    }
  }

  return (
    <button
      type="button"
      onClick={onShare}
      aria-label={copied ? "Exam link copied" : `Share ${title}`}
      title={copied ? "Copied!" : "Share exam link"}
      className={cx(
        "grid shrink-0 cursor-pointer place-items-center transition-all active:scale-95",
        STYLE[variant],
        className
      )}
    >
      {copied ? (
        <Check className="size-4.5" aria-hidden />
      ) : (
        <Share className="size-4.5" aria-hidden />
      )}
    </button>
  );
}
