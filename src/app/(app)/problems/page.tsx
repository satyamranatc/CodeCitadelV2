import type { Metadata } from "next";
import { ArrowRight, BarChart3, Brush, Check, Code2, Lock } from "@/components/icons";
import { InView } from "@/components/in-view";
import Link from "@/components/link";
import { Badge, cx, Empty, LinkButton, Meter, PageHeader, Panel, Ring } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { TASKS as DESIGN_TASKS } from "@/lib/design/tasks";
import { needed } from "@/lib/logic";
import { dataLabSummary } from "@/server/data-lab";
import { designProgress } from "@/server/design";
import { openLabs } from "@/server/labs";
import { logicSummary, workbook } from "@/server/logic";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "Practice" };

export default async function Problems({ searchParams }: PageProps<"/problems">) {
  const user = await openLabs();
  if (!user) return <><PageHeader title="Practice" /><Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title="Practice" /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Practice" /></Panel></>;
  const { stage } = await searchParams, staff = user.role !== "student";
  const [b, s, design, da] = await Promise.all([workbook(user, typeof stage === "string" && /^\d$/.test(stage) ? Number(stage) : undefined), logicSummary(user.id), designProgress(user.id), dataLabSummary(user.id)]), now = b.stages[b.shown]!;
  // One level is open when the page arrives: the one being worked on.
  const current = Math.max(0, b.levels.findIndex((l) => l.open && l.done < l.problems.length));
  return (
    <>
      <PageHeader title="Practice" lead="Pick a track to practise: Core Coding, Web design, or Data Analytics.">{staff && <LinkButton variant="secondary" href="/students">Student progress</LinkButton>}</PageHeader>
      <section aria-label="Practice tracks" className="mb-8 grid gap-4 md:grid-cols-3">
        <Panel className="flex flex-col justify-between p-5 border-brand/50">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Code2 className="size-5" aria-hidden /></span>
              <Badge tone="brand">{staff ? `${b.total} problems` : `${b.solved} of ${b.total}`}</Badge>
            </div>
            <h2 className="mt-4 text-xl">Core Coding</h2>
            <p className="mt-1 text-sm text-muted">Logic workbook and coding problems in Python, C, C++, Java and JavaScript.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <a href="#workbook" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-brand px-3 text-sm font-medium text-on-brand hover:bg-brand-strong">Open workbook<ArrowRight className="size-4" aria-hidden /></a>
            <LinkButton href="/labs" variant="secondary" size="sm">Labs</LinkButton>
          </div>
        </Panel>
        <Panel className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-gold-soft text-gold"><Brush className="size-5" aria-hidden /></span>
              <Badge tone="gold">{staff ? `${DESIGN_TASKS.length} designs` : `${design.solved} of ${DESIGN_TASKS.length}`}</Badge>
            </div>
            <h2 className="mt-4 text-xl">Web</h2>
            <p className="mt-1 text-sm text-muted">Build real HTML &amp; CSS layouts checked pixel by pixel, plus browser Web Labs.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <LinkButton href="/design" size="sm">Design practice<ArrowRight className="size-4" aria-hidden /></LinkButton>
            <LinkButton href="/labs/new?lang=html" variant="secondary" size="sm">Web lab</LinkButton>
          </div>
        </Panel>
        <Panel className="flex flex-col justify-between p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="grid size-10 place-items-center rounded-xl bg-sunken text-ink"><BarChart3 className="size-5" aria-hidden /></span>
              <Badge tone={da.points > 0 ? "brand" : "neutral"}>{staff ? `${da.total} labs` : `${da.points} / ${da.maxPoints} pts`}</Badge>
            </div>
            <h2 className="mt-4 text-xl">Data Analytics</h2>
            <p className="mt-1 text-sm text-muted">Separate Pandas &amp; Matplotlib labs with real CSV data, levels, and points — plus SQL &amp; Power BI.</p>
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <LinkButton href="/data-lab/pandas" size="sm">Pandas lab<ArrowRight className="size-4" aria-hidden /></LinkButton>
            <LinkButton href="/data-lab/matplotlib" size="sm" variant="secondary">Matplotlib lab</LinkButton>
            <LinkButton href="/labs/new?lang=mysql" variant="secondary" size="sm">SQL lab</LinkButton>
            <LinkButton href="/notes/sql" variant="secondary" size="sm">SQL notes</LinkButton>
          </div>
        </Panel>
      </section>
      {!staff && <Panel id="workbook" className="mb-8 overflow-hidden scroll-mt-8">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:p-7">
          <div className="min-w-0 flex-1 basis-60">{b.next ? <><p className="text-muted">{b.next.half ? "Pick up where you left off" : b.solved ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{b.next.title}</h2><p className="text-muted">{b.next.where}</p></> : <><h2 className="text-2xl">You solved all of them</h2><p className="text-muted">Try them again in another language.</p></>}</div>
          {b.next && <LinkButton href={`/problems/${b.next.id}`} className="shrink-0 max-sm:w-full">{b.next.half ? "Continue" : "Solve it"}<ArrowRight aria-hidden /></LinkButton>}
        </div>
        <dl className="grid grid-cols-3 border-t border-line">{([["Solved", `${b.solved} of ${b.total}`], ["This week", s.week], ["First try", s.first]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse border-l border-line px-4 py-3 first:border-0 sm:px-7 sm:py-4"><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-semibold sm:text-xl">{v}</dd></div>)}</dl>
        <Meter value={(b.solved / b.total) * 100} label={`${b.solved} of ${b.total} solved`} />
      </Panel>}
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <InView on={b.shown} aria-label="Stages" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:sticky lg:top-9 lg:overflow-visible"><ol className="flex gap-2 lg:block lg:space-y-1">{b.stages.map((x) => { const on = x.n === b.shown; return (
          <li key={x.n} className="shrink-0"><Link href={`/problems?stage=${x.n}`} scroll={false} aria-current={on ? "page" : undefined} className={cx("flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 transition-colors max-lg:border", on ? "bg-brand-soft text-brand-strong max-lg:border-transparent" : "max-lg:border-line max-lg:bg-surface hover:bg-sunken")}>
            <span className={cx("num grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", x.done === x.total ? "bg-brand text-on-brand" : on ? "bg-surface" : "bg-sunken text-muted")}>{x.done === x.total ? <Check className="size-4" aria-label="Finished" /> : x.open ? x.n + 1 : <Lock className="size-4" aria-label="Locked" />}</span>
            <span className="min-w-0 leading-tight"><span className="block font-medium whitespace-nowrap lg:whitespace-normal">{x.name}</span><span className="num block text-sm text-muted">{staff ? `${x.total} questions` : `${x.done} of ${x.total}`}</span></span>
          </Link></li>); })}</ol></InView>
        <div>
          <h2 className="text-2xl">{now.name}</h2><p className="mt-1 mb-5 max-w-[65ch] text-muted">{now.goal}</p>
          <div className="space-y-3">{b.levels.map((l, i) => !l.open ? (
            <div key={l.name} className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong/50 px-4 py-4 sm:px-5"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-muted"><Lock className="size-5" aria-hidden /></span><div className="min-w-0"><h3>{l.name}</h3><p className="text-sm text-muted">{i ? `Solve ${needed(b.levels[i - 1]!.problems.length)} in “${b.levels[i - 1]!.name}”, or just its last question, to open this.` : `Finish “${b.stages[b.shown - 1]!.name}” first. Its last level opens this one.`}</p></div></div>
          ) : (
            <Panel key={`${b.shown}${l.name}`} className="overflow-hidden"><details open={i === current}>
              <summary className="flex min-h-18 items-center gap-4 px-4 py-3 sm:px-5"><Ring value={(l.done / l.problems.length) * 100} className="size-11">{l.done === l.problems.length ? <Check className="size-5 text-brand" aria-hidden /> : <span className="text-sm font-semibold">{l.done}</span>}</Ring><span className="min-w-0 flex-1"><span role="heading" aria-level={3} className="block text-lg leading-tight font-semibold [font-stretch:112%]">{l.name}</span><span className="num block text-sm text-muted">{l.done === l.problems.length ? `All ${l.problems.length} solved` : `${l.done} of ${l.problems.length} solved`}</span></span></summary>
              <p className="max-w-[65ch] px-4 pb-4 text-muted sm:px-5">{l.tip}</p>
              <ol className="border-t border-line">{l.problems.map((p, j) => <li key={p.id} className="border-t border-line first:border-0"><Link href={`/problems/${p.id}`} prefetch={false} className={cx("group flex min-h-13 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-sunken sm:px-5", p.id === b.next?.id && !staff && "bg-brand-soft")}>{p.solved ? <Check filled aria-label="Solved" className="size-7 shrink-0 text-brand" /> : <span className={cx("num grid size-7 shrink-0 place-items-center rounded-full border text-sm", p.tried ? "border-gold-mark bg-gold-soft text-gold" : "border-line-strong text-muted")}>{j + 1}</span>}<span className={cx("min-w-0 flex-1 leading-snug", !p.solved && "font-medium")}>{p.title}</span>{p.tried && !p.solved ? <Badge tone="gold">Tried</Badge> : p.id === b.next?.id && !staff ? <span className="text-sm font-medium text-brand-strong">Next</span> : null}<ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>)}</ol>
            </details></Panel>
          ))}</div>
        </div>
      </div>
    </>
  );
}
