import type { PathMap } from "@/server/path";
import { ArrowRight, Check, Lock, Trophy } from "../icons";
import Link from "../link";
import { RoadArt } from "../roadmap-art";
import { cx, LinkButton, Ring } from "../ui";
import { WORLD } from "./world";

/** The map of a course: its levels on one winding way. Each row runs the other way round, so the way never breaks. */
export function PathMapView({ p, children, end }: { p: PathMap; /** Something of its own, between the top and the levels. */ children?: React.ReactNode; /** What waits at the end of the way. */ end?: React.ReactNode }) {
  const w = WORLD[p.id];
  return (
    <>
      <section className={cx("overflow-hidden rounded-3xl", w.ground)}><div className="flex items-center gap-8 px-5 py-8 sm:px-10 sm:py-10"><div className="min-w-0 flex-1"><h1 className="text-3xl sm:text-5xl">{p.name}</h1><p className={cx("mt-2 text-xl font-medium sm:text-2xl", w.text)}>{p.line}</p><p className="mt-3 max-w-[56ch] text-lg">{p.about}</p>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4">{p.next ? <LinkButton href={`/course/${p.id}/${p.next.key}`} className="min-h-13! px-6! text-lg!">{p.got ? "Go on" : "Begin"}: {p.next.title}<ArrowRight aria-hidden /></LinkButton> : <p className="flex items-center gap-2 text-lg font-semibold"><Trophy filled aria-hidden className="size-6 text-gold-mark" />You’ve finished this course.</p>}<span className="flex items-center gap-3"><Ring value={p.percent} className="size-14 text-sm" /><span className="num text-base">{p.got} of {p.total} stops</span></span></div></div><RoadArt name={p.art} className="size-56 shrink-0 animate-[drift_7s_ease-in-out_infinite] motion-reduce:animate-none max-md:hidden lg:size-72" /></div></section>
      {children}
      <ol className="mt-8 space-y-10 lg:mt-12 lg:space-y-16">{p.levels.map((l, i) => {
        const back = i % 2 === 1, line = l.passed ? w.way : "border-line-strong border-dashed", stops = [...l.chapters.map((c) => ({ key: c.slug, name: c.title, about: c.hook, open: c.open, done: c.done || l.passed, best: c.best, test: false })), { key: `level-${i + 1}`, name: `Test of level ${i + 1}`, about: l.open ? `${l.questions} mixed questions. Know this level already? Take the test at once.` : `Opens with level ${i + 1}.`, open: l.open, done: l.passed, best: l.best, test: true }];
        return <li key={l.name} className="relative">
          <div className={cx("flex items-center gap-4 lg:h-28", back && "lg:flex-row-reverse lg:text-right")}><RoadArt name={l.art} className={cx("size-20 shrink-0 lg:size-28", !l.open && "opacity-50 grayscale")} /><div className="min-w-0"><h2 className="text-2xl sm:text-3xl"><span className={cx("num", w.text)}>Level {i + 1}</span> {l.name}</h2><p className="mt-1 text-lg text-muted">{l.open ? l.goal : `Pass the test of level ${i} first. ${l.goal}`}</p></div></div>
          <div className="relative mt-6"><span aria-hidden className={cx("absolute border-t-4 max-lg:hidden lg:inset-x-[12.5%] lg:top-10", line)} /><span aria-hidden className={cx("absolute top-4 bottom-16 left-[2.375rem] border-l-4 lg:hidden", line)} />
            {i < p.levels.length - 1 && <span aria-hidden className={cx("pointer-events-none absolute top-10 h-[calc(100%+4rem+7rem+1.5rem+0.25rem)] w-[12.5%] border-4 max-lg:hidden", back ? "left-0 rounded-l-[4rem] border-r-0!" : "right-0 rounded-r-[4rem] border-l-0!", line)} />}
            <ol className="grid grid-cols-1 gap-6 lg:grid-cols-4 lg:gap-4">{stops.map((s, k) => { const now = p.next?.key === s.key, body = <>
              <span className={cx("relative grid size-20 shrink-0 place-items-center text-2xl font-semibold transition-transform duration-300 ease-out", s.test ? "rotate-45 rounded-3xl scale-85" : "rounded-full", s.done ? "bg-brand text-on-brand" : now ? "bg-gold-mark text-[#2b1a00]" : s.open ? "border-4 border-brand bg-surface text-brand-strong" : "border-4 border-line bg-sunken text-muted", s.open && (s.test ? "group-hover:scale-95" : "group-hover:scale-110"))}>{now && <span aria-hidden className={cx("absolute inset-0 animate-[halo_1.8s_ease-out_infinite] border-4 border-gold-mark motion-reduce:hidden", s.test ? "rounded-3xl" : "rounded-full")} />}<span className={cx("num", s.test && "-rotate-45")}>{s.done ? <Check className="size-9" aria-label="Done" /> : !s.open ? <Lock className="size-7" aria-label="Not open yet" /> : s.test ? <Trophy className="size-8" aria-hidden /> : k + 1}</span></span>
              <span className="min-w-0 pt-1 lg:pt-3"><span className={cx("block text-lg leading-snug font-semibold", s.open ? "group-hover:text-brand-strong" : "text-muted")}>{s.name}</span><span className="mt-1 block text-base text-muted">{s.about}</span>{now && <span className="mt-2 inline-block rounded-full bg-gold-soft px-3 py-0.5 text-sm font-semibold text-gold">You are here</span>}{s.best !== null && <span className="num mt-1 block text-sm font-medium">Best: {Math.round(s.best * 100)}%</span>}</span></>, cl = "flex gap-5 lg:flex-col lg:items-center lg:px-2 lg:text-center";
              return <li key={s.key} className={cx("relative", back && ["lg:order-4", "lg:order-3", "lg:order-2", "lg:order-1"][k])}>{s.open ? <Link href={`/course/${p.id}/${s.key}`} className={cx("group rounded-2xl", cl)}>{body}</Link> : <div className={cl}>{body}</div>}</li>; })}</ol></div>
        </li>; })}</ol>
      {end}
    </>
  );
}
