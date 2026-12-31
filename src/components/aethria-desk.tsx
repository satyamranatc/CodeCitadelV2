"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { BACK, careFor, CHEER, FUNNY, GONE, toYou, WELCOME } from "@/lib/aethria-says";
import { isOutfit, lasts } from "@/lib/aethria-moods";
import { hourInIndia } from "@/lib/format";
import { creditOf, nextQuote, QUOTES, spoken } from "@/lib/quotes";
import { quoted } from "@/lib/roam";
import { recall, remember } from "./aethria-home";
import { AethriaMascot, type Cue, type Mood } from "./aethria-mascot";
import { callHome, onWalk, talkedTo } from "./aethria-walk";
import { aboutYou, NOBODY, type You } from "./aethria-you";
import { CallChoice } from "./call-choice";
import { Button, cx, Panel } from "./ui";

const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]!;
type Act = [mood: Mood, line: string];
type Make = (you: You, isNew: (line: string) => boolean, /** How wide her words may be, in pixels. */ room: number) => Act;
/** Something she hasn't said lately, while there is any. */
const fresh = <T,>(list: readonly T[], isNew: (x: T) => boolean) => { const left = list.filter(isNew); return pick(left.length ? left : list); };
const joke: Make = (you, isNew) => [pick(["hop", "juggle", "twin", "spin", "read"] as const), fresh([...you.jokes, ...FUNNY], isNew)], kind: Make = (_, isNew) => [pick(["cheer", "dance", "love", "star"] as const), fresh(CHEER, isNew)], rest: Make = (_, isNew) => fresh(careFor(hourInIndia()), ([, l]) => isNew(l));
/** Only one that fits beside her without making the box taller. She shares what she has said with the walks, so it doesn't come twice. */
const quote: Make = (_, __, room) => { const i = nextQuote(recall().quotes, Math.random(), Math.min(90, Math.max(36, room / 4.2))); remember(quoted(recall(), i, QUOTES.length)); return [pick(["read", "think"] as const), spoken(QUOTES[i]!)]; };
/** The credit belongs to the words, so it comes and goes with them. */
const creditFor = (line: string) => { const q = QUOTES.find((x) => spoken(x) === line); return q && creditOf(q); };

/**
 * Aethria at her desk on a home page of the staff: she greets them by name, says something kind or funny or a quote now and then, and does it on request.
 * Now and then she jumps off her seat for a walk over the page (aethria-roams.tsx). It is the same Aethria, so the seat is empty until she is back, and
 * whoever asks her for something calls her home. For people who asked for less motion she says one thing and waits to be asked.
 */
export function AethriaDesk({ name, tall, className }: { name: string; /** Beside something taller she is drawn larger, so the box doesn't look empty. */ tall?: boolean; className?: string }) {
  const [you, setYou] = useState<You>(NOBODY), [line, setLine] = useState(""), [asked, setAsked] = useState(false), [cue, setCue] = useState<Cue | null>(null), desk = useRef<HTMLElement>(null), used = useRef(0), said = useRef<string[]>([]), who = useRef(NOBODY), [away, setAway] = useState(false), gone = useRef(false);
  const words = useRef<HTMLParagraphElement>(null);
  const make = useCallback((what: Make): Act => { const a = what(who.current, (l) => !said.current.includes(l), words.current?.clientWidth ?? 0); said.current = [...said.current, a[1]].slice(-9); return a; }, []);
  const act = useCallback(([mood, words]: Act, name: string) => setCue((c) => ({ n: (c?.n ?? 0) + 1, mood, ms: isOutfit(mood) ? lasts(mood) : 2600, line: toYou(words, name) })), []);
  useEffect(() => {
    let on = true, timer = 0, turn = Math.floor(Math.random() * 4); const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    void aboutYou(true).then((me) => {
      if (!on) return;
      who.current = me; setYou(me);
      // Not over an answer somebody has already asked for.
      if (!used.current || me.ask) act([me.ask ? "shy" : "namaste", me.ask ? "Hello! What should I call you?" : pick(WELCOME)], me.you);
      if (still) return;
      // Something new now and then, but only while somebody can see it and isn't talking to her already.
      timer = window.setInterval(() => {
        const r = desk.current?.getBoundingClientRect(); if (document.hidden || !r || r.bottom < 60 || r.top > innerHeight - 60 || Date.now() - used.current < 14_000 || who.current.ask || gone.current) return;
        used.current = Date.now(); setAsked(false); act(make([joke, quote, kind, rest][turn++ % 4]!), who.current.you);
      }, 5000);
      used.current = Date.now() + 4000;
    });
    return () => { on = false; clearInterval(timer); };
  }, [act, make]);
  useEffect(() => onWalk((on) => {
    setAway(on);
    if (on) { gone.current = true; setAsked(false); if (!who.current.ask) setLine(toYou(pick(GONE), who.current.you)); return; }
    // Called home by a question: then she answers that instead.
    if (!gone.current) return;
    gone.current = false; used.current = Date.now(); act(who.current.ask ? ["shy", "Hello! What should I call you?"] : ["hop", pick(BACK)], who.current.you);
  }), [act]);
  const here = () => { used.current = Date.now(); talkedTo(); if (gone.current) { gone.current = false; callHome(); } };
  const ask = (what: Make) => { here(); setAsked(true); act(make(what), you.you); };
  const met = (name: string) => { who.current = { ...who.current, you: name, ask: false }; setYou(who.current); here(); act(["namaste", "Lovely to meet you, {you}!"], name); };
  const credit = creditFor(line);
  return (
    <Panel ref={desk} data-desk aria-label="Aethria" className={cx("flex items-center gap-3 p-4 sm:gap-6 sm:px-7 sm:py-5", className)}>
      <span data-seat className="inline-flex shrink-0"><span inert={away} className={cx("inline-flex origin-bottom transition-[scale,opacity] duration-300 motion-reduce:transition-none", away ? "scale-0 opacity-0" : "ease-[cubic-bezier(0.3,1.5,0.5,1)]")}><AethriaMascot quiet cue={cue} onSay={(l) => { if (!gone.current) setLine(l); }} className={cx("size-22 sm:size-28", tall && "xl:size-40")} /></span></span>
      <div className="min-w-0 flex-1">
        {/* Two lines are always kept free, so the page never jumps when she says more. Read aloud only when somebody asked for it. */}
        <p ref={words} aria-live={asked ? "polite" : "off"} className="flex min-h-[3.5rem] items-center text-lg leading-snug font-medium text-balance sm:min-h-[2.75rem] sm:text-xl">{line ? <span key={line} className={cx("animate-[fade_250ms_ease-out]", credit && "text-base leading-tight sm:text-lg sm:leading-tight")}>{line}{credit && <span className="block text-xs font-normal text-muted sm:mt-0.5">{credit.before}{credit.who}<span className="max-sm:hidden">{credit.after}</span></span>}</span> : <span aria-hidden className="text-muted">…</span>}</p>
        {you.ask
          ? <div className="mt-2"><CallChoice name={name} call={null} onChosen={met} /></div>
          : <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" variant="secondary" className="max-sm:min-h-11" onClick={() => ask(joke)}>Tell me a joke</Button><Button size="sm" variant="secondary" className="max-sm:min-h-11" onClick={() => ask(kind)}>Cheer me up</Button><Button size="sm" variant="secondary" className="max-sm:min-h-11" onClick={() => ask(rest)}>Take a break</Button></div>}
      </div>
    </Panel>
  );
}
