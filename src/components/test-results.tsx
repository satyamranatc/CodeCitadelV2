"use client";
import { useState } from "react";
import { tidy, type CheckRow } from "@/lib/checks";
import { plural } from "@/lib/format";
import { neverRan, onlyExamples, whyNot } from "@/lib/why";
import { Check, Lock, X } from "./icons";
import { Sparks } from "./sparks";
import { cx, Ring } from "./ui";

/** Points when the problem has them, otherwise tests passed. */
export function Score({ passed, total, marks, points, note }: { passed: number; total: number; marks?: number | null; points?: number | null; note?: string }) {
  const has = marks !== null && marks !== undefined && Boolean(points), all = passed === total;
  return (
    <div className="flex items-center gap-4">
      <span className="relative shrink-0"><Ring key={`${passed}${marks}`} value={has ? (marks! / points!) * 100 : (passed / total) * 100} className="size-20"><strong className="block text-xl leading-none font-semibold">{has ? marks : passed}</strong><span className="text-xs text-muted">of {has ? points : total}</span></Ring>{all && total > 0 && <Sparks size="size-36!" late={760} />}</span>
      <div className="min-w-0"><h2 className="text-xl">{all ? "Every test passed" : passed ? `${passed} of ${total} tests passed` : "No test passed yet"}</h2>{note && <p className="mt-0.5 text-muted">{note}</p>}</div>
    </div>
  );
}

/** Text a program printed or was given. The line that isn't right is marked, so nobody has to hunt for it. */
const Lines = ({ label, text, mark, bad }: { label: string; text: string; mark?: number | undefined; bad?: boolean }) => {
  const lines = tidy(text).split("\n"), none = !text.trim();
  return <div className="min-w-0"><dt className="mb-1 text-sm text-muted">{label}</dt><dd className="max-h-52 overflow-auto rounded-lg bg-sunken py-2 font-mono text-sm leading-relaxed">{none ? <span className="px-3 text-muted">Nothing</span> : <div className="w-max min-w-full">{lines.map((l, i) => <div key={i} className={cx("min-h-[1.6em] px-3 whitespace-pre", i === mark && (bad ? "bg-danger-soft text-danger" : "bg-brand-soft text-brand-strong"))}>{l}</div>)}</div>}</dd></div>;
};
const Worth = ({ r }: { r: CheckRow }) => (r.worth === undefined ? null : <span className="num ml-auto shrink-0 text-sm text-muted"><span className={cx("font-semibold", r.pass && "text-brand-strong")}>{r.pass ? r.worth : 0}</span> of {plural(r.worth, "point")}</span>);

function One({ r, n }: { r: CheckRow; n: number }) {
  const why = whyNot(r), shut = r.hidden && !r.input && !r.expected;
  return (
    <div className="@container rounded-xl border border-line p-3.5">
      <div className="flex items-center gap-2"><h3 className="text-base">Test {n}{r.hidden && <span className="font-normal text-muted">, hidden</span>}</h3><Worth r={r} /></div>
      {why ? <div className="mt-2 rounded-lg bg-danger-soft px-3 py-2.5"><p className="font-medium text-danger">{why.say}</p><p className="mt-0.5 text-sm">{why.help}</p></div> : <p className="mt-1 text-sm text-muted">{shut ? "Your program also works with values you can’t see." : "It printed exactly what was asked."}</p>}
      {!shut && <dl className="mt-3 space-y-3">
        {r.input.trim() && <Lines label="Given" text={r.input} />}
        <div className={cx("grid gap-3", !r.pass && "@md:grid-cols-2")}><Lines label="Should print" text={r.expected} mark={why?.line} />{!r.pass && <Lines label="Your program printed" text={r.got} mark={why?.line} bad />}</div>
        {!r.pass && r.err.trim() && <div><dt className="mb-1 text-sm text-muted">Error</dt><dd><pre className="max-h-40 overflow-auto rounded-lg bg-sunken px-3 py-2 font-mono text-sm">{r.err.trim()}</pre></dd></div>}
      </dl>}
    </div>
  );
}
function Tests({ rows, fresh }: { rows: CheckRow[]; fresh?: boolean }) {
  const [at, setAt] = useState(Math.max(0, rows.findIndex((r) => !r.pass))), r = rows[at]!;
  return (
    <div className="space-y-3">
      <div role="group" aria-label="Tests" className="flex flex-wrap gap-1.5">{rows.map((x, i) => (
        <button key={i} type="button" aria-pressed={i === at} aria-label={`Test ${i + 1}, ${x.pass ? "passed" : "not passed"}${x.hidden ? ", hidden" : ""}`} onClick={() => setAt(i)} className={cx("num inline-flex min-h-11 min-w-13 items-center justify-center gap-1 rounded-xl border px-2.5 font-medium transition-colors", x.pass ? "bg-brand-soft text-brand-strong" : "bg-danger-soft text-danger", i === at ? "border-current" : "border-transparent hover:border-line-strong")}>
          {x.pass ? <Check aria-hidden className={cx("size-4", fresh && "stamp")} style={fresh ? { animationDelay: `${Math.min(i, 10) * 80}ms` } : undefined} /> : <X aria-hidden className="size-4" />}{i + 1}{x.hidden && <Lock aria-hidden className="size-3.5 opacity-70" />}</button>
      ))}</div>
      <One r={r} n={at + 1} />
    </div>
  );
}
/** What each test made of the code. The first one that failed is open, because that's the one to fix. `fresh` is for a program that just ran: its ticks are stamped on one after another. An exam goes without. */
export function TestResults({ rows, fresh }: { rows: CheckRow[]; fresh?: boolean }) {
  const broken = neverRan(rows);
  if (broken) { const why = whyNot(broken)!; return <div className="rounded-xl border border-line p-3.5"><h3 className="text-base">Your program didn&rsquo;t start</h3><div className="mt-2 rounded-lg bg-danger-soft px-3 py-2.5"><p className="font-medium text-danger">{why.say}</p><p className="mt-0.5 text-sm">{why.help}</p></div><pre className="mt-3 max-h-56 overflow-auto rounded-lg bg-sunken px-3 py-2 font-mono text-sm">{broken.err.trim()}</pre></div>; }
  return <>{onlyExamples(rows) && <p className="mb-3 rounded-xl bg-warn-soft p-3 text-warn">It works for the examples only. Work the answer out from the input instead of typing it in.</p>}<Tests key={rows.map((r) => `${+r.pass}${r.got.length}`).join()} rows={rows} fresh={fresh} /></>;
}
