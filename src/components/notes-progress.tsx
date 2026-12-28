"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import * as m from "motion/react-m";
import { plural } from "@/lib/format";
import { doneStore } from "./done-store";
import { Buddy } from "./buddy";
import { ArrowRight, BookOpen, Check, Clock, Copied, Copy } from "./icons";
import Link from "./link";
import { Road, Trail } from "./roadmap-view";
import { cx, LinkButton } from "./ui";

/** Chapters someone has finished, as "subject/chapter". */
export const useRead = doneStore("codecitadel:notes:done"), LAST = "codecitadel:notes:last", IN = "cc-in";
const never = () => () => {}, stored = (key: string) => () => { try { return localStorage.getItem(key); } catch { return null; } }, readIn = stored(IN), none = () => null;
export const readLast = stored(LAST);

export interface Stop { slug: string; title: string; about: string; part?: string; minutes: number; topics: number; guides: number }

/** The road through one subject. A written chapter is a stop that can be ticked, and the little citadel stands at the first one left. */
export function NotesRoad({ subject, name, stops }: { subject: string; name: string; stops: Stop[] }) {
  const [done] = useRead(), key = (s: Stop) => `${subject}/${s.slug}`, ready = stops.filter((s) => s.minutes), here = ready.findIndex((s) => !done[key(s)]), next = ready[here], count = ready.filter((s) => done[key(s)]).length, left = ready.filter((s) => !done[key(s)]).reduce((n, s) => n + s.minutes, 0);
  return (
    <>
      {ready.length > 0 && <div className="mt-6"><Trail ids={ready.map(key)} done={done} here={here} />
        <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3"><LinkButton href={`/notes/${subject}/${(next ?? ready[0]!).slug}`}>{count === 0 ? "Start with chapter 1" : next ? `Go on: ${next.title}` : "Read it again"}<ArrowRight aria-hidden /></LinkButton>
          <p className="text-muted">{next ? <><span className="num">{count} of {ready.length}</span> read, about <span className="num">{left < 60 ? plural(left, "minute") : plural(Math.round(left / 60), "hour")}</span> left</> : `You have read all of ${name}. Well done!`}</p></div></div>}
      <ol className="mt-4">{stops.map((s, i) => {
        const read = Boolean(done[key(s)]), now = s === next, open = s.minutes > 0 || s.guides > 0, before = i > 0 && Boolean(done[key(stops[i - 1]!)]), side = i % 2 ? 1 : -1, part = s.part !== stops[i - 1]?.part ? s.part : undefined, partNo = new Set(stops.slice(0, i + 1).map((x) => x.part)).size;
        return (
          <li key={s.slug} className="grid grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3 sm:grid-cols-[5rem_minmax(0,1fr)] sm:gap-x-5">
            <div className="flex flex-col"><span className="relative min-h-5 flex-1">{i > 0 && <Road half="top" side={side} passed={before} />}</span>
              <span aria-hidden className={cx("num relative z-10 mx-auto grid size-11 shrink-0 place-items-center rounded-full border-4 font-semibold transition-colors sm:size-12", read ? "border-brand bg-brand text-on-brand" : now ? "border-brand bg-surface text-brand-strong ring-8 ring-brand-soft" : "border-line bg-surface text-muted")}>{read ? <Check className="size-5.5" /> : i + 1}</span>
              <span className="relative min-h-5 flex-1">{i < stops.length - 1 && <Road half="bottom" side={side === 1 ? -1 : 1} passed={read} />}</span></div>
            <div className="self-center">{part && <p className={cx("flex items-baseline gap-3 pb-1", i > 0 && "pt-8")}><span className="num text-sm font-semibold text-brand-strong">Part {partNo}</span><span className="text-xl font-semibold sm:text-2xl">{part}</span></p>}
            <Link href={`/notes/${subject}/${s.slug}`} className={cx("group my-2 flex items-center gap-4 self-center rounded-2xl border bg-surface p-4 transition-[border-color,box-shadow,transform] duration-200 hover:-translate-y-0.5 hover:border-brand sm:p-5", now ? "border-brand/50 shadow-[0_10px_40px_-18px_var(--brand)]" : "border-line", !open && "border-dashed bg-transparent")}>
              <div className="min-w-0 flex-1">{now && <p className="text-sm font-semibold text-brand-strong">{count ? "You are here" : "Start here"}</p>}<h2 className="text-lg! group-hover:text-brand-strong sm:text-xl!"><span className="sr-only">Chapter {i + 1}: </span>{s.title}</h2>{s.about && <p className="mt-1 max-w-[68ch] text-muted">{s.about}</p>}
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted">{s.minutes > 0 ? <><span className="num flex items-center gap-1.5"><Clock aria-hidden className="size-4" />{s.minutes} min</span><span className="num flex items-center gap-1.5"><BookOpen aria-hidden className="size-4" />{plural(s.topics, "topic")}</span>{read && <span className="font-medium text-brand-strong">Read</span>}</> : s.guides ? `${plural(s.guides, "guide")} to read now` : "Coming soon"}</p></div>
              <ArrowRight aria-hidden className="size-5 shrink-0 text-muted transition-transform group-hover:translate-x-1 group-hover:text-brand-strong max-sm:hidden" />
            </Link></div>
          </li>);
      })}</ol>
    </>
  );
}

