"use client";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { CORE_TOPICS, DEFAULT_LANG, DEFAULT_VOICE, ENGLISH_TOPICS, notesOf, standing, type CommMode, type PastTalk, type TalkNotes } from "@/lib/communication";
import { fmtAgo, plural } from "@/lib/format";
import { Modal } from "./client";
import { Buddy } from "./exam-report";
import { ArrowRight, BookOpen, Check, MessageCircle, Mic, RefreshCw, type Icon } from "./icons";
import { TalkRoom, type TalkPlan } from "./talk-room";
import { Button, cx, PageHeader, Panel, Ring, Section } from "./ui";

const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const pick = (list: string[], not: string) => { const rest = list.filter((x) => x !== not); return rest[Math.floor(Math.random() * rest.length)] ?? list[0]!; };
const KINDS: Record<CommMode, { icon: Icon; title: string; about: string; tips: string[] }> = {
  english: { icon: MessageCircle, title: "Talk in English", about: "A friendly chat about everyday things, to get your English flowing.", tips: ["Answer in full sentences, two or three at a time.", "Don’t stop to fix a mistake. The coach will help you with it.", "Say why. “Because” makes every answer longer and better."] },
  explain: { icon: BookOpen, title: "Explain a topic", about: "Teach the coach something from your course, the way you would in an interview.", tips: ["Begin with what it is, in one simple sentence.", "Give one example from daily life or from your own project.", "End with when you would use it, and when you wouldn’t."] },
};

