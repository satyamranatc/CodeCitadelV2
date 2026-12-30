"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import type { Feedback, FeedbackView } from "@/lib/app-api";
import { plural } from "@/lib/format";
import { startFeedback } from "@/server/actions/exams";
import { Check } from "./icons";
import { Button, Meter, Panel } from "./ui";

const WAIT: Partial<Record<FeedbackView["state"], string>> = {
  marking: "Your answers are being marked. The marks and your feedback appear here by themselves, usually within a minute.",
  later: "Your feedback comes here when the results open.",
};

/** Looks again now and then, for a page that is waiting on other people. */
export function KeepFresh() {
  const router = useRouter();
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) router.refresh(); }, 20_000 + Math.random() * 10_000); return () => clearInterval(t); }, [router]);
  return null;
}
/** Feedback starts being written when the result is first opened, then stays saved with the exam. */
export function ExamFeedback({ attemptId, view, staff }: { attemptId: string; view: FeedbackView; staff: boolean }) {
  const router = useRouter(), [problem, setProblem] = useState("");
  const { state, content } = view, writing = state === "todo" || state === "working" || state === "busy";
  const start = useCallback(async () => {
    setProblem("");
    const r = await startFeedback({ attemptId }).catch(() => ({ ok: false as const, message: "We couldn't reach the server. Check your internet and try again." }));
    if (r.ok) router.refresh(); else setProblem(r.message);
  }, [attemptId, router]);
  useEffect(() => { if (state === "todo") queueMicrotask(() => void start()); }, [state, start]);
  useEffect(() => {
    if (state !== "working" && state !== "busy") return;
    // Waiting students check at slightly different times, so a class doesn't come back all at once.
    const timer = setInterval(() => { if (!document.hidden) router.refresh(); }, state === "working" ? 3000 : 12_000 + Math.random() * 8000);
    return () => clearInterval(timer);
  }, [state, router]);

  // Marking code takes a few seconds. If the AI is busy or a teacher marks by hand it takes longer, so it asks less often after a while.
  useEffect(() => {
    if (state !== "marking") return;
    let n = 0, timer: ReturnType<typeof setTimeout>;
    const next = () => { timer = setTimeout(() => { if (!document.hidden) router.refresh(); next(); }, (n++ < 12 ? 4000 : 20_000) + Math.random() * 2000); };
    next();
    return () => clearTimeout(timer);
  }, [state, router]);

  if (state === "none" && !content) return null;
  const again = <Button variant="secondary" className="mt-4" onClick={() => void start()}>Try again</Button>;
  return (
    <Panel className="mb-8 p-5 sm:p-7" aria-label="Feedback" aria-busy={writing}>
      <h2>{staff ? "Feedback the student sees" : "What your answers say"}</h2>
      <div aria-live="polite">
        {WAIT[state] && <p className="mt-1.5 text-muted">{WAIT[state]}</p>}
        {problem && <div><p className="mt-1.5">{problem}</p>{again}</div>}
        {!problem && state === "failed" && <div><p className="mt-1.5 max-w-[60ch]">We couldn&apos;t write your feedback this time. Your marks are safe, and they are all below.</p>{again}</div>}
        {!problem && writing && <p className="mt-1.5 text-muted">{state === "busy" ? "Many students are getting feedback right now. Yours will appear here by itself. You can also leave and come back later." : content ? "Your marks changed, so this is being written again." : "Reading your answers and writing your feedback. This takes about 10 seconds."}</p>}
        {!problem && writing && !content && <div aria-hidden className="mt-5 animate-pulse space-y-3">{["w-11/12", "w-4/5", "w-2/3"].map((w) => <div key={w} className={`h-4 rounded-md bg-sunken ${w}`} />)}</div>}
        {content && <Body f={content} teacher={view.teacher} />}
      </div>
    </Panel>
  );
}

function Body({ f, teacher }: { f: Feedback; teacher?: string }) {
  return (
    <>
      <p className="mt-3 max-w-[68ch] text-lg">{f.summary}</p>
      <div className="mt-7 grid grid-cols-1 gap-4 md:grid-cols-2">
        {f.topics.length > 0 && <section className="rounded-2xl border border-line p-5"><h3 className="mb-4">Topic by topic</h3><ul className="space-y-4">{[...f.topics].sort((a, b) => b.right / b.total - a.right / a.total).map((t) => { const part = t.right / t.total; return <li key={t.name}><p className="mb-1.5 flex justify-between gap-4"><span className="font-medium">{t.name}</span><span className="num shrink-0 text-muted">{t.right} of {t.total}</span></p><Meter value={part * 100} tone={part >= 0.7 ? "brand" : part >= 0.4 ? "gold" : "danger"} label={`${t.right} of ${t.total} right`} /></li>; })}</ul></section>}
        {f.goodAt.length > 0 && <section className="rounded-2xl bg-brand-soft p-5"><h3 className="mb-4">What you did well</h3><ul className="space-y-3">{f.goodAt.map((g) => <li key={g} className="flex gap-3"><span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand text-on-brand"><Check className="size-4" /></span><span>{g}</span></li>)}</ul></section>}
      </div>
      {f.mistakes.length > 0 && <section className="mt-9"><h3 className="mb-4">Look at these again</h3><ul className="grid grid-cols-1 gap-4 md:grid-cols-2">{f.mistakes.map((m) => <li key={m.question} className="flex flex-col rounded-2xl border border-line p-5"><a href={`#q${m.question}`} className="inline-flex min-h-8 items-center self-start font-semibold text-brand-strong underline underline-offset-4">Question {m.question}</a><p className="mt-1.5 mb-4">{m.whatHappened}</p>{m.remember && <p className="mt-auto rounded-xl bg-gold-soft px-4 py-3"><span className="font-semibold">Remember: </span>{m.remember}</p>}</li>)}</ul></section>}
      <section className="mt-9"><h3 className="mb-4">Your plan</h3>
        <ol>{f.roadmap.map((s, i) => <li key={i} className="relative grid grid-cols-[2.25rem_minmax(0,1fr)] gap-4 pb-7 last:pb-0">
          {i < f.roadmap.length - 1 && <span aria-hidden className="absolute top-9 bottom-0 left-[1.0625rem] w-0.5 bg-line" />}
          <span className="num grid size-9 place-items-center rounded-full bg-brand font-semibold text-on-brand">{i + 1}</span>
          <div className="max-w-[68ch] pt-1"><p className="flex flex-wrap items-baseline gap-x-3"><span className="text-lg font-semibold">{s.title}</span><span className="text-sm text-muted">{plural(s.days, "day")}</span></p>{s.what && <p className="mt-1">{s.what}</p>}<p className="mt-2.5 rounded-xl bg-sunken px-4 py-3"><span className="font-semibold">Try this: </span>{s.practice}</p></div>
        </li>)}</ol>
      </section>
      {f.nextGoal && <p className="mt-7 rounded-2xl bg-brand-soft px-5 py-4 text-lg"><span className="font-semibold">Your next goal: </span>{f.nextGoal}</p>}
      <p className="mt-4 text-sm text-muted">Written by AI from your answers, so it can be wrong. Ask {teacher || "your teacher"} if something doesn&apos;t look right.</p>
    </>
  );
}
