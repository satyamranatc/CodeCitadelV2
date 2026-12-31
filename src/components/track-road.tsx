import type { ReactNode } from "react";
import { HOSTS, playHref, trackHref, TRACKS, type TrackId } from "@/lib/data-lab";
import { plural } from "@/lib/format";
import { isStaffRole } from "@/lib/rbac";
import type { ReadyUser } from "@/lib/session";
import { dataLabRows, goalOf, pathOf, type Path } from "@/server/data-lab";
import { Buddy } from "./buddy";
import { ArrowRight, Check, Lock, Play } from "./icons";
import Link from "./link";
import { GoalThumb } from "./react-goal";
import { RoadArt } from "./roadmap-art";
import { Road, Trail } from "./roadmap-view";
import { Badge, cx, LinkButton, Panel } from "./ui";

type Stop = Path["levels"][number]["tasks"][number];
/** Questions with a finished app: the picture says more than the title. */
const Shelf = ({ tasks, home, next }: { tasks: Stop[]; home: string; next?: string }) => (
  <ol className="grid grid-cols-2 gap-x-3 gap-y-5 border-t border-line p-4 sm:grid-cols-3 sm:gap-x-5 sm:gap-y-7 sm:p-6 xl:grid-cols-4">{tasks.map((x, j) => { const goal = goalOf(x.id), here = x.id === next; return (
    <li key={x.id}><Link href={`${home}/${x.id}`} prefetch={false} className="group block">
      <span className={cx("relative block overflow-hidden rounded-2xl border transition-[border-color,box-shadow,translate] duration-200 group-hover:-translate-y-1 group-hover:border-brand group-hover:shadow-[0_14px_32px_-18px_var(--brand)]", here ? "border-brand ring-4 ring-brand-soft" : "border-line")}>{goal && <GoalThumb {...goal} />}
        {x.solved ? <Check filled aria-label="Solved" className="absolute right-2.5 bottom-2.5 size-8 rounded-full bg-surface text-brand" /> : here ? <span className="absolute right-2.5 bottom-2.5 rounded-full bg-brand px-3 py-1 text-sm font-medium text-on-brand">Next</span> : x.tried ? <span className="absolute right-2.5 bottom-2.5"><Badge tone="gold">{x.best ? `Best ${x.best}` : "Tried"}</Badge></span> : null}</span>
      <span className="mt-2.5 flex gap-2 leading-snug"><span className="num text-muted">{j + 1}</span><span className="min-w-0 font-medium group-hover:text-brand-strong">{x.title}</span></span>
    </Link></li>); })}</ol>
);

/** All levels of SQL, Python, JavaScript or React as one road. Staff see every level open, and no progress of their own. */
export async function TrackRoad({ track, user, choices, children }: { track: TrackId; user: ReadyUser; /** The switch to the paths beside this one. */ choices: ReactNode; /** Stands between the top and the levels. */ children?: ReactNode }) {
  const t = TRACKS[track], home = trackHref(track), staff = isStaffRole(user.role), p = pathOf(track, await dataLabRows(user.id), staff), current = p.next?.level ?? 1;
  return (
    <>
      <header className="mb-8 overflow-hidden rounded-3xl bg-brand-soft p-5 sm:p-8">
        <div className="flex items-center gap-6"><div className="min-w-0 flex-1">
          <div className="flex">{choices}</div>
          <h1 className="mt-5 text-3xl sm:text-5xl">{t.name}</h1><p className="mt-2 text-lg font-medium text-brand-strong">{HOSTS[track].hello}</p><p className="mt-2 max-w-[60ch] text-muted">{t.about}</p>
          <div className="mt-5 flex flex-wrap items-center gap-2">{!staff && p.next && <LinkButton href={`${home}/${p.next.id}`} className="max-sm:w-full">{p.next.tried || p.solved ? `Go on: ${p.next.title}` : "Start with the first one"}<ArrowRight aria-hidden /></LinkButton>}<LinkButton href={playHref(track)} variant="secondary" className="max-sm:w-full"><Play aria-hidden />Playground</LinkButton></div>
        </div><RoadArt name={HOSTS[track].art} className="size-44 shrink-0 max-md:hidden lg:size-56" /></div>
        {!staff && <><Trail ids={p.levels.map((l) => String(l.level))} done={Object.fromEntries(p.levels.map((l) => [l.level, l.done === l.tasks.length]))} here={p.levels.findIndex((l) => l.done < l.tasks.length)} />
          <dl className="mt-5 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4">{([["Solved", `${p.solved} of ${p.total}`], ["Points", `${p.points} of ${p.most}`], ["Right the first time", p.first], ["Levels finished", `${p.levels.filter((l) => l.done === l.tasks.length).length} of ${p.levels.length}`]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse justify-end"><dt className="text-sm text-muted">{k}</dt><dd className="num text-xl font-semibold sm:text-2xl">{v}</dd></div>)}</dl></>}
      </header>
      {children}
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
              {track === "react" ? <Shelf tasks={l.tasks} home={home} next={staff ? undefined : p.next?.id} /> : <ol className="border-t border-line">{l.tasks.map((x, j) => { const next = x.id === p.next?.id && !staff; return (
                <li key={x.id} className="border-t border-line first:border-0"><Link href={`${home}/${x.id}`} prefetch={false} className={cx("group flex min-h-13 items-center gap-3.5 px-4 py-2.5 transition-colors hover:bg-sunken sm:px-6", next && "bg-brand-soft")}>{x.solved ? <Check filled aria-label="Solved" className="size-7 shrink-0 text-brand" /> : <span className={cx("num grid size-7 shrink-0 place-items-center rounded-full border text-sm", x.tried ? "border-gold-mark bg-gold-soft text-gold" : "border-line-strong text-muted")}>{j + 1}</span>}<span className={cx("min-w-0 flex-1 leading-snug", !x.solved && "font-medium")}>{x.title}</span>{x.tried && !x.solved ? <Badge tone="gold">{x.best ? `Best ${x.best}` : "Tried"}</Badge> : next ? <span className="text-sm font-medium text-brand-strong">Next</span> : null}<ArrowRight aria-hidden className="size-4 shrink-0 text-line-strong transition-transform group-hover:translate-x-1 group-hover:text-brand" /></Link></li>); })}</ol>}
            </details></Panel>}
          </li>);
      })}</ol>
      {!staff && <div className="mt-6 flex flex-col items-center rounded-3xl border-2 border-dashed border-line px-6 py-8 text-center"><Buddy mood={p.next ? "good" : "great"} className="size-24" /><h2 className="mt-3 text-xl!">{p.next ? "The end of the road" : "You solved all of them"}</h2><p className="mt-1 max-w-[44ch] text-muted">{p.next ? "Small steps. One question today is better than ten on Sunday." : track === "javascript" ? "Now build something of your own, or go on with React." : track === "react" ? "You can build a real app now. Start one that you would use yourself." : "Try the other path, or come back and solve one from memory."}</p></div>}
    </>
  );
}