/** The start page has the two kinds of talk side by side. A talk takes the whole window, and ends on its score. */
export function CommunicationStudio({ firstName, firstTopic, talks }: { firstName: string; firstTopic: string; talks: PastTalk[] }) {
  const router = useRouter(), [english, setEnglish] = useState(firstTopic), [subjectId, setSubjectId] = useState(CORE_TOPICS[0]!.id), [explain, setExplain] = useState(CORE_TOPICS[0]!.topics[0]!), [lang, setLang] = useState<Lang>(DEFAULT_LANG), [voice, setVoice] = useState<Voice>(DEFAULT_VOICE);
  const [plan, setPlan] = useState<TalkPlan | null>(null), [result, setResult] = useState<{ mode: CommMode; topic: string; notes: TalkNotes } | null>(null);
  const subject = CORE_TOPICS.find((s) => s.id === subjectId)!;

  const start = (mode: CommMode) => {
    const topic = mode === "english" ? english : explain, player = new Audio(SILENCE); void player.play().catch(() => {});
    setResult(null);
    setPlan({ began: Date.now(), mode, topic, voice, player, subject: mode === "english" ? "" : subject.name, lang: mode === "english" ? "english" : lang, first: mode === "english" ? `Hi ${firstName}! Let’s talk in English for a few minutes. ${topic}` : `Explain this in your own words, as if I were a classmate who missed the lecture: ${topic}.` });
  };
  const another = (mode: CommMode) => (mode === "english" ? setEnglish(pick(ENGLISH_TOPICS, english)) : setExplain(pick(subject.topics, explain)));

  if (plan) return <TalkRoom key={plan.began} plan={plan} onEnd={(turns) => { const notes = notesOf(turns); setPlan(null); window.scrollTo({ top: 0 }); if (notes.answers) { setResult({ mode: plan.mode, topic: plan.topic, notes }); another(plan.mode); router.refresh(); } }} />;
  if (result) return (
    <div className="mx-auto max-w-2xl"><h1 className="sr-only">Your talk</h1><Panel className="p-5 sm:p-8"><Notes notes={result.notes} topic={result.topic} big /><div className="mt-8 flex flex-wrap gap-2"><Button onClick={() => start(result.mode)}><Mic aria-hidden />Talk again</Button><Button variant="secondary" onClick={() => setResult(null)}>Done</Button></div></Panel></div>
  );
  return (
    <>
      <PageHeader title="Communication" lead="Choose a section, press start and just talk. It goes on like a phone call until you end it."><label className="flex items-center gap-2.5"><span className="text-sm text-muted">Coach</span><select className="field w-auto!" value={voice} onChange={(e) => setVoice(e.target.value as Voice)}>{(Object.keys(VOICES) as Voice[]).map((k) => <option key={k} value={k}>{VOICES[k].name}, {VOICES[k].about}</option>)}</select></label></PageHeader>
      <div className="grid gap-5 lg:grid-cols-2">
        <Kind mode="english" talks={talks} label="Today’s question" topic={english} another={() => another("english")} start={() => start("english")} />
        <Kind mode="explain" talks={talks} label="Your topic" topic={explain} another={() => another("explain")} start={() => start("explain")}>
          <div className="grid grid-cols-2 gap-3"><label className="min-w-0"><span className="sr-only">Subject</span><select className="field" value={subjectId} onChange={(e) => { const s = CORE_TOPICS.find((x) => x.id === e.target.value)!; setSubjectId(s.id); setExplain(s.topics[0]!); }}>{CORE_TOPICS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
            <label className="min-w-0"><span className="sr-only">Speak in</span><select className="field" value={lang} onChange={(e) => setLang(e.target.value as Lang)}><option value="english">In English</option><option value="hinglish">In Hinglish</option></select></label></div>
        </Kind>
      </div>
      {talks.length > 0 && <Section title="Your earlier talks" className="mt-12"><Panel className="overflow-hidden"><ul className="divide-y divide-line">{talks.slice(0, 10).map((t) => <li key={t.id}><Modal title="Your notes" trigger={<button className="flex min-h-18 w-full items-center gap-4 px-4 py-3 text-left transition-colors hover:bg-sunken sm:px-6"><span className="min-w-0 flex-1"><span className="line-clamp-2 font-medium">{t.topic}</span><span className="text-sm text-muted">{KINDS[t.mode].title}, {plural(t.notes.answers, "answer")}, {fmtAgo(t.at)}</span></span><Score value={t.notes.score} /></button>}><Notes notes={t.notes} topic={t.topic} /></Modal></li>)}</ul></Panel><p className="mt-3 text-sm text-muted">Only you can see these. Your voice isn’t kept, only the words.</p></Section>}
    </>
  );
}
const Score = ({ value }: { value: number | null }) => value === null ? <span className="text-sm text-muted">No score</span> : <span className="num shrink-0 text-xl font-semibold">{value}<span className="text-sm font-normal text-muted"> / 10</span></span>;

function Kind({ mode, talks, label, topic, another, start, children }: { mode: CommMode; talks: PastTalk[]; label: string; topic: string; another: () => void; start: () => void; children?: ReactNode }) {
  const { icon: Icon, title, about, tips } = KINDS[mode], s = standing(talks, mode);
  return (
    <section aria-label={title} className="flex flex-col rounded-3xl border border-line bg-surface p-5 sm:p-7">
      <div className="flex items-start gap-4"><span className="grid size-12 shrink-0 place-items-center rounded-xl bg-brand-soft text-brand-strong"><Icon className="size-6" aria-hidden /></span><div><h2>{title}</h2><p className="mt-1 text-muted">{about}</p></div></div>
      <dl className="mt-6 grid grid-cols-3 divide-x divide-line rounded-2xl bg-sunken py-4 text-center">{([["Last score", s.last], ["Best score", s.best], ["Talks", s.talks]] as const).map(([k, v]) => <div key={k} className="flex flex-col-reverse"><dt className="text-sm text-muted">{k}</dt><dd className="num text-2xl font-semibold">{v ?? <span aria-label="None yet" className="text-muted">–</span>}</dd></div>)}</dl>
      <h3 className="mt-6 text-base!">How to do well</h3>
      <ol className="mt-3 flex-1 space-y-2.5">{tips.map((t, i) => <li key={t} className="flex gap-3"><span aria-hidden className="num mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-brand-soft text-sm font-semibold text-brand-strong">{i + 1}</span>{t}</li>)}</ol>
      <div className="mt-6 space-y-4 border-t border-line pt-5">
        {children}
        <div className="flex items-start gap-3"><div className="min-h-19 min-w-0 flex-1"><p className="text-sm text-muted">{label}</p><p className="mt-0.5 text-lg leading-snug font-medium">{topic}</p></div><button type="button" onClick={another} aria-label="Another one" title="Another one" className="grid size-11 shrink-0 place-items-center rounded-full text-muted transition-colors hover:bg-sunken hover:text-ink"><RefreshCw className="size-5" aria-hidden /></button></div>
        <Button onClick={start} className="w-full"><Mic aria-hidden />Start talking</Button>
      </div>
    </section>
  );
}

/** What to take away: what went well, and the sentences worth saying once more. */
function Notes({ notes, topic, big }: { notes: TalkNotes; topic: string; big?: boolean }) {
  const s = notes.score, line = s === null ? "Good that you talked." : s >= 8 ? "That was lovely to listen to." : s >= 6 ? "Good talk. A little polish and it shines." : "You spoke up, and that is the hard part.";
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-5">{s !== null && <Ring value={s * 10} className={big ? "size-28" : "size-20"}><strong className={cx("block leading-none font-semibold", big ? "text-3xl" : "text-xl")}>{s}</strong><span className="text-xs text-muted">of 10</span></Ring>}<div className="min-w-0 flex-1"><p className={cx("font-semibold text-balance", big ? "text-xl sm:text-2xl" : "text-lg")}>{line}</p><p className="mt-1 text-muted">{plural(notes.answers, "answer")} on: {topic}</p></div>{big && <Buddy mood={s !== null && s >= 8 ? "great" : "good"} className="size-20 shrink-0 max-sm:hidden" />}</div>
      {notes.good.length > 0 && <div><h3 className="mb-2.5 text-base!">What went well</h3><ul className="space-y-2">{notes.good.map((g) => <li key={g} className="flex gap-2.5"><Check aria-hidden className="mt-0.5 size-5 shrink-0 text-brand" />{g}</li>)}</ul></div>}
      {notes.fixes.length > 0 ? <div><h3 className="mb-2.5 text-base!">Say it better next time</h3><ul className="space-y-3">{notes.fixes.map((f) => <li key={f.id} className="rounded-2xl bg-sunken p-4"><p className="line-clamp-3 text-muted">“{f.said}”</p>{f.nicer && <p className="mt-2 flex gap-2.5 font-medium"><ArrowRight aria-label="Better" className="mt-0.5 size-5 shrink-0 text-brand" />{f.nicer}</p>}<p className="mt-2 text-sm text-muted">{f.wrong}</p></li>)}</ul><p className="mt-3 text-sm text-muted">Say each better sentence aloud twice.</p></div> : <p>Nothing needed fixing. Well done.</p>}
    </div>
  );
}
