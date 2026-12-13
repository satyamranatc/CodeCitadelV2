"use client";
import type { CheckRow } from "@/lib/checks";
import { plural } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { LOGIC_LANGS } from "@/lib/logic";
import type { LogicProblem } from "@/server/logic";
import { TestResults } from "./checks";
import { ArrowRight, Check } from "./icons";
import Link from "./link";
import { cx, LinkButton } from "./ui";

export interface Verdict { rows: CheckRow[]; passed: number; total: number; isNew: boolean; left: number; next: { id: string; title: string } | null }
const Block = ({ label, text }: { label: string; text: string }) => <div><dt className="text-muted">{label}</dt><dd><pre className="overflow-x-auto font-mono">{text}</pre></dd></div>;

/** The question, its examples and what the judge said, beside the editor. */
export function JudgePanel({ p, verdict: v, busy, className }: { p: LogicProblem; verdict: Verdict | null; busy: boolean; className?: string }) {
  const won = v && v.passed === v.total, hidden = p.tests.filter((t) => t.hidden).length, has = Boolean(p.inputs[0]);
  return (
    <section aria-label="Problem" className={cx("overflow-y-auto rounded-2xl border border-line bg-surface p-5 max-sm:absolute max-sm:inset-0 max-sm:z-10 sm:w-80 sm:shrink-0 xl:w-[26rem]", className)}>
      <nav aria-label="Language" className="-mx-1 mb-4 flex flex-wrap gap-1">{LOGIC_LANGS.map((k) => <Link key={k} href={`/problems/${p.id}?lang=${k}`} replace aria-current={k === p.lang ? "true" : undefined} className={cx("inline-flex min-h-10 items-center gap-1 rounded-full px-3 text-sm font-medium transition-colors", k === p.lang ? "bg-brand-soft text-brand-strong" : "text-muted hover:bg-sunken hover:text-ink")}>{langOf(k)!.name}{p.solved.includes(k) && <Check filled aria-label="solved" className="size-4 text-brand" />}</Link>)}</nav>
      <div aria-live="polite">
        {busy ? <p className="mb-5 rounded-xl bg-sunken p-4">Running your program against {plural(p.tests.length, "test")}</p> : v && <div className="mb-6">
          <h2 className="text-2xl">{won ? "Solved" : `${v.passed} of ${v.total} tests passed`}</h2>
          {won ? <p className="mt-1 text-muted">{v.isNew ? (v.left ? `${plural(v.left, "more question")} in this level and the next one opens.` : "The next level is open for you.") : "It works here too."}</p> : <p className="mt-1 text-muted">Open the test that failed and compare the two outputs line by line.</p>}
          {won && <div className="mt-4">{v.next ? <LinkButton href={`/problems/${v.next.id}?lang=${p.lang}`}>Next: {v.next.title}<ArrowRight aria-hidden /></LinkButton> : <LinkButton href="/problems">You finished everything here</LinkButton>}</div>}
          <div className="mt-4"><TestResults rows={v.rows} /></div>
        </div>}
      </div>
      <p className="text-sm text-muted">{p.where}</p>
      <p className="prose-text mt-1.5">{p.ask}</p>
      <div className="mt-5 space-y-3">{p.tests.filter((t) => !t.hidden).map((t, i) => <div key={i} className="rounded-xl bg-sunken p-3"><h3 className="text-base">{has ? `Example ${i + 1}` : "Your program should print"}</h3><dl className="mt-1.5 space-y-2 text-sm">{t.input && <Block label="Input" text={t.input} />}{has ? <Block label="Output" text={t.output || "(nothing)"} /> : <div><dt className="sr-only">Output</dt><dd><pre className="max-h-64 overflow-auto font-mono">{t.output}</pre></dd></div>}</dl></div>)}</div>
      {hidden > 0 && <p className="mt-3 text-sm text-muted">And {plural(hidden, "hidden test")}.</p>}
      <p className="mt-5 rounded-xl bg-brand-soft p-3"><span className="font-medium text-brand-strong">Tip.</span> {p.tip}</p>
      {has && <p className="mt-3 text-sm text-muted">{p.lang === "python" ? "Print only the answer. Words inside input() are fine." : "Print only the answer, without words like “Enter a number”."} To try it yourself with Run, type the input in the box beside the code first.</p>}
    </section>
  );
}
