"use client";
import { useEffect, useMemo, useRef } from "react";
import type { Call } from "./aethria-call";
import { AethriaMascot, type Cue } from "./aethria-mascot";
import Link from "./link";

const ACT: Record<Call["step"], [mood: Cue["mood"], ms: number, lines: string[]]> = {
  heard: ["hop", 1100, ["You called?", "Yes? I’m listening.", "Did somebody say my name?"]],
  thinking: ["think", 60_000, ["Let me read that.", "Hmm. Give me a second."]],
  answered: ["star", 1400, ["Answered. Have a look.", "There you go."]],
  late: ["dizzy", 2600, ["I couldn’t get to this one. Ask me again in a while?"]],
};

/** Aethria, come out because somebody wrote her name. She stands in the corner, never in the way: a tap goes through her to what is below. */
export default function AethriaCalled({ call }: { call: Call }) {
  const box = useRef<HTMLDivElement>(null);
  const cue = useMemo((): Cue => { const [mood, ms, lines] = ACT[call.step]; return { n: call.n, mood, ms, line: lines[call.n % lines.length]! }; }, [call]);
  // She stands on the edge of a box somebody writes in, never on the words, and above a phone's keyboard.
  useEffect(() => {
    const seen = window.visualViewport;
    const stand = () => {
      const b = box.current; if (!b) return;
      const keys = seen ? Math.max(0, window.innerHeight - seen.height - seen.offsetTop) : 0, feet = window.innerHeight - parseFloat(getComputedStyle(b).bottom) - keys, top = feet - b.offsetHeight, left = window.innerWidth - b.offsetWidth - 24;
      const under = [...document.querySelectorAll("textarea[data-writes]")].map((t) => (t.closest("form") ?? t).getBoundingClientRect()).filter((r) => r.right > left && r.top < feet && r.bottom > top && r.top > b.offsetHeight + 60).map((r) => r.top);
      b.style.translate = `0 ${-Math.round(keys + (under.length ? feet - Math.min(...under) : 0))}px`;
    };
    stand();
    const quiet = { passive: true, capture: true } as const;
    addEventListener("scroll", stand, quiet); addEventListener("resize", stand); addEventListener("input", stand, quiet); seen?.addEventListener("resize", stand); seen?.addEventListener("scroll", stand);
    return () => { removeEventListener("scroll", stand, quiet); removeEventListener("resize", stand); removeEventListener("input", stand, quiet); seen?.removeEventListener("resize", stand); seen?.removeEventListener("scroll", stand); };
  }, [call]);
  return (
    <div ref={box} className="pointer-events-none fixed right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[55] flex items-end gap-1 lg:right-6 lg:bottom-6 print:hidden transition-[translate] duration-200">
      <p role="status" key={cue.n} className="mb-9 max-w-52 animate-[pop_220ms_ease-out] rounded-2xl rounded-br-sm border border-line bg-surface px-3.5 py-2 text-sm text-ink shadow-[0_12px_32px_-12px_rgb(15_23_42/0.35)]">
        {cue.line}{call.href && <> <Link href={call.href} className="pointer-events-auto font-medium text-brand-strong hover:underline">Read it</Link></>}
      </p>
      <div aria-hidden inert className="animate-[pop_260ms_ease-out]"><AethriaMascot quiet cue={cue} className="size-20" /></div>
    </div>
  );
}
