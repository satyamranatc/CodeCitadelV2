"use client";
import { useEffect, useRef, useState } from "react";
import useSWR from "swr";
import { plural } from "@/lib/format";
import type { LiveState } from "@/server/live";
import { MessageCircle, X } from "./icons";
import type { LiveClass } from "./live-dock-store";
import { Avatar, cx } from "./ui";
import { Words } from "./words";

/** A teacher hears of a comment sooner. There is one of them, and a whole class of students. */
const TEACHER_MS = 5000, STUDENT_MS = 10_000;
/** What is new in the class, for somebody who isn't looking at it. Everything on the page that asks for it shares one question. */
export function useLiveNews(at: LiveClass, on: boolean) {
  return useSWR(on ? `/api/live/${at.classId}` : null, async (url: string) => { const r = await fetch(url); if (!r.ok) throw new Error(); return (await r.json()) as LiveState; }, { refreshInterval: at.canTeach ? TEACHER_MS : STUDENT_MS, refreshWhenHidden: at.canTeach });
}
type Said = Extract<LiveState, { live: true }>["messages"][number];

/** What the class said last, the newest at the bottom. */
function Lines({ all, dark }: { all: Said[]; dark?: boolean }) {
  const end = useRef<HTMLOListElement>(null), last = all.at(-1)?.id;
  useEffect(() => { const el = end.current; if (el) el.scrollTop = el.scrollHeight; }, [last]);
  return (
    <ol ref={end} aria-live="polite" className={cx("space-y-2.5 overflow-y-auto overscroll-contain", dark ? "min-h-0 flex-1 p-3" : "max-h-[min(14rem,30dvh)] px-3.5 pb-3")}>{all.map((m) => (
      <li key={m.id} className="flex animate-[pop_260ms_ease-out] items-start gap-2.5 motion-reduce:animate-none">
        <Avatar name={m.name} className="size-7 text-xs" />
        <p className="min-w-0 flex-1 text-sm leading-snug break-words"><span className={cx("font-semibold", dark ? "text-white" : "text-ink")}>{m.mine ? "You" : m.name.split(" ")[0]}</span> <span className={dark ? "on-colour text-white/85" : "text-ink"}><Words text={m.text} /></span></p>
      </li>
    ))}</ol>
  );
}
/** In the window that floats over other apps, where a teacher's own screen would be no use to them. */
export function FloatingTalk({ at }: { at: LiveClass }) {
  const { data } = useLiveNews(at, true), all = data?.live ? data.messages.slice(-12) : [];
  return all.length ? <Lines all={all} dark /> : <div className="grid flex-1 place-items-center px-4 text-center text-sm text-white/70">Comments from your class show up here.</div>;
}

const SHUT = "live-talk-shut";
/**
 * The class's comments, for a teacher who is showing another page. The screen, the voice and the recording go on whatever happens here:
 * the cross only folds it into a button, which counts what came in since.
 */
export function LiveTalk({ at, open }: { at: LiveClass; open: () => void }) {
  const { data } = useLiveNews(at, true), all = data?.live ? data.messages : [], theirs = all.filter((m) => !m.mine), newest = theirs.at(-1)?.at ?? 0;
  const [shut, setShut] = useState(() => { let said: string | null = null; try { said = sessionStorage.getItem(SHUT); } catch { /* Then it starts as it does the first time. */ } /* A phone has no room for both, so there it starts as the button. */ return said === null ? matchMedia("(max-width: 639px)").matches : said === at.sessionId; }), [seen, setSeen] = useState(-1);
  if (data && (seen < 0 || (!shut && seen < newest))) setSeen(newest);
  const fresh = seen < 0 ? 0 : theirs.filter((m) => m.at > seen).length;
  const fold = (on: boolean) => { setShut(on); try { sessionStorage.setItem(SHUT, on ? at.sessionId : ""); } catch { /* It holds until the next reload. */ } };
  if (shut) return (
    <button type="button" onClick={() => fold(false)} className={cx("pointer-events-auto flex min-h-11 animate-[pop_200ms_ease-out] cursor-pointer items-center gap-2 rounded-full bg-surface px-4 text-sm font-medium text-ink shadow-[0_8px_28px_rgb(0_0_0/0.22)] ring-1 ring-line hover:bg-sunken motion-reduce:animate-none", fresh > 0 && "ring-2 ring-brand")}>
      <MessageCircle className="size-4.5 text-brand" aria-hidden />Comments{fresh > 0 && <span className="num grid h-5.5 min-w-5.5 place-items-center rounded-full bg-brand px-1.5 text-xs font-semibold text-on-brand">{fresh > 9 ? "9+" : fresh}<span className="sr-only"> new</span></span>}
    </button>
  );
  return (
    <section aria-label="Comments from your class" className="pointer-events-auto w-80 max-w-[calc(100vw-1.5rem)] animate-[pop_240ms_ease-out] overflow-hidden rounded-2xl bg-surface text-ink shadow-[0_12px_40px_rgb(0_0_0/0.22)] ring-1 ring-line motion-reduce:animate-none">
      <header className="flex items-center gap-2 pr-1 pl-3.5">
        <MessageCircle className="size-4.5 text-brand" aria-hidden /><h2 className="flex-1 text-sm! font-semibold">Comments</h2>
        <button type="button" onClick={open} className="min-h-11 cursor-pointer rounded-lg px-2 text-sm font-medium text-brand-strong hover:underline">Reply</button>
        <button type="button" onClick={() => fold(true)} aria-label="Close the comments. The class goes on." title="Close. The class goes on." className="grid size-11 cursor-pointer place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><X className="size-4.5" aria-hidden /></button>
      </header>
      {all.length ? <Lines all={all.slice(-8)} /> : <p className="px-3.5 pb-3.5 text-sm text-muted">{data && !data.live ? `The ${at.meeting ? "meeting" : "class"} has ended.` : `Nobody has written yet. ${plural(data?.live ? data.presentCount : 0, at.meeting ? "person" : "student", at.meeting ? "people" : undefined)} joined.`}</p>}
    </section>
  );
}
