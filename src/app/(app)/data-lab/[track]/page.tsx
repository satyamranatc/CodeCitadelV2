import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArrowRight, Check, Lock } from "@/components/icons";
import Link from "@/components/link";
import { Badge, Choices, cx, Empty, LinkButton, Meter, PageHeader, Panel, Ring } from "@/components/ui";
import { UnlockCard } from "@/components/unlock";
import { plural } from "@/lib/format";
import { isTrack, TRACKS } from "@/lib/data-lab";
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
  if (!user) return <><PageHeader title={t.name} /><Empty title="Practice is closed during your exam">It opens again as soon as you submit.</Empty></>;
  const unlock = await unlockOf(user);
  if (unlock && !unlock.open) return <><PageHeader title={t.name} /><Panel className="p-6 sm:p-10"><UnlockCard unlock={unlock} tool="Data labs" /></Panel></>;
  const staff = user.role !== "student", p = pathOf(track, await dataLabRows(user.id), staff), current = p.next?.level ?? 1;
  return (
    <>
      <PageHeader title={t.name} lead={t.about}><Choices label="Path" items={[{ href: "/data-lab/sql", on: track === "sql", label: "SQL" }, { href: "/data-lab/python", on: track === "python", label: "Python Libraries" }]} /></PageHeader>
      {!staff && <Panel className="mb-8 overflow-hidden">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-5 p-5 sm:p-7">
          <div className="min-w-0 flex-1 basis-60">{p.next ? <><p className="text-muted">{p.solved ? "Next for you" : "Start here"}</p><h2 className="mt-0.5 text-2xl">{p.next.title}</h2><p className="text-muted">Level {p.next.level}, {p.levels[p.next.level - 1]!.points} points</p></> : <><h2 className="text-2xl">You solved all of them</h2><p className="text-muted">Try the other path, or come back and solve one from memory.</p></>}</div>
          {p.next && <LinkButton href={`/data-lab/${track}/${p.next.id}`} className="shrink-0 max-sm:w-full">{p.next.tried ? "Continue" : "Solve it"}<ArrowRight aria-hidden /></LinkButton>}
        </div>
        <dl className="grid grid-cols-3 border-t border-line">{([["Solved", `${p.solved} of ${p.total}`], ["Points", `${p.points} of ${p.most}`], ["First try", p.first]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end border-l border-line px-4 py-3 first:border-0 sm:px-7 sm:py-4"><dt className="text-sm text-muted">{k}</dt><dd className="num text-lg font-semibold sm:text-xl">{v}</dd></div>)}</dl>
        <Meter value={(p.solved / p.total) * 100} label={`${p.solved} of ${p.total} solved`} />
      </Panel>}
      <div className="space-y-3">{p.levels.map((l, i) => !l.open ? (
        <div key={l.level} className="flex items-center gap-4 rounded-2xl border border-dashed border-line-strong/50 px-4 py-4 sm:px-5"><span className="grid size-10 shrink-0 place-items-center rounded-full bg-sunken text-muted"><Lock className="size-5" aria-hidden /></span><div className="min-w-0"><h3>{l.level}. {l.name}</h3><p className="text-sm text-muted">{p.levels[i - 1]!.open ? `Solve ${p.levels[i - 1]!.left} more in level ${l.level - 1} to open this.` : `Opens after level ${l.level - 1}.`}</p></div></div>
      ) : (
        <Panel key={l.level} className="overflow-hidden"><details open={l.level === current}>
          <summary className="flex min-h-18 items-center gap-4 px-4 py-3 sm:px-5"><Ring value={(l.done / l.tasks.length) * 100} className="size-11">{l.done === l.tasks.length ? <Check className="size-5 text-brand" aria-hidden /> : <span className="text-sm font-semibold">{l.done}</span>}</Ring><span className="min-w-0 flex-1"><span role="heading" aria-level={3} className="block text-lg leading-tight font-semibold [font-stretch:112%]">{l.level}. {l.name}</span><span className="num block text-sm text-muted">{staff ? plural(l.tasks.length, "question") : l.done === l.tasks.length ? `All ${l.tasks.length} solved` : `${l.done} of ${l.tasks.length} solved`}, {l.points} points each</span></span></summary>
          <p className="max-w-[65ch] px-4 pb-4 text-muted sm:px-5">{l.goal}{l.read && <> Read <Link href={l.read.href} className="font-medium text-brand-strong underline underline-offset-3">{l.read.label}</Link> first if it is new to you.</>}</p>
          <ol className="border-t border-line">{l.tasks.map((x, j) => { const next = x.id === p.next?.id && !staff; return (
            <li key={x.id} className="border-t border-line first:border-0"><Link href={`/data-lab/${track}/${x.id}`} prefetch={false} className={cx("group flex min-h-13 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-sunken sm:px-5", next && "bg-brand-soft")}>{x.solved ? <Check filled aria-label="Solved" className="size-7 shrink-0 text-brand" /> : <span className={cx("num grid size-7 shrink-0 place-items-center rounded-full border text-sm", x.tried ? "border-gold-mark bg-gold-soft text-gold" : "border-line-strong text-muted")}>{j + 1}</span>}<span className={cx("min-w-0 flex-1 leading-snug", !x.solved && "font-medium")}>{x.title}</span>{x.tried && !x.solved ? <Badge tone="gold">{x.best ? `Best ${x.best}` : "Tried"}</Badge> : next ? <span className="text-sm font-medium text-brand-strong">Next</span> : null}<ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>); })}</ol>
        </details></Panel>
      ))}</div>
    </>
  );
}
