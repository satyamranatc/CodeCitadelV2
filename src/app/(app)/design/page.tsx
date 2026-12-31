import type { Metadata } from "next";
import { DesignRules } from "@/components/design-rules";
import { Thumb } from "@/components/design-stage";
import { ArrowRight, Check } from "@/components/icons";
import Link from "@/components/link";
import { asStudent, BackToManage, ManageView, SeeAsStudent } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { Choices, cx, LinkButton, Meter, PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { WebChoices } from "@/components/web-choices";
import { STEPS } from "@/lib/design/basics";
import { GROUPS, sheetOf, TASKS, type Group, type Task } from "@/lib/design/tasks";
import { isStaffRole } from "@/lib/rbac";
import { designProgress } from "@/server/design";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";
export const metadata: Metadata = { title: "Design practice" };
/** One to three filled dots, with the word beside them. */
const Hard = ({ level }: { level: Task["level"] }) => <span className="inline-flex items-center gap-1.5"><span aria-hidden className="flex gap-1">{[1, 2, 3].map((n) => <span key={n} className={cx("size-1.5 rounded-full", n <= level ? "bg-brand" : "bg-line-strong/40")} />)}</span>{["", "Easy", "Medium", "Hard"][level]}</span>;
/** A design lying on a mat, so a white page doesn't melt into its white card. */
const Mat = ({ t, className }: { t: Task; className?: string }) => <div className={cx("overflow-hidden bg-brand-soft/70 px-5 pt-5", className)}><div className="overflow-hidden rounded-t-lg shadow-[0_6px_24px_rgb(67_56_202/0.14)] transition-transform duration-300 ease-out group-hover:-translate-y-1"><Thumb html={t.html} css={sheetOf(t, t.css)} width={t.width} height={t.height} /></div></div>;
const GRID = "grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3";

export default async function Designs({ searchParams }: PageProps<"/design">) {
  const user = await openLabs();
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title="Design practice" art={<RoadArt name="palette" />} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Design practice" /></Panel></>;
  const staff = isStaffRole(user.role), sp = await searchParams, { group } = sp;
  if (staff && !asStudent(sp)) return <><PageHeader title="Design practice" art={<RoadArt name="palette" />} lead={`${TASKS.length} designs to copy in HTML and CSS. Open one to see each student's page beside it.`}><SeeAsStudent href="/design" /></PageHeader><div className="mb-6 flex"><WebChoices on="design" /></div><ManageView user={user} area="design" path="/design" sp={sp} thing="design" /></>;
  const p = await designProgress(user.id), names = Object.keys(GROUPS) as Group[], on = names.find((g) => g === group) ?? p.next?.group ?? "html", list = TASKS.filter((t) => t.group === on);
  const card = (t: Task) => { const d = p.by.get(t.id); return (
        <li key={t.id}><Link href={`/design/${t.id}`} prefetch={false} className="group block h-full overflow-hidden rounded-2xl border border-line bg-surface transition-[border-color,box-shadow] duration-200 hover:border-brand hover:shadow-[0_8px_28px_rgb(67_56_202/0.10)]">
          <Mat t={t} />
          <div className="relative flex items-center gap-3 border-t border-line bg-surface p-4"><div className="min-w-0 flex-1"><h3 className="truncate text-base group-hover:text-brand-strong">{t.title}</h3><p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-sm text-muted"><Hard level={t.level} />{t.phone && <span>Phone too</span>}</p></div>{d?.solvedAt ? <span className="num flex items-center gap-1.5 font-semibold text-brand-strong"><Check filled aria-label="Solved" className="size-6 text-brand" />{d.best}</span> : d?.tries ? <span className={cx("num rounded-full bg-gold-soft px-2.5 py-0.5 text-sm font-medium text-gold")}>{d.best} of 10</span> : <ArrowRight aria-hidden className="size-5 text-muted opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />}</div>
        </Link></li>); };
  return (
    <>
      {staff && <BackToManage href="/design" />}
      <PageHeader title="Design practice" art={<RoadArt name="palette" />} lead={`Copy ${TASKS.length} real designs in HTML and CSS. Each one is measured against yours and gets points out of 10.`}></PageHeader>
      <div className="mb-6 flex"><WebChoices on="design" student={staff} /></div>
      {!staff && <Panel className="mb-8 overflow-hidden">
        <div className="group grid grid-cols-1 gap-y-5 sm:grid-cols-[minmax(0,1fr)_20rem] lg:grid-cols-[minmax(0,1fr)_26rem]">
          {p.next ? <><div className="min-w-0 self-center p-5 sm:p-7"><p className="text-muted">{p.half ? "Pick up where you left off" : p.solved ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{p.next.title}</h2><p className="mt-1 max-w-[55ch] text-muted">{p.next.ask}</p><LinkButton href={`/design/${p.next.id}`} className="mt-5 max-sm:w-full">{p.half ? "Continue" : "Build it"}<ArrowRight aria-hidden /></LinkButton></div><Mat t={p.next} className="max-sm:hidden sm:px-8 sm:pt-7" /></> : <div className="p-5 sm:p-7"><h2 className="text-2xl">You copied all of them</h2><p className="text-muted">Go back and turn every one into a pixel perfect 9.5.</p></div>}
        </div>
        <dl className="grid grid-cols-3 border-t border-line">{([["Solved", `${p.solved} of ${TASKS.length}`], ["Pixel perfect", p.perfect], ["Tried", p.by.size]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse border-l border-line px-4 py-3 first:border-0 sm:px-7 sm:py-4"><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-semibold sm:text-xl">{v}</dd></div>)}</dl>
        <Meter value={(p.solved / TASKS.length) * 100} label={`${p.solved} of ${TASKS.length} solved`} />
      </Panel>}
      <Choices label="Kind of design" items={names.map((g) => { const all = TASKS.filter((t) => t.group === g), done = all.filter((t) => p.by.get(t.id)?.solvedAt).length; return { href: `/design?${staff ? "as=student&" : ""}group=${g}`, on: g === on, label: <>{GROUPS[g][0]}<span className="num ml-2 text-sm font-normal text-muted">{staff ? all.length : `${done}/${all.length}`}</span></> }; })} />
      <p className="mt-4 mb-5 max-w-[65ch] text-muted">{GROUPS[on][1]}</p>
      {on === "css" ? <ol className="space-y-10">{STEPS.map(([name, about], i) => { const own = list.filter((t) => t.step === i + 1), done = own.filter((t) => p.by.get(t.id)?.solvedAt).length; return (
        <li key={name}><div className="mb-4 flex items-center gap-3.5">{done === own.length ? <Check filled aria-hidden className="size-11 shrink-0 text-brand" /> : <span aria-hidden className="num grid size-11 shrink-0 place-items-center rounded-full bg-brand-soft text-lg font-semibold text-brand-strong">{i + 1}</span>}<div className="min-w-0 flex-1"><h2 className="text-xl"><span className="sr-only">Level {i + 1}: </span>{name}</h2><p className="text-muted">{about}</p></div>{!staff && <span className="num text-sm whitespace-nowrap text-muted">{done} of {own.length}</span>}</div><ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">{own.map(card)}</ul></li>); })}</ol>
        : <ul className={GRID}>{list.map(card)}</ul>}
      <DesignRules />
    </>
  );
}
