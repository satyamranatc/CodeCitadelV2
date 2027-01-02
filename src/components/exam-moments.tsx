"use client";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { FULL, progressOf } from "@/lib/citadel";
import { plural } from "@/lib/format";
import { Cover } from "./cover";
import { Check } from "./icons";
import { MyCitadel } from "./my-citadel";
import { buttonClass, cx } from "./ui";
import "./exam-moments.css";

/** What a student has built so far, and how much of it their Home has shown them. */
export interface Built { blocks: number; seen: number | null; me: string }
const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
const wait = (ms: number) => new Promise<void>((done) => setTimeout(done, ms));
/** Going in or out of full screen moves everything on the page, so nothing is measured before that is over. A browser that never says so isn't waited for. */
export const settled = (change: Promise<unknown> | undefined) => Promise.race([Promise.resolve(change).catch(() => {}), wait(900)]);

/* ---- The start ---- */
/** The same gold block that is built into the citadel at the end. */
const Seal = () => <svg viewBox="-14 -16 28 32" className="seal" aria-hidden><path d="M0-14 12-7 0 0-12-7Z" fill="#fde68a" /><path d="M-12-7 0 0V14L-12 7Z" fill="#fbbf24" /><path d="M0 0 12-7V7L0 14Z" fill="#d99a0b" /></svg>;
const Bar = ({ w, strong }: { w: string; strong?: boolean }) => <span className={cx("block h-2 rounded-full", strong ? "bg-line-strong/60" : "bg-line")} style={{ width: w }} />;
const Option = ({ w }: { w: string }) => <span className="flex items-center gap-2"><span className="size-3 shrink-0 rounded-full border border-line-strong" /><Bar w={w} /></span>;

/** A question paper folded in three, held shut by a gold block. */
function Paper() {
  return (
    <div className="exam-paper" aria-hidden>
      <div className="lower"><div className="side"><div className="printed space-y-3 px-6 pt-4"><Option w="58%" /><Option w="44%" /><Option w="52%" /></div></div><div className="side back" /></div>
      <div className="middle"><div className="side"><div className="printed space-y-3 px-6 pt-5"><Bar w="88%" strong /><Bar w="62%" strong /><div className="pt-1"><Option w="48%" /></div></div></div></div>
      <div className="upper"><div className="side"><div className="printed flex flex-col items-center gap-3 pt-7"><Bar w="52%" strong /><Bar w="34%" /><span className="mt-2 h-px w-[calc(100%-3rem)] bg-line" /></div></div><div className="side back"><Seal /></div></div>
    </div>
  );
}
/** How it lies on the page before the exam is started. It doesn't move. */
export const Folded = ({ ref }: { ref: React.Ref<HTMLDivElement> }) => <div ref={ref} className="folded mb-7 h-[5.2rem] w-48"><div className="origin-top-left scale-80"><Paper /></div></div>;

/** From the press on Start until the paper lies open. The questions are asked for only then, so none of it is taken from the student's time. */
export const UNFOLDS_MS = 720;
/** The paper comes to the middle and opens. `away` is for when the questions have arrived, `back` for when they couldn't be had. */
export function Unfold({ from, turn }: { from: DOMRect; turn: "open" | "away" | "back" }) {
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const to = box.current!.getBoundingClientRect();
    box.current!.animate?.([{ translate: `${from.left + from.width / 2 - to.left - to.width / 2}px ${from.top + from.height / 2 - to.top - to.height / 2}px`, scale: from.width / to.width }, { translate: "0 0", scale: 1 }], { duration: 420, easing: "cubic-bezier(0.3, 0, 0.2, 1)", fill: "backwards" });
  }, [from]);
  return <div aria-hidden className="unfold" data-turn={turn}><div ref={box} className="closer" style={{ "--fill": turn === "away" ? Math.max(innerWidth / 240, innerHeight / 312) * 1.15 : 1 } as CSSProperties}><Paper /></div></div>;
}

