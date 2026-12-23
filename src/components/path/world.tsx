import { Fragment } from "react";
import type { PathId } from "@/lib/path/types";
import { cx } from "../ui";

/** Each course is a world with its own light: the ground, and the colour of the way that has been walked. */
export const WORLD: Record<PathId, { ground: string; soft: string; way: string; text: string }> = {
  networking: { ground: "bg-[#eaf0ff] dark:bg-[#0b1024]", soft: "bg-brand-soft", way: "border-brand", text: "text-brand-strong" },
  git: { ground: "bg-[#e3f6ec] dark:bg-[#071a13]", soft: "bg-[#dcf5ea] dark:bg-[#0a2c20]", way: "border-[#1f9d6b]", text: "text-[#0e6b47] dark:text-[#6fdcae]" },
  coa: { ground: "bg-[#fdf3d8] dark:bg-[#1c1505]", soft: "bg-gold-soft", way: "border-gold-mark", text: "text-gold" },
  vscode: { ground: "bg-[#e2f1ff] dark:bg-[#06182a]", soft: "bg-[#d6ebff] dark:bg-[#0a2540]", way: "border-[#1b7fd4]", text: "text-[#0b5394] dark:text-[#7cc0ff]" },
  "ai-maths": { ground: "bg-[#f1ecff] dark:bg-[#150d28]", soft: "bg-[#e6dcff] dark:bg-[#26184a]", way: "border-[#7c4ddb]", text: "text-[#5b2fb8] dark:text-[#c4a8ff]" },
  shortcuts: { ground: "bg-[#ffebee] dark:bg-[#230b11]", soft: "bg-[#ffdfe5] dark:bg-[#3a121c]", way: "border-[#d1385c]", text: "text-[#a11d41] dark:text-[#ff9db2]" },
};

/** A line of a lesson: *a new word* and `code`. */
export const Rich = ({ children, className }: { children: string; className?: string }) => <>{children.split(/(`[^`]+`|\*[^*\s][^*]*\*)/).map((t, i) => t.length > 2 && t.startsWith("`") ? <code key={i} className={cx("rounded-md bg-sunken px-1.5 py-0.5 font-mono text-[0.875em] break-words", className)}>{t.slice(1, -1)}</code> : t.length > 2 && i % 2 ? <strong key={i} className="font-semibold text-brand-strong">{t.slice(1, -1)}</strong> : <Fragment key={i}>{t}</Fragment>)}</>;
