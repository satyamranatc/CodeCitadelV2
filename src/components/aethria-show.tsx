"use client";
import { useRef, useState } from "react";
import { AethriaMascot, type Cue, type Mood } from "./aethria-mascot";
import { cx } from "./ui";

/** What it really does in the app, and the act that goes with each. */
const DOES: { name: string; what: string; mood: Mood; ms: number; line: string }[] = [
  { name: "Explains the scene", what: "In every course: simpler, with an example, or as a question.", mood: "matrix", ms: 4800, line: "I can see the code now. Want it simpler?" },
  { name: "Talks a doubt through", what: "Write at any hour. It’s an AI, so it doesn’t sleep.", mood: "thor", ms: 4600, line: "Bring me the doubt. I’ll bring the thunder." },
  { name: "Looks in on live classes", what: "A small check that you’re doing fine. What you say stays with you.", mood: "peek", ms: 2600, line: "Psst. Still with us?" },
  { name: "Writes after your exam", what: "How it went, and what to practise next.", mood: "iron", ms: 4600, line: "Report ready. Suit on. Let’s fix chapter three." },
  { name: "Finds the good reads", what: "Tech news in simple words, and one idea from scratch.", mood: "inter", ms: 5400, line: "I went far for this one. Good read." },
  { name: "Gets up to mischief", what: "Runs about the pages and sits on the buttons.", mood: "hulk", ms: 4000, line: "AETHRIA SMASH BUG!" },
];

/** Aethria on a stage of its own. Each thing it can do has an act; between them it does what it likes. */
export function AethriaShow() {
  const [cue, setCue] = useState<(Cue & { of: number }) | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const pick = (of: number) => {
    const { mood, ms, line } = DOES[of]!, r = stage.current!.getBoundingClientRect();
    setCue((c) => ({ of, n: (c?.n ?? 0) + 1, mood, ms, line }));
    // On a phone the list is below the stage, so the act may have started out of sight.
    if (r.top < 0) stage.current!.scrollIntoView({ block: "center", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };
  const side = (from: number) => (
    <ul className={cx("grid gap-1", from ? "lg:order-3" : "lg:order-1")}>{DOES.slice(from, from + 3).map((d, i) => { const n = from + i, on = cue?.of === n; return (
      <li key={d.name}><button type="button" onClick={() => pick(n)} className={cx("w-full rounded-2xl px-5 py-4 text-left transition-colors duration-300", on ? "bg-brand-soft" : "hover:bg-sunken")}>
        <span className="block text-lg font-semibold">{d.name}</span><span className="mt-1 block text-muted">{d.what}</span>
      </button></li>); })}</ul>
  );
  return (
    <div className="mt-10 grid grid-cols-1 items-center gap-x-8 gap-y-6 lg:mt-14 lg:grid-cols-[1fr_minmax(22rem,1.2fr)_1fr]">
      <div ref={stage} data-resident className="show-stage order-first lg:order-2"><span aria-hidden className="show-light" />{cue && <span key={cue.n} aria-hidden className="show-ring" />}
        <AethriaMascot stage cue={cue} className="w-52 sm:w-64" /></div>
      {side(0)}{side(3)}
    </div>
  );
}