/* ---- While the clock runs ---- */
/** The tick on an answer. It is drawn on when the answer is chosen, and simply there when the student comes back to it. */
export const Tick = ({ fresh }: { fresh: boolean }) => <svg viewBox="0 0 24 24" className={cx("size-7 shrink-0", fresh && "tick-drawn")} aria-hidden><circle cx="12" cy="12" r="10" className="fill-brand" /><path d="m7.800 12.300 2.900 2.900 5.700-6" pathLength={1} fill="none" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" className="stroke-on-brand" /></svg>;

/* ---- Handing in ---- */
/** When the gathered answers start to come down as a block. `MyCitadel` waits 450 ms by itself. */
const FALLS_AT = 830;
/** Long enough to see the block land and read how many there are. */
const STAYS_MS = 2500;
const size = (n: number) => (n <= 12 ? "size-9 text-base" : n <= 30 ? "size-7 text-sm" : n <= 60 ? "size-5 rounded-md! text-[0px]" : "size-3.5 rounded-sm! text-[0px]");

/**
 * The exam is in. The answers gather, turn to gold and come down as one more block of this student's own citadel, which is what a finished exam
 * really adds on Home. Meanwhile the result is fetched, and it opens by itself. The button goes there at once.
 */
export function HandedIn({ answers, built, href, late }: { /** One for each question: was it answered? */ answers: boolean[]; built: Built; href: string; /** The clock ran out. */ late: boolean }) {
  const router = useRouter(), stage = useRef<HTMLDivElement>(null), [on, setOn] = useState(false), left = useRef(false);
  const total = built.blocks + 1, c = progressOf(total);
  const open = useRef(() => { if (left.current) return false; left.current = true; router.replace(href); return true; });
  useEffect(() => {
    let off = false;
    router.prefetch(href, { kind: "full" });
    void (async () => {
      if (document.fullscreenElement) await settled(new Promise((done) => document.addEventListener("fullscreenchange", done, { once: true })));
      await wait(120); // the browser lays the page out again
      if (off) return;
      setOn(true);
      const box = stage.current!, top = box.querySelector(".block-glow")?.getBoundingClientRect(), calm = still();
      if (top && !calm) {
        const room = box.getBoundingClientRect(), drop = (52 * box.querySelector("svg.citadel")!.getBoundingClientRect().width) / 138, x = top.left + top.width / 2, y = Math.max(room.top + 34, top.top + top.height / 2 - drop);
        const glow = box.querySelector<HTMLElement>(".gather")!; glow.style.left = `${x - room.left}px`; glow.style.top = `${y - room.top}px`;
        const all = [...box.querySelectorAll<HTMLElement>("[data-answer]")], gap = Math.min(32, 380 / Math.max(1, all.length));
        all.forEach((el, i) => {
          if (el.dataset.answer === "no") { el.animate({ opacity: 0 }, { duration: 420, fill: "forwards", easing: "ease-out" }); return; }
          const r = el.getBoundingClientRect(), dx = x - r.left - r.width / 2, dy = y - r.top - r.height / 2;
          el.animate([
            { transform: "none", opacity: 1, easing: "cubic-bezier(0.3, 0, 0.3, 1)" },
            { transform: "translateY(-7px) scale(1.06)", opacity: 1, offset: 0.28, easing: "cubic-bezier(0.5, 0, 0.8, 0.5)" },
            { transform: `translate(${dx * 0.9}px, ${dy * 0.9}px) scale(0.45) rotate(${dx < 0 ? 50 : -50}deg)`, backgroundColor: "#fbbf24", color: "#fbbf24", opacity: 1, offset: 0.9 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.2) rotate(${dx < 0 ? 70 : -70}deg)`, backgroundColor: "#fde68a", color: "#fde68a", opacity: 0 },
          ], { duration: 620, delay: i * gap, fill: "both" });
        });
      } else box.querySelectorAll<HTMLElement>("[data-answer]").forEach((el) => { el.style.opacity = "0"; });
      await wait(calm ? 1200 : STAYS_MS);
      if (!off) open.current();
    })();
    return () => { off = true; };
  }, [href, router]);
  return (
    <main className="grid min-h-dvh place-items-center px-4 py-8 text-center"><div role="status" className="w-full max-w-sm animate-[pop_260ms_ease-out]">
      <Cover id="brand" className="rounded-3xl px-6 pt-6 pb-7"><div ref={stage} className="handed relative" data-on={on ? "" : undefined}>
        <span aria-hidden className="gather" />
        <div aria-hidden className="relative z-2 flex min-h-20 flex-wrap content-center justify-center gap-1.5">{answers.map((done, i) => <span key={i} data-answer={done ? "yes" : "no"} className={cx("num grid place-items-center rounded-lg font-medium", size(answers.length), done ? "bg-white text-[#1e1b4b]" : "border border-white/45 text-white/75")}>{i + 1}</span>)}</div>
        <MyCitadel blocks={total} seen={built.blocks} me={built.me} late={FALLS_AT - 450} remember={built.seen === built.blocks} className="citadel mx-auto w-60" />
      </div></Cover>
      <h1 className="mt-6 flex items-center justify-center gap-2 text-2xl"><Check filled className="size-7 text-brand" aria-hidden />{late ? "Time is up, and it’s handed in" : "Submitted"}</h1>
      <p className="handed mt-1.5 text-muted" data-on={on ? "" : undefined}><span className="landed inline-block">{c.number > 1 ? `Citadel ${c.number}` : "Your citadel"} {c.built === FULL ? "is complete." : `has ${plural(c.built, "block")} now.`}</span></p>
      <a href={href} onClick={(e) => { if (open.current()) e.preventDefault(); }} className={cx(buttonClass("secondary"), "mt-5")}>See your result</a>
    </div></main>
  );
}

/* ---- The result ---- */
/** Left behind when an exam is handed in on this device and taken away by the blossom, so it falls once and never when a result is opened again. */
const MARK = "handed-in";
export const markHandedIn = (attemptId: string) => { try { sessionStorage.setItem(MARK, attemptId); } catch {} };
const some = (i: number, by: number, of: number) => ((i * by + 7) % of) / of;

/** Cherry blossom over a result that is a pass. The page sends it only for a pass whose marks are final. */
export function Blossom({ attemptId }: { attemptId: string }) {
  const [on, setOn] = useState(false);
  useEffect(() => {
    try { if (sessionStorage.getItem(MARK) !== attemptId) return; } catch { return; }
    const begin = setTimeout(() => { sessionStorage.removeItem(MARK); setOn(!still()); }, 250), end = setTimeout(() => setOn(false), 9800);
    return () => { clearTimeout(begin); clearTimeout(end); };
  }, [attemptId]);
  if (!on) return null;
  return (
    <div aria-hidden className="blossom">{Array.from({ length: innerWidth < 640 ? 18 : 32 }, (_, i) => (
      <span key={i} style={{ "--x": `${some(i, 37, 101) * 104 - 4}%`, "--size": `${0.75 + some(i, 53, 97) * 0.75}rem`, "--time": `${4.6 + some(i, 29, 89) * 2.6}s`, "--late": `${0.35 + some(i, 61, 83) * 1.9}s`, "--turn": `${1.3 + some(i, 43, 79) * 1.1}s`, "--drift": `${some(i, 71, 103) * 22 - 6}vw` } as CSSProperties}>
        <svg viewBox="-10 -11 20 22"><path d="M0 10.500C-8 6.500-9-3-3.500-9.800L0-6.800 3.500-9.800C9-3 8 6.500 0 10.500Z" fill={["#f9c9d6", "#fcdfe7", "#f4afc2"][i % 3]} /><path d="M0 9C-.6 3-.4-2 0-6" fill="none" stroke="#e58aa4" strokeOpacity="0.45" strokeWidth="0.800" strokeLinecap="round" /></svg>
      </span>))}</div>
  );
}
