"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { Lang } from "@/lib/career";
import { notesOf, type TalkNotes } from "@/lib/communication";
import { NEED, percentOf, placeOf, type Chapter, type Course, type Place } from "@/lib/speaking/rules";
import { SUBJECTS } from "@/lib/speaking/subjects";
import { Notes } from "./communication-studio";
import { Buddy } from "./buddy";
import { ArrowRight, Check, ChevronLeft, Mic, X } from "./icons";
import { RoadArt } from "./roadmap-art";
import { TalkRoom, type TalkPlan } from "./talk-room";
import { Button, cx, LinkButton, Panel, Ring } from "./ui";
import { SILENCE, useVoice, VoicePick } from "./voice-pick";

export interface ChapterView { course: Course; courseTitle: string; level: number; chapter: Chapter; place: Place | null; passed: boolean; next: { id: string; title: string } | null }

/** One chapter: read for a minute, then speak until the coach is satisfied with every goal. */
export function ChapterRoom({ view: v }: { view: ChapterView }) {
  const router = useRouter(), { course, chapter: c } = v, [voice, setVoice] = useVoice(), [subject, setSubject] = useState(v.place?.subject || "python"), [lang, setLang] = useState<Lang>("english");
  const [plan, setPlan] = useState<TalkPlan | null>(null), [result, setResult] = useState<{ notes: TalkNotes; passed: boolean } | null>(null), explain = course === "explain", hits = v.place?.hits ?? c.goals.map(() => 0), percent = v.passed && !v.place ? 100 : percentOf(hits), begun = Boolean(v.place);

  const start = () => {
    const p = placeOf(c, v.place, explain ? subject : ""), player = new Audio(SILENCE); void player.play().catch(() => {});
    const first = p.again && !explain ? `Welcome back. Say this once more: ${p.again}` : `${begun ? "Let’s carry on." : explain ? "Good, let’s begin." : "Hi! Let’s begin."} ${p.ask}`;
    setResult(null); setPlan({ began: Date.now(), mode: course, topic: c.title, subject: explain ? SUBJECTS[subject]!.name : "", lang: explain ? lang : "english", voice, player, first, lesson: { course, chapter: c, subject: explain ? subject : "", hits: p.hits, again: p.again } });
  };
  if (plan) return <TalkRoom key={plan.began} plan={plan} onEnd={(turns, passed) => { const notes = notesOf(turns); setPlan(null); window.scrollTo({ top: 0 }); if (notes.answers || passed) setResult({ notes, passed }); router.refresh(); }} />;
  if (result) return (
    <div className="mx-auto max-w-2xl"><Panel className="p-5 sm:p-8">
      {result.passed ? <div className="mb-8 flex items-center gap-5 rounded-2xl bg-brand-soft p-5"><Buddy mood="great" className="size-20 shrink-0" /><div><h1 className="text-2xl!">Chapter done</h1><p className="mt-1">The coach is satisfied with everything in “{c.title}”.</p></div></div>
        : <div className="mb-8 flex items-center gap-5"><Ring value={percent} className="size-20"><strong className="text-lg">{percent}%</strong></Ring><div><h1 className="text-2xl!">Good practice</h1><p className="mt-1 text-muted">{hits.every((h) => h >= NEED) ? "One answer without a mistake finishes it." : `Still to show: ${c.goals.filter((_, i) => (hits[i] ?? 0) < NEED).map((g) => g.short.toLowerCase()).join(", ")}.`}</p></div></div>}
      {result.notes.answers > 0 && <Notes notes={result.notes} topic={c.title} />}
      <div className="mt-8 flex flex-wrap gap-2">{result.passed && v.next ? <LinkButton href={`/communication/${course}/${v.next.id}`}>Next: {v.next.title}<ArrowRight aria-hidden /></LinkButton> : <Button onClick={start}><Mic aria-hidden />{result.passed ? "Practise once more" : "Carry on"}</Button>}<LinkButton variant="secondary" href={`/communication/${course}`}>All chapters</LinkButton></div>
    </Panel></div>
  );
  return (
    <article className="mx-auto max-w-4xl">
      <Link href={`/communication/${course}`} className="inline-flex min-h-11 items-center gap-1.5 text-muted hover:text-ink"><ChevronLeft aria-hidden className="size-4" />{v.courseTitle}</Link>
      <header className="mt-2 flex items-start gap-5"><div className="min-w-0 flex-1"><p className="text-muted">Level {v.level + 1}{c.final ? ", last talk" : ""}</p><h1 className="mt-1">{c.title}</h1><p className="mt-3 max-w-[58ch] text-lg leading-relaxed text-pretty">{c.why}</p>{c.hi && <p className="mt-3 max-w-[58ch] rounded-2xl bg-gold-soft px-4 py-3">{c.hi}</p>}</div>{percent > 0 && <Ring value={percent} className="size-20 shrink-0"><strong>{percent}%</strong></Ring>}</header>
      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1.25fr_1fr]">
        <div className="space-y-5">
          <Panel className="p-5 sm:p-7"><h2 className="text-xl!">{explain ? "Build it like this" : "Say it like this"}</h2><ol className="mt-4">{c.how.map(([part, say], i) => <li key={part} className="relative flex gap-4 pb-5 last:pb-0">{i < c.how.length - 1 && <span aria-hidden className="absolute top-8 bottom-0 left-[0.94rem] w-px bg-brand-pale" />}<span aria-hidden className="num relative grid size-8 shrink-0 place-items-center rounded-full bg-brand text-sm font-semibold text-on-brand">{i + 1}</span><div className="pt-0.5"><p className="text-sm text-muted">{part}</p><p className="text-lg leading-snug font-medium">{say}</p></div></li>)}</ol></Panel>
          {c.slips.length > 0 && <Panel className="p-5 sm:p-7"><h2 className="text-xl!">{explain ? "Weak and strong" : "Easy to get wrong"}</h2><ul className="mt-4 space-y-5">{c.slips.map(([bad, good, reason]) => <li key={bad}><p className="flex gap-2.5 text-muted"><X aria-label="Not" className="mt-1 size-4 shrink-0 text-danger" />{bad}</p><p className="mt-1 flex gap-2.5 font-medium"><Check aria-label="But" className="mt-1 size-4 shrink-0 text-brand" />{good}</p><p className="mt-1 pl-6.5 text-sm text-muted">{reason}</p></li>)}</ul></Panel>}
        </div>
        <div className="space-y-5 lg:sticky lg:top-6 lg:self-start">
          <Panel className="p-5 sm:p-7"><h2 className="text-xl!">The coach listens for</h2><ul className="mt-4 space-y-3">{c.goals.map((g, i) => { const got = v.passed && !v.place ? NEED : Math.min(NEED, hits[i] ?? 0); return <li key={g.can} className="flex items-center gap-3"><span className="flex-1">{g.short}</span><span className="flex gap-1.5" role="img" aria-label={`${got} of ${NEED}`}>{Array.from({ length: NEED }, (_, k) => <span key={k} className={cx("size-3 rounded-full", k < got ? "bg-brand" : "bg-brand-pale")} />)}</span></li>; })}</ul><p className="mt-4 text-sm text-muted">Show each one in two different answers and the next chapter opens. Take as many tries as you like.</p>
            <div className="mt-5 space-y-3 border-t border-line pt-5">
              {explain && <div className="grid grid-cols-2 gap-3"><label className="min-w-0"><span className="mb-1 block text-sm text-muted">Questions from</span><select className="field" value={subject} onChange={(e) => setSubject(e.target.value)}>{Object.entries(SUBJECTS).map(([k, s]) => <option key={k} value={k}>{s.name}</option>)}</select></label><label className="min-w-0"><span className="mb-1 block text-sm text-muted">Speak in</span><select className="field" value={lang} onChange={(e) => setLang(e.target.value as Lang)}><option value="english">English</option><option value="hinglish">Hinglish</option></select></label></div>}
              <VoicePick value={voice} onChange={setVoice} />
              <Button onClick={start} className="w-full"><Mic aria-hidden />{begun ? "Carry on" : v.passed ? "Practise again" : "Start speaking"}</Button>
            </div></Panel>
          <div className="px-1"><h2 className="text-base!">Words to borrow</h2><p className="mt-3 flex flex-wrap gap-2">{c.borrow.map((b) => <span key={b} className="rounded-full border border-line bg-surface px-3.5 py-1.5">{b}</span>)}</p></div>
        </div>
      </div>
    </article>
  );
}
export function CourseCard({ course, title, about, art, done, total, next }: { course: Course; title: string; about: string; art: Parameters<typeof RoadArt>[0]["name"]; done: number; total: number; next: { id: string; title: string; level: number } | null }) {
  return (
    <section aria-label={title} className="flex flex-col overflow-hidden rounded-3xl border border-line bg-surface">
      <div className="flex items-end justify-between gap-4 bg-brand-soft px-6 pt-6 sm:px-8"><div className="self-center pb-6"><h2 className="text-2xl!"><Link href={`/communication/${course}`}>{title}</Link></h2><p className="mt-1.5 max-w-[32ch] text-pretty">{about}</p></div><RoadArt name={art} className="size-28 shrink-0 sm:size-36" /></div>
      <div className="flex flex-1 flex-col gap-5 p-6 sm:p-8"><div><div className="mb-2 flex justify-between text-sm"><span>{done ? `${done} of ${total} chapters` : `${total} chapters`}</span><span className="num font-medium">{Math.round((done / total) * 100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-sunken"><div className="h-full rounded-full bg-brand" style={{ width: `${(done / total) * 100}%` }} /></div></div>
        <p className="flex-1">{next ? <><span className="text-sm text-muted">{done ? `Next, level ${next.level + 1}` : "Begin with"}</span><br /><span className="text-lg font-medium">{next.title}</span></> : "You finished the whole course. Any chapter can be practised again."}</p>
        <div className="flex flex-wrap gap-2">{next && <LinkButton href={`/communication/${course}/${next.id}`}>{done ? "Continue" : "Start"}<ArrowRight aria-hidden /></LinkButton>}<LinkButton variant="secondary" href={`/communication/${course}`}>All chapters</LinkButton></div></div>
    </section>
  );
}
