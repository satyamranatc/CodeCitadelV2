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

export function SharePathButton({
  path,
  title,
  label = "Link copied",
  variant = "ghost",
  className,
}: {
  path: string;
  title: string;
  label?: string;
  variant?: keyof typeof STYLE;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function onShare() {
    const url = `${window.location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success(label);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy the link.");
    }
  }

  return (
    <button
      type="button"
      onClick={onShare}
      aria-label={copied ? label : `Share ${title}`}
      title={copied ? "Copied!" : `Copy link for ${title}`}
      className={cx(
        "grid shrink-0 cursor-pointer place-items-center transition-all active:scale-95",
        STYLE[variant],
        className
      )}
    >
      {copied ? <Check className="size-4.5" aria-hidden /> : <Share className="size-4.5" aria-hidden />}
    </button>
  );
}

export function CopyCodeChip({ code }: { code: string }) {
  const [copied, setCopied] = useState(false);

  async function onCopy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      toast.success(`Join code ${code} copied`);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      toast.error("Couldn't copy code.");
    }
  }

  return (
    <button
      type="button"
      onClick={onCopy}
      title="Copy class join code"
      className="inline-flex min-h-9 cursor-pointer items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-2.5 font-mono text-sm font-semibold tracking-wider text-ink transition-colors hover:border-brand hover:bg-brand-soft hover:text-brand-strong active:scale-95"
    >
      <span>{code}</span>
      {copied ? <Check className="size-3.5 text-brand" aria-hidden /> : <Share className="size-3.5 text-muted" aria-hidden />}
    </button>
  );
}
