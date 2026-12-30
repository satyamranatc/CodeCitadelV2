"use client";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { after, boxOf, NEXT_AT, pictureOf, POINT_AT, PRESS_AT, REST, TOUR, type Frame, type Who } from "@/lib/tour";
import { ArrowLeft, ArrowRight, Play } from "./icons";
import { cx } from "./ui";
import { readMe } from "./reading";
import "./tour.css";

type Beat = "enter" | "point" | "press" | "rest";
const never = () => () => {}, no = () => false, nobody = () => null;
const onStill = (f: () => void) => { const m = matchMedia("(prefers-reduced-motion: reduce)"); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
const stillNow = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Where to point on both pictures: the button, its middle, and the side the arrow comes from. */
function spots({ id, below }: Frame) {
  const out: Record<string, string | number> = {};
  for (const [k, b] of Object.entries(boxOf(id))) {
    if (!b) continue;
    const [l, t, w, h] = b as [number, number, number, number], p = k === "wide" ? "lap-" : "tel-", x = l + w * 0.62, y = t + h * 0.6;
    Object.assign(out, { [`--${p}l`]: `${l}%`, [`--${p}t`]: `${t}%`, [`--${p}w`]: `${w}%`, [`--${p}h`]: `${h}%`, [`--${p}x`]: `${x}%`, [`--${p}y`]: `${y}%`, [`--${p}ax`]: x > 35 ? 1 : -1, [`--${p}ay`]: t > 24 && !below ? 1 : -1 });
  }
  return out as CSSProperties;
}
/** The picture on top. The one before stays under it and the one after waits unseen, so a change never flashes white. */
const Shot = ({ frame, is }: { frame: Frame; is: "before" | "now" | "next" }) => (
  <picture>
    <source media="(max-width: 639px)" srcSet={pictureOf(frame.id, "phone")} />
    <img src={pictureOf(frame.id, "wide")} alt={is === "now" ? frame.alt : ""} loading="lazy" decoding="sync" data-is={is} className="tour-shot" />
  </picture>
);

/**
 * How CodeCitadel works, shown on its own screens: an arrow points, the cursor goes there and presses, and the next screen opens.
 * It plays only while it can be seen, and people who prefer less motion turn the pages themselves.
 * Students and visitors get the student's tour. Someone who signed in here as staff can switch to the teacher's.
 */
export function Tour() {
  const me = useSyncExternalStore(never, readMe, nobody), staff = me === "staff", still = useSyncExternalStore(onStill, stillNow, no);
  const [chosen, setWho] = useState<Who | null>(null), who: Who = staff ? chosen ?? "teacher" : "student", steps = TOUR[who];
  const [[step, frame], setAt] = useState<[number, number]>([0, 0]), [last, setLast] = useState<Frame | null>(null), [moved, setMoved] = useState<Beat>("enter"), [paused, setPaused] = useState(false), [seen, setSeen] = useState(false);
  const box = useRef<HTMLDivElement>(null), at = steps[step]!, now = at.frames[frame]!, spot = boxOf(now.id), aim = Boolean(spot.wide ?? spot.phone), playing = seen && !paused && !still;
  const beat: Beat = !aim ? "rest" : still ? "point" : moved, [nextStep, nextFrame] = after(steps, step, frame), soon = steps[nextStep]!.frames[nextFrame]!;
  const shots: ["before" | "now" | "next", Frame][] = [["now", now]];
  if (last && last.id !== now.id) shots.unshift(["before", last]);
  if (seen && !shots.some(([, f]) => f.id === soon.id)) shots.push(["next", soon]);

  useEffect(() => {
    const watch = new IntersectionObserver(([e]) => setSeen(Boolean(e?.isIntersecting)), { threshold: 0.35 });
    watch.observe(box.current!); return () => watch.disconnect();
  }, []);
  useEffect(() => {
    if (!playing) return;
    const go = () => { setMoved("enter"); setLast(now); setAt(after(steps, step, frame)); };
    const waits = aim ? [setTimeout(() => setMoved("point"), POINT_AT), setTimeout(() => setMoved("press"), PRESS_AT), setTimeout(go, NEXT_AT)] : [setTimeout(go, REST)];
    return () => waits.forEach(clearTimeout);
  }, [playing, aim, steps, step, frame, now]);

  const show = (n: number) => { setMoved("enter"); setLast(now); setAt([(n + steps.length) % steps.length, 0]); };
  const pick = (w: Who) => { setWho(w); setMoved("enter"); setLast(now); setAt([0, 0]); };
  const length = at.frames.reduce((n, f) => { const b = boxOf(f.id); return n + (b.wide ?? b.phone ? NEXT_AT : REST); }, 0);

  return (
    <div className="mt-10">
      {staff && <div role="group" aria-label="Whose tour" className="mb-8 flex w-fit gap-1 rounded-xl bg-sunken p-1">{([["student", "As a student"], ["teacher", "As a teacher"]] as const).map(([w, name]) => (
        <button key={w} type="button" aria-pressed={who === w} onClick={() => pick(w)} className={cx("min-h-11 rounded-lg px-4 font-medium transition-colors", who === w ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>{name}</button>
      ))}</div>}
      <div ref={box} data-beat={beat} data-still={playing ? undefined : ""} style={spots(now)} className="tour grid grid-cols-1 items-start gap-x-12 gap-y-7 lg:grid-cols-[19rem_minmax(0,1fr)]">
        <div className="max-sm:mx-auto max-sm:w-full max-sm:max-w-72 lg:order-2">
          <div className="overflow-hidden rounded-2xl border border-line bg-surface max-sm:rounded-[2rem] max-sm:border-[6px] max-sm:border-line">
            <div aria-hidden className="flex h-9 items-center gap-1.5 border-b border-line bg-sunken px-4 max-sm:hidden">{[0, 1, 2].map((n) => <span key={n} className="size-2.5 rounded-full bg-line" />)}</div>
            <div className="relative aspect-[390/720] overflow-hidden sm:aspect-[1240/775]">
              <div className="tour-camera">
                {shots.map(([is, f]) => <Shot key={f.id} frame={f} is={is} />)}
                {aim && <span aria-hidden><span className="tour-ring" /><span className="tour-ripple" />
                  <svg className="tour-arrow" viewBox="0 0 92 76">{(["#ffffff", "var(--gold-mark)"] as const).map((c, n) => <g key={c} stroke={c} strokeWidth={n ? 6 : 12}><path pathLength={1} d="M6 12 C 38 4, 74 16, 76 66" /><path className="tour-tip" pathLength={1} d="M60 52 L 76 69 L 89 50" /></g>)}</svg></span>}
                {!still && <span aria-hidden className="tour-cursor"><svg viewBox="0 0 24 28"><path d="M3 2 L3 21.5 L8.2 16.9 L11.6 24.8 L15.3 23.2 L11.9 15.5 L18.8 15 Z" fill="#0f172a" stroke="#ffffff" strokeWidth="1.8" strokeLinejoin="round" /></svg></span>}
              </div>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between gap-3">
            <p className="num text-muted">Step {step + 1} of {steps.length}</p>
            <div className="flex gap-1">
              <button type="button" onClick={() => show(step - 1)} className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink"><ArrowLeft aria-hidden className="size-5" /><span className="sr-only">Step before</span></button>
              {!still && <button type="button" onClick={() => setPaused(!paused)} className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink">{paused ? <Play aria-hidden className="size-5" /> : <span aria-hidden className="flex gap-1">{[0, 1].map((n) => <span key={n} className="h-4 w-1.5 rounded-sm bg-current" />)}</span>}<span className="sr-only">{paused ? "Play" : "Pause"}</span></button>}
              <button type="button" onClick={() => show(step + 1)} className="grid size-11 place-items-center rounded-lg text-muted transition-colors hover:bg-sunken hover:text-ink"><ArrowRight aria-hidden className="size-5" /><span className="sr-only">Next step</span></button>
            </div>
          </div>
        </div>
        <div className="lg:hidden"><h3 className="text-xl">{at.title}</h3><p className="mt-1.5 min-h-[4.7em] max-w-[52ch] text-lg text-muted">{at.body}</p></div>
        <ol className="max-lg:hidden">{steps.map((s, n) => { const on = n === step; return (
          <li key={s.title}><button type="button" aria-current={on ? "step" : undefined} onClick={() => show(n)} className={cx("flex w-full gap-3.5 rounded-xl px-3 py-2.5 text-left transition-colors", on ? "bg-sunken" : "text-muted hover:text-ink")}>
            <span className={cx("num grid size-7 shrink-0 place-items-center rounded-lg text-sm font-semibold transition-colors", on ? "bg-brand text-on-brand" : "bg-brand-soft text-brand-strong")}>{n + 1}</span>
            <span className="min-w-0 flex-1"><span className="block font-semibold">{s.title}</span>{on && <><span className="mt-1 block text-muted">{s.body}</span>{!still && <span aria-hidden className="mt-3 block h-1 overflow-hidden rounded-full bg-line"><span key={`${who}${step}`} className="tour-time block h-full bg-brand" style={{ animationDuration: `${length}ms` }} /></span>}</>}</span>
          </button></li>); })}</ol>
      </div>
      {!me && <p className="mt-8 text-muted">Teaching here? Sign in, then come back to this page for the teacher&rsquo;s tour.</p>}
    </div>
  );
}
