import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Buddy } from "@/components/buddy";
import { ArrowRight, Check, Lock, Play } from "@/components/icons";
import Link from "@/components/link";
import { BackToManage } from "@/components/manage-view";
import { RoadArt } from "@/components/roadmap-art";
import { Road, Trail } from "@/components/roadmap-view";
import { Badge, Choices, cx, Empty, LinkButton, PageHeader, Panel } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { plural } from "@/lib/format";
import { HOSTS, isTrack, TRACKS } from "@/lib/data-lab";
import { isStaffRole } from "@/lib/rbac";
import { dataLabRows, pathOf } from "@/server/data-lab";
import { openLabs } from "@/server/labs";
import { unlockOf } from "@/server/unlock";

/** pandas and Matplotlib had pages of their own once. */
const MOVED = new Set(["pandas", "matplotlib"]);
export async function generateMetadata({ params }: PageProps<"/data-lab/[track]">): Promise<Metadata> {
  const { track } = await params;
  return { title: isTrack(track) ? TRACKS[track].name : "Data labs" };
}

export default async function DataTrackPage({ params }: PageProps<"/data-lab/[track]">) {
  const { track } = await params;
  if (MOVED.has(track)) redirect("/data-lab/python");
  if (!isTrack(track)) notFound();
  const t = TRACKS[track], user = await openLabs();
  if (!user) return <><PageHeader title={t.name} art={<RoadArt name={track === "sql" ? "database" : "panda"} />} /><Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title={t.name} art={<RoadArt name={track === "sql" ? "database" : "panda"} />} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Data labs" /></Panel></>;
  const staff = isStaffRole(user.role), p = pathOf(track, await dataLabRows(user.id), staff), current = p.next?.level ?? 1;
  return (
    <>
      {staff && <BackToManage href="/data-lab" />}
      <header className="mb-8 overflow-hidden rounded-3xl bg-brand-soft p-5 sm:p-8">
        <div className="flex items-center gap-6"><div className="min-w-0 flex-1">
          <div className="flex"><Choices label="Path" items={[{ href: "/data-lab/sql", on: track === "sql", label: "SQL" }, { href: "/data-lab/python", on: track === "python", label: "Python Libraries" }]} /></div>
          <h1 className="mt-5 text-3xl sm:text-5xl">{t.name}</h1><p className="mt-2 text-lg font-medium text-brand-strong">{HOSTS[track].hello}</p><p className="mt-2 max-w-[60ch] text-muted">{t.about}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">{!staff && p.next && <LinkButton href={`/data-lab/${track}/${p.next.id}`} className="max-sm:w-full">{p.next.tried || p.solved ? `Go on: ${p.next.title}` : "Start with the first one"}<ArrowRight aria-hidden /></LinkButton>}<LinkButton href={`/data-lab/${track}/play`} variant="secondary" className="max-sm:w-full"><Play aria-hidden />Playground</LinkButton></div>
        </div><RoadArt name={HOSTS[track].art} className="size-44 shrink-0 max-md:hidden lg:size-56" /></div>
        {!staff && <><Trail ids={p.levels.map((l) => String(l.level))} done={Object.fromEntries(p.levels.map((l) => [l.level, l.done === l.tasks.length]))} here={p.levels.findIndex((l) => l.done < l.tasks.length)} />
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">{([["Solved", `${p.solved} of ${p.total}`], ["Points", `${p.points} of ${p.most}`], ["Right the first time", p.first], ["Levels finished", `${p.levels.filter((l) => l.done === l.tasks.length).length} of ${p.levels.length}`]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold sm:text-2xl">{v}</dd></div>)}</dl></>}
      </header>
      <ol>{p.levels.map((l, i) => {
        const full = l.done === l.tasks.length, side = i % 2 ? 1 : -1, now = l.level === current && !staff;
        return (
          <li key={l.level} className="grid grid-cols-[3rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-5">
            <div className="flex flex-col"><span className="relative h-9 shrink-0">{i > 0 && <Road half="top" side={side} passed={p.levels[i - 1]!.done === p.levels[i - 1]!.tasks.length} />}</span>
              <span aria-hidden className={cx("num relative z-10 mx-auto grid size-11 shrink-0 place-items-center rounded-full border-4 font-semibold sm:size-12", full ? "border-brand bg-brand text-on-brand" : now ? "border-brand bg-surface text-brand-strong ring-8 ring-brand-soft" : "border-line bg-surface text-muted")}>{full ? <Check className="size-5.5" /> : l.open ? l.level : <Lock className="size-4.5" />}</span>
              <span className="relative min-h-9 flex-1">{i < p.levels.length - 1 && <Road half="bottom" side={side === 1 ? -1 : 1} passed={full} />}</span></div>
            {!l.open ? <div className="my-2 flex items-center gap-4 rounded-2xl border-2 border-dashed border-line px-4 py-4 sm:px-6"><div className="min-w-0 flex-1"><h2 className="text-lg!"><span className="sr-only">Level {l.level}: </span>{l.name}</h2><p className="mt-0.5 text-muted">{p.levels[i - 1]!.open ? `Solve ${p.levels[i - 1]!.left} more in level ${l.level - 1} to open this.` : `Opens after level ${l.level - 1}.`}</p></div><RoadArt name={l.art} className="size-16 shrink-0 opacity-35 grayscale sm:size-20" /></div>
            : <Panel className={cx("my-2 overflow-hidden", now && "border-brand/50 shadow-[0_10px_40px_-18px_var(--brand)]")}><details open={now || (staff && !i)}>
              <summary className="flex items-center gap-4 p-4 sm:px-6"><span className="min-w-0 flex-1">{now && <span className="block text-sm font-semibold text-brand-strong">{p.solved ? "You are here" : "Start here"}</span>}<span role="heading" aria-level={2} className="block text-xl leading-tight font-semibold [font-stretch:112%]"><span className="sr-only">Level {l.level}: </span>{l.name}</span><span className="mt-1 block max-w-[60ch] text-muted">{l.goal}</span><span className="num mt-1.5 block text-sm text-muted">{staff ? plural(l.tasks.length, "question") : full ? `All ${l.tasks.length} solved` : `${l.done} of ${l.tasks.length} solved`}, {l.points} points each</span></span><RoadArt name={l.art} className="size-18 shrink-0 sm:size-24" /></summary>
              {l.read && <p className="px-4 pb-4 text-muted sm:px-6">New to this? Read <Link href={l.read.href} className="font-medium text-brand-strong underline underline-offset-3">{l.read.label}</Link> first.</p>}
              <ol className="border-t border-line">{l.tasks.map((x, j) => { const next = x.id === p.next?.id && !staff; return (
                <li key={x.id} className="border-t border-line first:border-0"><Link href={`/data-lab/${track}/${x.id}`} prefetch={false} className={cx("group flex min-h-13 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-sunken sm:px-6", next && "bg-brand-soft")}>{x.solved ? <Check filled aria-label="Solved" className="size-7 shrink-0 text-brand" /> : <span className={cx("num grid size-7 shrink-0 place-items-center rounded-full border text-sm", x.tried ? "border-gold-mark bg-gold-soft text-gold" : "border-line-strong text-muted")}>{j + 1}</span>}<span className={cx("min-w-0 flex-1 leading-snug", !x.solved && "font-medium")}>{x.title}</span>{x.tried && !x.solved ? <Badge tone="gold">{x.best ? `Best ${x.best}` : "Tried"}</Badge> : next ? <span className="text-sm font-medium text-brand-strong">Next</span> : null}<ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>); })}</ol>
            </details></Panel>}
          </li>);
      })}</ol>
      {!staff && <div className="mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-8 text-center"><Buddy mood={p.next ? "good" : "great"} className="size-24" /><h2 className="mt-3 text-xl!">{p.next ? "The end of the road" : "You solved all of them"}</h2><p className="mt-1 max-w-[44ch] text-muted">{p.next ? "Small steps. One question today is better than ten on Sunday." : "Try the other path, or come back and solve one from memory."}</p></div>}
    </>
  );
}
