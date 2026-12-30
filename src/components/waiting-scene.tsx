"use client";
import { useEffect, useState, type ReactNode } from "react";
import useSWR from "swr";
import { fmtTimeShort } from "@/lib/format";
import { domainOf } from "@/lib/news";
import { QUOTES } from "@/lib/quotes";
import { warmFor } from "@/lib/warm-up";
import type { NewsView } from "@/server/news";
import { AethriaMascot } from "./aethria-mascot";
import { Rampart } from "./cover";
import { HeroSakura } from "./hero-sakura";
import { HeroWinter } from "./hero-winter";
import { ChevronLeft, ChevronRight, ExternalLink } from "./icons";
import { RoadArt } from "./roadmap-art";
import { useSeason } from "./season-toggle";
import { cx, LiveDot } from "./ui";
import { QuickQuiz, shuffled } from "./warm-up";
import "./hero-vibe.css";

/** Long enough to read twice. Nothing moves on while somebody points at it, and never again once they turn a page themselves. */
const LINE_MS = 14_000, STORY_MS = 24_000;
function useTurn(count: number, ms: number) {
  const [at, setAt] = useState(0), [held, setHeld] = useState(false), [mine, setMine] = useState(false);
  useEffect(() => {
    if (held || mine || count < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => { if (!document.hidden) setAt((n) => n + 1); }, ms);
    return () => clearInterval(t);
  }, [held, mine, count, ms]);
  const by = (n: number) => { setMine(true); setAt((x) => x + n + count); };
  return { at: count ? at % count : 0, next: () => by(1), back: () => by(-1), hold: { onPointerEnter: () => setHeld(true), onPointerLeave: () => setHeld(false), onFocus: () => setHeld(true), onBlur: () => setHeld(false) } };
}
const Turn = ({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) =>
  <button type="button" title={label} onClick={onClick} className="grid size-11 cursor-pointer place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:border-brand hover:text-brand-strong [&_svg]:size-5">{children}<span className="sr-only">{label}</span></button>;

/** How long until the class, in big numbers. After that it can be any moment, and a clock that counts up would only worry people. */
function Countdown({ begins }: { begins: number }) {
  const [now, setNow] = useState(() => Date.now()), left = Math.max(0, Math.ceil((begins - now) / 1000)), over = left <= 0;
  useEffect(() => { if (over) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, [over]);
  if (over) return <p className="text-lg font-medium text-brand-strong">Any moment now</p>;
  const h = Math.floor(left / 3600), m = Math.floor((left % 3600) / 60), s = left % 60, two = (n: number) => String(n).padStart(2, "0");
  return (
    <p className="flex flex-wrap items-baseline gap-x-3">
      <span role="timer" className="num text-4xl font-semibold tracking-tight @3xl:text-5xl">{h ? `${h}:${two(m)}` : m}:{two(s)}</span>
      <span className="text-muted">until {fmtTimeShort(begins)}</span>
    </p>
  );
}

const fetcher = async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return ((await r.json()) as { news: NewsView[] }).news; };
function Stories({ all }: { all: NewsView[] }) {
  const { at, next, back, hold } = useTurn(all.length, STORY_MS), n = all[at]!, d = domainOf(n.domain);
  return (
    <div {...hold} className="flex h-full flex-col">
      <article key={n.url} className="flex-1 animate-[fade_500ms_ease-out] motion-reduce:animate-none">
        <p className="flex items-center gap-3 text-sm text-muted"><RoadArt name={d.art} className="size-10 shrink-0" />{d.name}</p>
        <h3 className="mt-3 text-xl leading-snug">{n.title}</h3>
        <p className="mt-2">{n.summary}</p>
        {n.why && <p className="mt-2 text-muted"><span className="font-medium text-ink">Why it matters: </span>{n.why}</p>}
      </article>
      <div className="mt-4 flex items-center gap-2">
        <a href={n.url} target="_blank" rel="noopener noreferrer" className="mr-auto inline-flex min-h-11 min-w-0 items-center gap-1.5 font-medium text-brand-strong hover:underline hover:underline-offset-4"><span className="truncate">Read it on {n.from}</span><ExternalLink aria-hidden className="size-4 shrink-0" /><span className="sr-only"> (opens in a new tab)</span></a>
        {all.length > 1 && <><span className="num text-sm text-muted">{at + 1} of {all.length}</span><Turn label="Story before this" onClick={back}><ChevronLeft aria-hidden /></Turn><Turn label="Next story" onClick={next}><ChevronRight aria-hidden /></Turn></>}
      </div>
    </div>
  );
}

/**
 * What a student looks at until the teacher is there: the cherry tree over the citadel, one good line at a time, and Tech news or a
 * quick quiz beside it. It fills whatever it is put in, the whole window or the live class's own screen. The order is different
 * each time, so it is drawn only in the browser.
 */
export default function WaitingScene({ title, text, subject, begins, schedule, bar, foot }: { title: string; text: string; /** The names of the class and what it teaches, for the quizzes. */ subject: string; begins?: number | null; schedule?: string; /** Buttons along the top. */ bar?: ReactNode; /** What can be done now, along the bottom. It stays in sight. */ foot?: ReactNode }) {
  const season = useSeason(), { data: news, error } = useSWR("/api/waiting", fetcher, { revalidateOnFocus: false }), [tab, setTab] = useState<"news" | "quiz" | "">("");
  const [set] = useState(() => { const w = warmFor(subject), facts = shuffled(w.facts); return { quizzes: shuffled(w.quizzes), lines: shuffled(QUOTES).flatMap((q, i) => (i % 2 && facts.length ? [q, { text: facts[((i - 1) / 2) % facts.length]!, who: "" }] : [q])) }; });
  const { at, next, hold } = useTurn(set.lines.length, LINE_MS), line = set.lines[at]!, none = Boolean(error) || news?.length === 0, show = tab || (none ? "quiz" : "news");
  return (
    <div className="relative isolate flex size-full flex-col overflow-hidden bg-linear-to-b from-brand-soft to-bg text-ink">
      <div aria-hidden className={cx("waiting absolute inset-0 -z-10 overflow-hidden", !bar && "low")}>
        {season === "winter" ? <HeroWinter big /> : <HeroSakura big />}
        <Rampart id="waiting" fill="var(--brand)" strong={1.5} className="top-auto! bottom-0 h-[42%]! w-full max-w-none -z-10" />
      </div>
      <div className="@container min-h-0 w-full flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex min-h-full max-w-6xl flex-col px-5 pt-[env(safe-area-inset-top)] pb-[max(1.5rem,env(safe-area-inset-bottom))] @3xl:px-8">
          {bar ? <div className="flex min-h-16 items-center justify-between gap-3">{bar}</div> : <div aria-hidden className="h-12 shrink-0 @4xl:h-6" />}
          <div className="grid flex-1 grid-cols-1 content-center gap-8 py-4 @4xl:grid-cols-[minmax(0,1fr)_minmax(0,27rem)] @4xl:items-center @4xl:gap-14">
            <div className="min-w-0">
              <div className="flex items-center gap-4 @3xl:gap-6">
                <AethriaMascot quiet className="size-20 shrink-0 @3xl:size-32" />
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-2 rounded-full bg-surface px-3 py-1 text-sm font-medium text-brand-strong"><LiveDot />Waiting room</p>
                  <h1 className="mt-2 text-2xl! text-balance @3xl:text-3xl!">{title}</h1>
                </div>
              </div>
              <p className="mt-4 max-w-[52ch] text-pretty">{text}</p>
              {begins ? <div className="mt-4"><Countdown begins={begins} /></div> : schedule && <p className="mt-3 text-sm font-medium">{schedule}</p>}
              <figure {...hold} className="mt-8 flex min-h-44 flex-col @4xl:mt-12">
                <div key={at} aria-live="off" className="animate-[fade_900ms_ease-out] motion-reduce:animate-none">
                  {!line.who && <p className="mb-1 text-sm font-medium text-brand-strong">Did you know?</p>}
                  <blockquote className={cx("max-w-[34ch] leading-snug text-balance", line.who ? "text-2xl font-medium @3xl:text-3xl" : "text-xl @3xl:text-2xl")}>{line.text}</blockquote>
                  {line.who && <figcaption className="mt-3 text-muted">{line.who}</figcaption>}
                </div>
                <button type="button" onClick={next} className="mt-auto inline-flex min-h-11 cursor-pointer items-center gap-1 self-start font-medium text-brand-strong hover:underline hover:underline-offset-4">Another one<ChevronRight className="size-4" aria-hidden /></button>
              </figure>
            </div>
            <section aria-label={show === "news" ? "Tech news" : "Quick quiz"} className="flex flex-col rounded-3xl border border-line bg-surface p-5 @3xl:p-6 @4xl:min-h-120">
              <div role="group" aria-label="While you wait" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-sunken p-1">{([["news", "Tech news"], ["quiz", "Quick quiz"]] as const).map(([k, name]) => <button key={k} type="button" aria-pressed={show === k} onClick={() => setTab(k)} className={cx("min-h-11 cursor-pointer rounded-lg font-medium transition-colors", show === k ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{name}</button>)}</div>
              <div className="min-h-0 flex-1">{show === "quiz" ? <QuickQuiz quizzes={set.quizzes} /> : news?.length ? <Stories all={news} /> : none ? <p className="py-8 text-center text-muted">No news right now. Try the quiz.</p> : <div aria-label="Loading the news" className="space-y-3 pt-2">{["w-1/3", "w-full", "w-4/5", "w-full"].map((w, i) => <span key={i} className={cx("block h-5 animate-pulse rounded-md bg-sunken motion-reduce:animate-none", w)} />)}</div>}</div>
            </section>
          </div>
        </div>
      </div>
      {foot && <div role="status" className="flex shrink-0 animate-[pop_300ms_ease-out] flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-line bg-surface px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:px-6">{foot}</div>}
    </div>
  );
}
