import { Fragment } from "react";
import type { PathId } from "@/lib/path/types";
import { cx } from "../ui";

/** Each course is a world with its own light: the ground, and the colour of the way that has been walked. */
export const WORLD: Record<PathId, { ground: string; soft: string; way: string; text: string }> = {
  networking: { ground: "bg-[#eaf0ff] dark:bg-[#0b1024]", soft: "bg-brand-soft", way: "border-brand", text: "text-brand-strong" },
  git: { ground: "bg-[#e3f6ec] dark:bg-[#071a13]", soft: "bg-[#dcf5ea] dark:bg-[#0a2c20]", way: "border-[#1f9d6b]", text: "text-[#0e6b47] dark:text-[#6fdcae]" },
  coa: { ground: "bg-[#fdf3d8] dark:bg-[#1c1505]", soft: "bg-gold-soft", way: "border-gold-mark", text: "text-gold" },
};

/** A line of a lesson: *a new word* and `code`. */
export const Rich = ({ children, className }: { children: string; className?: string }) => <>{children.split(/(`[^`]+`|\*[^*\s][^*]*\*)/).map((t, i) => t.length > 2 && t.startsWith("`") ? <code key={i} className={cx("rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.875em] break-words", className)}>{t.slice(1, -1)}</code> : t.length > 2 && i % 2 ? <strong key={i} className="font-semibold text-brand-strong">{t.slice(1, -1)}</strong> : <Fragment key={i}>{t}</Fragment>)}</>;
