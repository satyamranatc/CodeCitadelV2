import type { ReactNode } from "react";
import type { ArtName } from "@/lib/roadmaps";
import { RoadArt } from "./roadmap-art";
import { cx } from "./ui";

/** The pen-and-paper parts of the notes: words in handwriting, arrows drawn by hand, and somebody who talks to you. */
export const HAND = "[font-family:var(--font-hand)] leading-snug";
export const Scribble = ({ className, up }: { className?: string; up?: boolean }) => <svg viewBox="0 0 34 30" aria-hidden className={cx("shrink-0 text-brand", up && "-scale-y-100", className ?? "h-7 w-8")}><path d="M3 4c1 11 8 18 25 18M21 15.5c3 2.6 5.200 4.400 8 6.400-3.200 1.300-5.600 3-8 5.600" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" /></svg>;
/** A line under a heading, as if by a felt pen. */
export const Wave = ({ className }: { className?: string }) => <svg viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden className={cx("h-2 w-28 text-gold-mark", className)}><path d="M2 5c12-5 18 3 30 0s18-3 30 0 18 3 30 0 14-3 26-1" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" pathLength={1} strokeDasharray={1} className="pen" /></svg>;

/** A bubble with its tail towards whoever is speaking. */
export const Bubble = ({ children, right, tone = "bg-surface border-line-strong", className }: { children: ReactNode; right?: boolean; tone?: string; className?: string }) => (
  <div className={cx("relative rounded-3xl border-2 px-5 py-4", tone, className)}><span aria-hidden className={cx("absolute top-7 size-4 rotate-45 border-2", tone, right ? "-right-[0.5625rem] border-b-0! border-l-0!" : "-left-[0.5625rem] border-t-0! border-r-0!")} />{children}</div>
);
/** The learner. No name and no face of anyone in particular, so it can be you. */
export const You = ({ className }: { className?: string }) => <svg viewBox="0 0 96 96" aria-hidden className={className}><ellipse cx="48" cy="90" rx="30" ry="4" className="fill-brand-pale opacity-60" /><path d="M16 88c0-18 13-27 32-27s32 9 32 27z" className="fill-gold-mark" /><circle cx="48" cy="38" r="25" className="fill-[#f2c79b]" /><path d="M22 38c-3-20 10-31 27-31 18 0 28 12 25 31-3-9-9-13-17-14-10-1-13 3-21 3-7 0-11 4-14 11z" className="fill-[#1e1b4b]" /><g className="fill-[#1e1b4b]"><circle cx="39" cy="42" r="2.8" /><circle cx="57" cy="42" r="2.8" /></g><path d="M43 51q5 4 10 0" fill="none" strokeWidth="2.6" strokeLinecap="round" className="stroke-[#1e1b4b]" /></svg>;

/** How a chapter opens: you ask, and the subject answers. */
export function Opening({ you, reply, art, name }: { you: string; reply: string; art: ArtName; name: string }) {
  return (
    <section aria-label="Before we begin" className="mt-8 max-w-[52rem] space-y-4">
      <div className="flex items-start gap-4 sm:gap-5"><You className="size-14 shrink-0 sm:size-20" /><Bubble className="max-w-[34rem]"><p className="sr-only">You ask:</p><p className={cx(HAND, "text-xl sm:text-2xl")}>{you}</p></Bubble></div>
      <div className="flex items-start justify-end gap-4 sm:gap-5"><Bubble right tone="bg-brand-soft border-brand-pale" className="max-w-[36rem]"><p className="sr-only">{name} answers:</p><p className="text-lg leading-relaxed">{reply}</p></Bubble><RoadArt name={art} className="size-16 shrink-0 sm:size-24" /></div>
    </section>
  );
}