/** The foot of a subject's card: how long it is, and once somebody has begun, how much of it is read. */
export function SubjectBar({ keys, minutes }: { keys: string[]; minutes: number }) {
  const [done] = useRead(), n = keys.filter((k) => done[k]).length;
  if (!n) return <p className="num mt-5 flex items-center gap-2 text-sm text-muted"><BookOpen aria-hidden className="size-4.5" />{plural(keys.length, "chapter")}, about {minutes < 60 ? plural(minutes, "minute") : plural(Math.round(minutes / 30) / 2, "hour")}</p>;
  return <div className="mt-5 flex items-center gap-3"><span className="h-2 flex-1 overflow-hidden rounded-full bg-brand-soft"><span className="block h-full rounded-full bg-brand transition-[width] duration-500" style={{ width: `${(n / keys.length) * 100}%` }} /></span><span className="num text-sm text-muted">{n === keys.length ? "All read" : `${n} of ${keys.length} read`}</span></div>;
}

/** Remembers the open chapter, so the front page can offer it again. */
export function RememberChapter({ at }: { at: string }) { useEffect(() => { try { localStorage.setItem(LAST, at); } catch { /* private window */ } }, [at]); return null; }
export function CarryOn({ titles }: { titles: Record<string, string> }) {
  const last = useSyncExternalStore(never, readLast, none), [done] = useRead(), title = last && titles[last];
  return title && !done[last] ? <Link href={`/notes/${last}`} className="group mt-6 inline-flex max-w-full items-center gap-4 rounded-2xl border border-line bg-surface py-3 pr-5 pl-4 transition-colors hover:border-brand"><span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand text-on-brand"><BookOpen aria-hidden className="size-5" /></span><span className="min-w-0"><span className="block text-sm text-muted">Carry on reading</span><span className="block truncate font-semibold group-hover:text-brand-strong">{title}</span></span></Link>
    : <p className="mt-6 text-muted">Free for everyone. Your place is remembered on this device.</p>;
}
/** The number of a chapter in the side list, or a tick once it is read. */
export function ChapterMark({ id, n }: { id: string; n: number }) { const [done] = useRead(); return done[id] ? <span className="grid w-5 shrink-0 place-items-center self-center text-brand"><Check role="img" aria-label="Read" className="size-4.5" /></span> : <span className="num w-5 shrink-0 text-center text-sm">{n}</span>; }

/** The topics of the open chapter, with the one on screen marked. */
export function Topics({ names }: { names: string[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const heads = names.map((_, i) => document.getElementById(`topic-${i + 1}`)); let wait = 0;
    const look = () => { wait = 0; setAt(Math.max(0, heads.findLastIndex((h) => h && h.getBoundingClientRect().top < 160))); }, scroll = () => { wait ||= requestAnimationFrame(look); };
    look(); window.addEventListener("scroll", scroll, { passive: true }); return () => { cancelAnimationFrame(wait); window.removeEventListener("scroll", scroll); };
  }, [names]);
  return <ul className="mt-1 mb-3 ml-[1.35rem] border-l-2 border-line">{names.map((t, i) => <li key={t}><a href={`#topic-${i + 1}`} aria-current={i === at ? "true" : undefined} className={cx("-ml-0.5 block border-l-2 py-1.5 pr-3 pl-5 text-[0.9375rem] leading-snug transition-colors", i === at ? "border-brand font-medium text-brand-strong" : "border-transparent text-muted hover:text-ink")}>{t}</a></li>)}</ul>;
}

/** The end of a chapter: tick it, see how far the subject has come, and go on. */
export function FinishChapter({ subject, name, at, all, next }: { subject: string; name: string; at: string; all: string[]; next?: { slug: string; title: string } }) {
  const [done, toggle] = useRead(), [just, setJust] = useState(false), id = `${subject}/${at}`, read = Boolean(done[id]), n = all.filter((c) => done[`${subject}/${c}`]).length;
  return (
    <section aria-label="Finish this chapter" className={cx("mt-16 flex max-w-[52rem] flex-col items-center rounded-3xl border-2 px-6 py-9 text-center transition-colors sm:px-10", read ? "border-brand bg-brand-soft" : "border-dashed border-line-strong")}>
      <m.span key={String(read)} initial={read ? { scale: 0.8 } : false} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 12 }}><Buddy mood={read ? "great" : "good"} cheer={just && read} className="size-24" /></m.span>
      <p aria-live="polite" className="mt-3 text-2xl font-semibold">{read ? (n === all.length ? `You finished all of ${name}!` : "Chapter finished. Nicely done.") : "You reached the end"}</p>
      <p className="mt-1.5 max-w-[46ch] text-muted">{read ? `That is ${n} of ${all.length} in ${name}.` : "Tick it when it makes sense to you. If it doesn’t yet, reading it once more tomorrow really helps."}</p>
      <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
        <button type="button" aria-pressed={read} onClick={() => { setJust(!read); toggle(id); }} className={cx("inline-flex min-h-11 items-center gap-2.5 rounded-lg px-5 font-medium transition-colors", read ? "text-brand-strong hover:bg-surface" : "bg-brand text-on-brand hover:bg-brand-strong")}><Check aria-hidden className="size-5" />{read ? "Read" : "I finished this chapter"}</button>
        {read && next && <LinkButton href={`/notes/${subject}/${next.slug}`}>Next: {next.title}<ArrowRight aria-hidden /></LinkButton>}
      </div>
    </section>
  );
}
export function CopyCode({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return <button type="button" aria-label={done ? "Copied" : "Copy the code"} title={done ? "Copied" : "Copy the code"} onClick={() => void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1500); }, () => {})} className="grid size-10 place-items-center rounded-lg text-muted transition-colors hover:bg-line hover:text-ink">{done ? <Copied aria-hidden className="size-4.5 text-brand" /> : <Copy aria-hidden className="size-4.5" />}</button>;
}
/** These pages are the same for everyone, so this browser says whether someone is signed in. */
export function WayIn() { return useSyncExternalStore(never, readIn, none) ? <LinkButton href="/dashboard">My home</LinkButton> : <LinkButton href="/login">Sign in</LinkButton>; }
