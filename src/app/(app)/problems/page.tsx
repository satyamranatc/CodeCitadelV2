import type { Metadata } from "next";
import { ArrowRight, Check, Lock } from "@/components/icons";
import { InView } from "@/components/in-view";
import Link from "@/components/link";
import { Avatar, cx, Empty, LinkButton, Meter, PageHeader, Panel, Ring, Section, TableWrap, td, th } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { fmtAgo, plural } from "@/lib/format";
import { langOf } from "@/lib/labs";
import { needed } from "@/lib/logic";
import { openLabs } from "@/server/labs";
import { logicStudents, logicSummary, workbook } from "@/server/logic";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "Practice" };

export default async function Problems({ searchParams }: PageProps<"/problems">) {
  const user = await openLabs();
  if (!user) return <><PageHeader title="Practice" /><Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title="Practice" /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Practice" /></Panel></>;
  const { stage } = await searchParams, staff = user.role !== "student";
  const [b, s, students] = await Promise.all([workbook(user, typeof stage === "string" && /^\d$/.test(stage) ? Number(stage) : undefined), logicSummary(user.id), staff ? logicStudents(user) : []]), now = b.stages[b.shown]!;
  return (
    <>
      <PageHeader title="Practice" lead={`${b.total} questions, from your first line of code to recursion. Solve them in Python, C, C++, Java or JavaScript.`} />
      <Panel className="mb-8 flex flex-col gap-6 p-5 sm:flex-row sm:items-center sm:p-7">
        <div className="flex items-center gap-5"><Ring value={(b.solved / b.total) * 100} className="size-24 shrink-0"><span className="text-center leading-tight"><span className="num block text-2xl font-semibold">{b.solved}</span><span className="text-sm text-muted">of {b.total}</span></span></Ring><dl className="grid gap-x-8 gap-y-1 sm:hidden"><div><dt className="text-sm text-muted">This week</dt><dd className="num text-xl font-semibold">{s.week}</dd></div></dl></div>
        <div className="min-w-0 flex-1">{b.next ? <><p className="text-muted">{b.next.half ? "Pick up where you left off" : b.solved ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{b.next.title}</h2><p className="text-muted">{b.next.where}</p></> : <><h2 className="text-2xl">You solved all of them</h2><p className="text-muted">Try them again in another language.</p></>}</div>
        {b.next && <LinkButton href={`/problems/${b.next.id}`} className="shrink-0">{b.next.half ? "Continue" : "Solve it"}<ArrowRight aria-hidden /></LinkButton>}
        {!staff && b.solved > 0 && <dl className="hidden shrink-0 gap-8 border-l border-line pl-7 lg:flex">{[["This week", s.week], ["First try", s.first]].map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold">{v}</dd></div>)}</dl>}
      </Panel>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[18rem_minmax(0,1fr)]">
        <InView on={b.shown} aria-label="Stages" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:sticky lg:top-9 lg:overflow-visible"><ol className="flex gap-2 lg:block lg:space-y-1">{b.stages.map((x) => { const on = x.n === b.shown; return (
          <li key={x.n} className="shrink-0"><Link href={`/problems?stage=${x.n}`} scroll={false} aria-current={on ? "page" : undefined} className={cx("flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 transition-colors max-lg:border", on ? "bg-brand-soft text-brand-strong max-lg:border-transparent" : "max-lg:border-line max-lg:bg-surface hover:bg-sunken")}>
            <span className={cx("num grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", x.done === x.total ? "bg-brand text-on-brand" : on ? "bg-surface" : "bg-sunken text-muted")}>{x.done === x.total ? <Check className="size-4" aria-label="Finished" /> : x.open ? x.n + 1 : <Lock className="size-4" aria-label="Locked" />}</span>
            <span className="min-w-0 leading-tight"><span className="block font-medium whitespace-nowrap lg:whitespace-normal">{x.name}</span><span className="num block text-sm text-muted">{x.done} of {x.total}</span></span>
          </Link></li>); })}</ol></InView>
        <div className="space-y-8">
          <div><h2 className="text-2xl">{now.name}</h2><p className="mt-1 max-w-[65ch] text-muted">{now.goal}</p></div>
          {b.levels.map((l, i) => (
            <section key={l.name} aria-label={l.name}>
              <div className="mb-3 flex flex-wrap items-end justify-between gap-x-4 gap-y-1"><div><h3 className="text-lg">{l.name}</h3>{l.open ? <p className="max-w-[60ch] text-muted">{l.tip}</p> : <p className="flex items-center gap-1.5 text-muted"><Lock className="size-4" aria-hidden />{i ? `Solve ${needed(b.levels[i - 1]!.problems.length)} in “${b.levels[i - 1]!.name}”, or just its last question, to open this.` : `Finish “${b.stages[b.shown - 1]!.name}” first. Its last level opens this one.`}</p>}</div><span className="num text-sm text-muted">{l.done} of {l.problems.length}</span></div>
              {l.open && <><Meter value={(l.done / l.problems.length) * 100} label={`${l.done} of ${l.problems.length} solved`} />
                <ol className="mt-4 grid gap-2 sm:grid-cols-2">{l.problems.map((p, j) => <li key={p.id}><Link href={`/problems/${p.id}`} prefetch={false} className="group flex min-h-14 items-center gap-3 rounded-xl border border-line bg-surface px-4 py-2.5 transition-colors hover:border-brand">{p.solved ? <Check filled aria-label="Solved" className="size-6 shrink-0 text-brand" /> : <span className={cx("num grid size-6 shrink-0 place-items-center rounded-full border text-sm", p.tried ? "border-gold text-ink" : "border-line-strong text-muted")}>{j + 1}</span>}<span className="min-w-0 flex-1 leading-snug font-medium group-hover:text-brand-strong">{p.title}</span>{p.tried && !p.solved && <span className="text-sm text-muted">Tried</span>}</Link></li>)}</ol></>}
            </section>
          ))}
        </div>
      </div>
      {staff && <Section title={user.role === "admin" ? "Students" : "Your students"} className="mt-12">{students.length ? <TableWrap pin><thead><tr>{["Student", "Solved", "This week", "Furthest stage", "Tries", "Mostly in", "Last practised"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead><tbody>{students.map((p) => <tr key={p.id}><th scope="row" className={`${td} text-left font-medium`}><span className="flex items-center gap-3"><Avatar name={p.name} photo={p.photo} className="size-8 text-xs" />{p.name}</span></th><td className={`${td} num font-semibold`}>{p.solved}</td><td className={`${td} num`}>{p.week}</td><td className={`${td} whitespace-nowrap`}>{p.stage || "Not started"}</td><td className={`${td} num`}>{p.tries}</td><td className={td}>{p.lang && langOf(p.lang)?.name}</td><td className={`${td} whitespace-nowrap`}>{p.last && fmtAgo(p.last)}</td></tr>)}</tbody></TableWrap> : <Empty title="No students yet">{`Their progress through the ${plural(b.total, "question")} shows up here once they join your class.`}</Empty>}</Section>}
    </>
  );
}
