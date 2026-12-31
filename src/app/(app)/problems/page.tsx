import type { Metadata } from "next";
import { ArrowRight, Brush, Check, Code2, Database, Layers, Tree } from "@/components/icons";
import { InView } from "@/components/in-view";
import Link from "@/components/link";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { Badge, cx, LinkButton, PageHeader, Panel, Ring } from "@/components/ui";
import { BattleDoor } from "@/components/battle-door";
import { PartLinks } from "@/components/syllabus-road";
import { UnlockCard } from "@/components/unlock";
import { TASKS as DESIGN_TASKS } from "@/lib/design/tasks";
import { TOPICS } from "@/lib/dsa";
import { Batch } from "@/lib/models";
import { isManagementRole, isStaffRole } from "@/lib/rbac";
import type { BatchDoc } from "@/lib/types";
import { mayBattle } from "@/server/battle";
import { dataPaths, webPath } from "@/server/data-lab";
import { designProgress } from "@/server/design";
import { dsaProgress } from "@/server/dsa";
import { openLabs } from "@/server/labs";
import { logicSummary, workbook } from "@/server/logic";
import { partNow, syllabusOf } from "@/server/syllabus";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "Practice" };

export default async function Problems({ searchParams }: PageProps<"/problems">) {
  const user = await openLabs();
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title="Practice" art={<RoadArt name="lifter" />} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Practice" /></Panel></>;
  const sp = await searchParams, { stage } = sp, staff = isStaffRole(user.role);
  if (staff && !asStudent(sp)) return <><PageHeader title="Practice" art={<RoadArt name="lifter" />} lead={`The workbook of small programs. ${isManagementRole(user.role) ? "See how far each class is." : "Give questions from it as homework inside a class."}`}><SeeAsStudent href="/problems" /><LinkButton variant="secondary" href="/problems/dsa">DSA</LinkButton><LinkButton variant="secondary" href="/design">Web design</LinkButton><LinkButton variant="secondary" href="/javascript">JavaScript</LinkButton><LinkButton variant="secondary" href="/data-lab">Data labs</LinkButton></PageHeader><ManageView user={user} area="practice" path="/problems" sp={sp} thing="question" /></>;
  const [b, s, design, js, react, da, dsa] = await Promise.all([workbook(user, typeof stage === "string" && /^\d$/.test(stage) ? Number(stage) : undefined), logicSummary(user.id), designProgress(user.id), webPath("javascript", user), webPath("react", user), dataPaths(user), dsaProgress(user.id)]), now = b.stages[b.shown]!;
  const mine = staff ? [] : await Batch.find({ students: user.id, archivedAt: null }).select("subjectId").sort({ createdAt: -1 }).lean<BatchDoc[]>(), onNow = [...(await syllabusOf(mine.map((c) => ({ id: String(c._id), subjectId: c.subjectId })), user)).values()].flatMap((x) => partNow(x) ?? []).filter((p) => p.links.some((l) => l.label === "Practise"));
  // One level is unfolded when the page arrives: the one being worked on.
  const current = Math.max(0, b.levels.findIndex((l) => l.done < l.problems.length));
  return (
    <>
      {staff && <BackToManage href="/problems" />}
      <PageHeader title="Practice" art={<RoadArt name="lifter" />} lead="Solve one small program at a time. Start anywhere: every section is open." />
      {!staff && <div className={cx("mb-4 grid grid-cols-1 gap-4", mayBattle(user) && "lg:grid-cols-[minmax(0,1fr)_20rem]")}>
        <Panel className="flex flex-col overflow-hidden">
          <div className="flex flex-1 flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:p-7">
            <Ring value={(b.solved / b.total) * 100} className="size-20 max-sm:hidden"><span className="num text-lg font-semibold">{Math.round((b.solved / b.total) * 100)}%</span></Ring>
            <div className="min-w-0 flex-1 basis-60">{b.next ? <><p className="text-muted">{b.next.half ? "Pick up where you left off" : b.solved ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{b.next.title}</h2><p className="text-muted">{b.next.where}</p></> : <><h2 className="text-2xl">You solved all of them</h2><p className="text-muted">Try them again in another language.</p></>}</div>
            {b.next && <LinkButton href={`/problems/${b.next.id}`} className="shrink-0 max-sm:w-full">{b.next.half ? "Continue" : "Solve it"}<ArrowRight aria-hidden /></LinkButton>}
          </div>
          <dl className="grid grid-cols-3 border-t border-line">{([["Solved", `${b.solved} of ${b.total}`], ["This week", s.week], ["First try", s.first]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse border-l border-line px-4 py-3 first:border-0 sm:px-7 sm:py-4"><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-semibold sm:text-xl">{v}</dd></div>)}</dl>
        </Panel>
        {mayBattle(user) && <BattleDoor name={user.name} photo={user.photo} />}
      </div>}
      {onNow.length > 0 && <Panel className="mb-4 flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4"><p className="min-w-0 flex-1 basis-56 leading-snug"><span className="block text-sm text-muted">Your class is on</span><span className="font-semibold">{onNow[0]!.title}</span></p><PartLinks links={onNow[0]!.links} title={onNow[0]!.title} /></Panel>}
      <nav aria-label="Other practice" className="mb-10 grid grid-cols-1 gap-4 lg:grid-cols-2">{([
        ["/problems/dsa", "DSA", "Watch every step", Tree, staff ? `${TOPICS.length} topics` : `${dsa.known.size} of ${TOPICS.length} known`],
        ["/design", "Web design", "Copy a design with HTML and CSS", Brush, staff ? `${DESIGN_TASKS.length} designs` : `${design.solved} of ${DESIGN_TASKS.length} solved`],
        ["/javascript", "JavaScript", "From the first line to small apps", Code2, staff ? `${js.total} questions` : `${js.solved} of ${js.total} solved`],
        ["/react", "React", "Build real screens from small parts", Layers, staff ? `${react.total} questions` : `${react.solved} of ${react.total} solved`],
        ["/data-lab", "Data", "SQL first, then pandas and charts", Database, staff ? `${da.total} questions` : `${da.solved} of ${da.total} solved`],
      ] as const).map(([href, title, about, Icon, count]) => (
        <Link key={href} href={href} className="group flex items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-colors last:odd:col-span-full hover:border-brand"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon className="size-5.5" aria-hidden /></span><span className="min-w-0 flex-1"><span className="block leading-tight font-semibold">{title}</span><span className="mt-0.5 block truncate text-sm text-muted">{about}</span></span><span className="num shrink-0 text-sm text-muted">{count}</span><ArrowRight aria-hidden className="size-5 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link>
      ))}</nav>
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-8 lg:grid-cols-[17rem_minmax(0,1fr)]">
        <InView on={b.shown} aria-label="Stages" className="-mx-4 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0 lg:sticky lg:top-9 lg:overflow-visible"><ol className="flex gap-2 lg:block lg:space-y-1">{b.stages.map((x) => { const on = x.n === b.shown; return (
          <li key={x.n} className="shrink-0"><Link href={`/problems?${staff ? "as=student&" : ""}stage=${x.n}`} scroll={false} aria-current={on ? "page" : undefined} className={cx("flex min-h-12 items-center gap-3 rounded-xl px-3 py-2 transition-colors max-lg:border", on ? "bg-brand-soft text-brand-strong max-lg:border-transparent" : "max-lg:border-line max-lg:bg-surface hover:bg-sunken")}>
            <span className={cx("num grid size-8 shrink-0 place-items-center rounded-full text-sm font-semibold", x.done === x.total ? "bg-brand text-on-brand" : on ? "bg-surface" : "bg-sunken text-muted")}>{x.done === x.total ? <Check className="size-4" aria-label="Finished" /> : x.n + 1}</span>
            <span className="min-w-0 leading-tight"><span className="block font-medium whitespace-nowrap lg:whitespace-normal">{x.name}</span><span className="num block text-sm text-muted">{staff ? `${x.total} questions` : `${x.done} of ${x.total}`}</span></span>
          </Link></li>); })}</ol></InView>
        <div>
          <h2 className="text-2xl">{now.name}</h2><p className="mt-1 mb-5 max-w-[65ch] text-muted">{now.goal}</p>
          <div className="space-y-3">{b.levels.map((l, i) => (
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
