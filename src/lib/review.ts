import { z } from "zod";
import type { LabFile } from "./labs";

/** A practice check out of 10, for programs that have no tests. It never goes on a report card. */
export const PARTS = { does: ["Does the job", 5], runs: ["Runs without errors", 2], careful: ["Handles other inputs", 1.5], neat: ["Easy to read", 1.5] } as const;
type Part = keyof typeof PARTS;
export interface Review { points: number; parts: { part: Part; points: number }[]; good: string[]; fix: { line: number | null; text: string } | null; next: string; at: string }
export type Ran = "ok" | "failed" | "unknown";

/** Sentences from the AI sometimes start small. */
export const neatly = (s: string) => { const t = s.trim(); return t && t[0]!.toUpperCase() + t.slice(1); };
const half = (n: number, max: number) => Math.min(max, Math.max(0, Math.round(n * 2) / 2));
export const reviewSchema = z.object({
  /** Whether the output is right in full. Nearly right is still wrong, so it caps the first part. */
  complete: z.boolean().default(true), does: z.coerce.number(), careful: z.coerce.number(), neat: z.coerce.number(),
  good: z.array(z.coerce.string()).nullish().transform((l) => (l ?? []).map(neatly).filter(Boolean).slice(0, 2)),
  fix: z.object({ line: z.coerce.number().int().positive().nullish().catch(null), text: z.coerce.string() }).nullish(),
  next: z.coerce.string().default(""),
});
/** The AI judges three parts. Whether it ran is a fact, so that part is ours, and code that crashes can't be said to work. */
export function toReview(r: z.output<typeof reviewSchema>, ran: Ran, files: LabFile[]): Review {
  const crashed = ran === "failed", top = PARTS.does[1], lines = files[0]?.content.split("\n").length ?? 0;
  const does = half(r.does, crashed ? 2 : r.complete ? top : 3);
  const points: Record<Part, number> = { does, runs: crashed || !does ? 0 : 2, careful: crashed || !does ? 0 : half(r.careful, r.complete ? 1.5 : 1), neat: does ? half(r.neat, 1.5) : 0 };
  const parts = (Object.keys(PARTS) as Part[]).map((part) => ({ part, points: points[part] })), line = r.fix?.line ?? null;
  return { points: parts.reduce((n, p) => n + p.points, 0), parts, good: r.good, fix: r.fix?.text.trim() ? { text: neatly(r.fix.text), line: line && line <= lines ? line : null } : null, next: neatly(r.next), at: new Date().toISOString() };
}
