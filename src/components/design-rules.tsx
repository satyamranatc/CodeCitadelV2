import { PARTS, PASS, PERFECT, worthOf, type Part } from "@/lib/design/compare";
/** How the points are given, in one short table. */
export const DesignRules = () => (
  <details className="mt-10 rounded-2xl border border-line bg-surface p-5"><summary className="tap flex items-center justify-between gap-3 font-semibold">How the points work</summary>
    <p className="mt-3 max-w-[65ch] text-muted">Your page and the design are drawn in the same browser and measured piece by piece, so the points are never a guess. Then an AI teacher reads your code and says what to look at. {PASS} points solve a design, and it then earns 10 to 30 points on the leaderboard. {PERFECT} or more is pixel perfect.</p>
    <dl className="mt-4 max-w-md divide-y divide-line">{(Object.keys(PARTS) as Part[]).map((p) => <div key={p} className="flex justify-between gap-4 py-2"><dt>{PARTS[p]}</dt><dd className="num text-muted">{worthOf("sections")[p]}</dd></div>)}</dl>
    <p className="mt-2 text-sm text-muted">In the HTML group the right tags are worth 5, because the CSS is given. Where the HTML is given, only what your CSS changed earns points.</p></details>
);
