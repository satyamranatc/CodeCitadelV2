"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { recent, type CommMode, type CommTurn } from "@/lib/communication";
import { fmtClock } from "@/lib/format";
import { NEED, percentOf, type Chapter, type Course } from "@/lib/speaking/rules";
import { coachRespond, speakLesson } from "@/server/actions/communication";
import type { LessonTurn } from "@/server/speaking";
import { Modal } from "./client";
import { Buddy } from "./exam-report";
import { Check, Mic, RefreshCw, Send } from "./icons";
import { useRecorder } from "./use-media";
import { Button, cx } from "./ui";

interface Speech {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
const speechOf = () => { const w = window as unknown as Record<string, (new () => Speech) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };
/** A pause this long means they have finished. */
const PAUSE = 2200, HINDI = /[ऀ-ॿ]/, MOST = 2500;

export interface TalkPlan { began: number; mode: CommMode; topic: string; subject: string; lang: Lang; voice: Voice; first: string; /** Made by the press on Start, because phones only let a page speak through a player that a touch began. */ player: HTMLAudioElement; /** A chapter of a course, where the server chooses the questions and counts what is right. */ lesson?: { course: Course; chapter: Chapter; subject: string; hits: number[]; again: string } }
type Phase = "speaking" | "listening" | "thinking" | "paused";

/** One conversation, spoken from start to end. The coach talks, then listens, then talks again, until the student chooses to stop. */
export function TalkRoom({ plan, onEnd }: { plan: TalkPlan; onEnd: (turns: CommTurn[], passed: boolean) => void }) {
  const { mode, topic, voice, lang, lesson } = plan, sound = useRef(plan.player), who = VOICES[voice].name;
  const [turns, setTurns] = useState<CommTurn[]>([{ id: "0", role: "coach", text: plan.first }]), [phase, setPhase] = useState<Phase>("speaking"), [words, setWords] = useState(""), [why, setWhy] = useState(""), [typing, setTyping] = useState(false), [asking, setAsking] = useState(false), [seconds, setSeconds] = useState(0), [hits, setHits] = useState(lesson?.hits ?? []), [again, setAgain] = useState(lesson?.again ?? "");
  // What the callbacks of the microphone and the speaker need long after they were made. A new `round` makes every older one stale.
  const now = useRef({ round: 0, id: 0, heard: "", rec: null as Speech | null, quiet: undefined as ReturnType<typeof setTimeout> | undefined, fails: 0, byServer: false, held: false, typing: false, passed: false });
  const act = useRef({ listen: () => {}, send: (_: string) => {}, hold: () => {}, speak: (_: string) => {} });
  // Someone building a long answer, or a first sentence in a new language, stops to think.
  const pause = lesson ? (again && lesson.course === "english" ? 1600 : PAUSE + 900) : PAUSE;
  const coach = turns.findLast((t) => t.role === "coach")!, answers = turns.filter((t) => t.feedback).length;

  /** Some browsers and the Windows app have no speech service. There the answer is recorded, and our server writes it down. */
  const recorder = useRecorder({
    level: () => {},
    done: async (audio) => {
      const n = now.current, round = n.round;
      if (!audio) return rest("I can’t hear you. Are you still there?");
      setPhase("thinking");
      const form = new FormData(); form.set("audio", audio); form.set("lang", lang); form.set("topic", topic);
      const r = await fetch("/api/communication/hear", { method: "POST", body: form }).catch(() => null), got = (await r?.json().catch(() => null)) as { text?: string; message?: string } | null;
      if (n.round !== round) return;
      if (!r?.ok || !got?.text) return n.held ? setPhase("listening") : rest(got?.message ?? "Couldn’t reach the server. Check your connection.");
      n.heard = [n.heard, got.text].filter(Boolean).join(" ");
      if (n.held) { setWords(n.heard); return setPhase("listening"); }
      act.current.send(n.heard);
    },
  }), drop = recorder.finish;

  const cut = useCallback(() => {
    const n = now.current; n.round++; clearTimeout(n.quiet); drop(false);
    if (n.rec) { n.rec.onend = n.rec.onerror = n.rec.onresult = null; try { n.rec.stop(); } catch { /* It had stopped already. */ } n.rec = null; }
    const a = sound.current; a.onended = a.onerror = null; a.pause(); window.speechSynthesis?.cancel();
    return n.round;
  }, [drop]);
  /** Stops and says why. One press carries on. */
  const rest = (reason: string) => { cut(); setWhy(reason); setPhase("paused"); };

  async function speak(text: string) {
    const n = now.current, round = cut(), then = () => { if (n.round === round) act.current.listen(); };
    n.heard = ""; setWords(""); setPhase("speaking");
    try {
      const r = await fetch("/api/communication/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 690), voice, lang: HINDI.test(text) ? "hinglish" : lang }) });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      if (n.round !== round) return URL.revokeObjectURL(url);
      const a = sound.current; a.onended = a.onerror = () => { URL.revokeObjectURL(url); then(); }; a.src = url; await a.play();
    } catch {
      if (n.round !== round) return;
      // Without the coach's own voice, the one in the browser reads it. Some never say when they have finished, so a generous guess ends it.
      n.quiet = setTimeout(then, 4000 + text.split(/\s+/).length * 600);
      if (!window.speechSynthesis) return;
      const u = new SpeechSynthesisUtterance(text); u.lang = HINDI.test(text) ? "hi-IN" : "en-IN"; u.onend = u.onerror = () => { clearTimeout(n.quiet); then(); }; window.speechSynthesis.speak(u);
    }
  }
  function listen() {
    if (now.current.passed) return end();
    const Ctor = speechOf(), n = now.current, round = cut(), before = n.heard;
    setPhase("listening"); setWhy("");
    if (n.typing) return;
    const refused = () => { toast.error("The microphone is blocked. Allow it in your browser, or type here."); n.typing = true; setTyping(true); };
    if (!Ctor || n.byServer) return void (window.MediaRecorder && navigator.mediaDevices ? recorder.ready() : Promise.resolve(false)).then((ok) => { if (n.round !== round) return; if (ok) void recorder.start(); else refused(); });
    const rec = new Ctor(); n.rec = rec; rec.lang = lang === "hinglish" ? "hi-IN" : "en-IN"; rec.continuous = true; rec.interimResults = true;
    const finish = () => { if (n.round === round && n.heard.trim().length > 1) act.current.send(n.heard); };
    rec.onresult = (e) => {
      n.fails = 0; n.heard = [before, Array.from(e.results, (r) => r[0]?.transcript.trim() ?? "").join(" ")].filter(Boolean).join(" ").slice(0, MOST); setWords(n.heard);
      clearTimeout(n.quiet); n.quiet = setTimeout(finish, pause);
    };
    rec.onerror = (e) => { if (n.round !== round) return; if (e.error === "network" || e.error === "language-not-supported" || e.error === "service-not-allowed") { n.byServer = true; act.current.listen(); } else if (e.error === "not-allowed") { cut(); refused(); } };
    // Browsers stop listening by themselves after a while. If nothing was said yet, it simply starts again.
    rec.onend = () => { n.rec = null; if (n.round !== round) return; if (n.heard.trim().length > 1) return finish(); if (++n.fails > 5) return rest("I can’t hear you. Are you still there?"); n.quiet = setTimeout(() => { if (n.round === round) act.current.listen(); }, 300); };
    try { rec.start(); } catch { rest("The microphone didn’t start."); }
  }
  async function send(text: string) {
    const message = text.trim().slice(0, MOST), n = now.current;
    if (!message) return;
    const round = cut(); n.heard = message; n.fails = 0; setWords(message); setPhase("thinking");
    const r = await (lesson ? speakLesson({ talk: plan.began, course: lesson.course, id: lesson.chapter.id, subject: lesson.subject, lang, message }) : coachRespond({ talk: plan.began, mode, topic, subject: plan.subject, lang, voice, message, history: recent(turns) })).catch(() => ({ ok: false as const, message: "Couldn’t reach the coach. Check your connection." }));
    if (n.round !== round) return;
    if (!r.ok || !r.data) return rest(r.ok ? "The coach had no answer." : r.message);
    const { reply, say, right, wrong, nicer, score } = r.data, feedback = { right, wrong, nicer, score }, id = `${++n.id}`;
    const step = r.data as Partial<LessonTurn>;
    if (step.hits) { setHits(step.hits); setAgain(step.again ?? ""); n.passed = Boolean(step.done); }
    n.heard = "";
    setTurns((t) => [...t, { id: `s${id}`, role: "student", text: message, feedback }, { id: `c${id}`, role: "coach", text: reply, say }]);
    // They are being asked whether to stop. It is read out when they choose to go on.
    if (n.held) { setWords(""); setPhase("speaking"); } else act.current.speak(say || reply);
  }
  const hold = () => { const n = now.current; if (n.held) return; n.held = true; if (phase !== "thinking") cut(); setAsking(true); };
  const goOn = () => { const n = now.current; n.held = false; setAsking(false); if (phase === "speaking") void speak(coach.say || coach.text); else if (phase === "listening") listen(); };
  const end = () => { cut(); onEnd(turns, now.current.passed); };
  /** After a problem: what they had already said is sent again, and otherwise it listens again. */
  const carryOn = () => { const n = now.current; n.fails = 0; if (n.heard.trim().length > 1) void send(n.heard); else listen(); };
  const swap = () => { const n = now.current; n.typing = !n.typing; setTyping(n.typing); listen(); };
  useEffect(() => { act.current = { listen, send: (t) => void send(t), hold, speak: (t) => void speak(t) }; });

  useEffect(() => { const t = setTimeout(() => act.current.speak(plan.first), 0); return () => { clearTimeout(t); cut(); }; }, [cut, plan.first]);
  useEffect(() => { const t = setInterval(() => { if (!now.current.held) setSeconds((s) => s + 1); }, 1000); return () => clearInterval(t); }, []);
  /** Back, Escape and closing the tab all ask first. A phone stops the microphone in a hidden tab, so that asks too. */
  useEffect(() => {
    const ask = () => act.current.hold(), stay = () => history.pushState(null, "", location.href), back = () => { stay(); ask(); }, key = (e: KeyboardEvent) => { if (e.key === "Escape" && !now.current.held) { e.preventDefault(); ask(); } }, hidden = () => { if (document.hidden) ask(); }, warn = (e: BeforeUnloadEvent) => e.preventDefault();
    stay(); window.addEventListener("popstate", back); window.addEventListener("keydown", key); window.addEventListener("beforeunload", warn); document.addEventListener("visibilitychange", hidden);
    return () => { window.removeEventListener("popstate", back); window.removeEventListener("keydown", key); window.removeEventListener("beforeunload", warn); document.removeEventListener("visibilitychange", hidden); };
  }, []);

  const status = phase === "speaking" ? `${who} is speaking` : phase === "thinking" ? `${who} is thinking` : phase === "paused" ? "Paused" : typing ? "Your turn. Type your answer." : again && !words ? (mode === "english" ? "Say this sentence." : "Once more, with that added.") : words ? "Keep going. Stop when you have finished." : "Your turn. Just talk.";
  return (
    <section data-talk aria-label="Talk with the coach" className="fixed inset-0 z-[35] flex flex-col bg-bg pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]">
      <header className="flex items-center gap-4 px-4 py-3 sm:px-8 sm:py-5">
        <div className="min-w-0 flex-1 leading-snug"><p className="text-sm text-muted">{lesson ? (mode === "english" ? "English course" : "Explain a topic") : mode === "english" ? "Talking in English" : plan.subject}</p><h1 className="truncate text-base! sm:text-lg!">{topic}</h1></div>
        <span className="num text-muted" aria-label="Time so far">{fmtClock(seconds * 1000)}</span>
        <Button variant="danger" onClick={hold}>End</Button>
      </header>
      {lesson && <div className="mx-auto w-full max-w-3xl px-4 sm:px-8"><ul aria-label={`What the coach listens for, ${percentOf(hits)}% done`} className="flex flex-wrap justify-center gap-2">{lesson.chapter.goals.map((g, i) => { const got = hits[i] ?? 0, full = got >= NEED; return <li key={g.can} className={cx("flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors duration-500", full ? "border-brand bg-brand-soft font-medium text-brand-strong" : "border-line bg-surface")}>{full ? <Check aria-hidden className="size-4" /> : <span aria-hidden className="flex gap-1">{Array.from({ length: NEED }, (_, k) => <span key={k} className={cx("size-2 rounded-full transition-colors duration-500", k < got ? "bg-brand" : "bg-brand-pale")} />)}</span>}{g.short}<span className="sr-only">, {full ? "done" : `${got} of ${NEED}`}</span></li>; })}</ul></div>}
      <div className="flex min-h-0 flex-1 flex-col items-center overflow-y-auto px-5 pb-4 sm:px-8">
        <div className="my-auto flex w-full max-w-2xl flex-col items-center py-4 text-center">
          <div className="relative grid size-44 place-items-center sm:size-56">
            {(phase === "speaking" || phase === "listening") && !asking && [0, 1].map((i) => <span key={`${phase}${i}`} aria-hidden style={{ animationDelay: `${i * 1.1}s` }} className={cx("absolute inset-0 animate-[halo_2.2s_ease-out_infinite] rounded-full motion-reduce:hidden", phase === "speaking" ? "bg-brand-pale" : "bg-gold-mark/50")} />)}
            <span className={cx("relative grid size-36 place-items-center rounded-full border-4 bg-surface transition-colors duration-300 sm:size-44", phase === "listening" ? "border-gold-mark" : phase === "paused" ? "border-line-strong" : "border-brand")}><Buddy mood={phase === "speaking" ? "great" : "good"} className="size-24 sm:size-28" /></span>
          </div>
          <p role="status" className="mt-4 flex items-center gap-2.5 font-medium text-muted">{phase === "thinking" && <span aria-hidden className="flex gap-1">{[0, 1, 2].map((i) => <span key={i} style={{ animationDelay: `${i * 0.2}s` }} className="size-1.5 animate-[pulse-dot_1.2s_infinite] rounded-full bg-brand" />)}</span>}{status}</p>
          {phase === "paused" ? <div role="alert" className="mt-6 space-y-4"><p className="text-lg">{why}</p>{words && <p className="text-muted">What you said is safe.</p>}<div className="flex flex-wrap justify-center gap-2"><Button onClick={carryOn}><RefreshCw aria-hidden />{words ? "Send it again" : "Carry on"}</Button>{!typing && !words && <Button variant="secondary" onClick={swap}>Type instead</Button>}</div></div>
            : <>
              <p key={coach.id} className={cx("mt-6 animate-[fade_300ms] leading-relaxed text-balance transition-[font-size,color] duration-300", phase === "speaking" ? "text-xl sm:text-2xl" : "text-muted")}>{coach.text}</p>
              {lesson && phase === "listening" && !words && (lesson.course === "english" && again ? <p className="mt-6 rounded-2xl bg-brand-soft px-6 py-4 text-xl font-medium text-balance text-brand-strong sm:text-2xl">{again}</p> : <div className="mt-6 space-y-2.5"><p className="text-sm text-muted">You could use</p><p className="flex flex-wrap justify-center gap-2">{lesson.chapter.borrow.map((b) => <span key={b} className="rounded-full bg-sunken px-3.5 py-1.5">{b}</span>)}</p></div>)}
              {phase !== "speaking" && !typing && words && <p className={cx("mt-5 text-xl leading-relaxed break-words sm:text-2xl", phase === "thinking" && "opacity-60")}>{words}</p>}
            </>}
        </div>
      </div>
      <footer className="mx-auto flex min-h-24 w-full max-w-2xl flex-col items-center justify-center gap-2 px-4 pb-4">
        {phase === "listening" && typing ? <form className="flex w-full items-end gap-2" onSubmit={(e) => { e.preventDefault(); void send(words); }}>
          <button type="button" onClick={swap} aria-label="Speak instead" title="Speak instead" className="grid size-12 shrink-0 place-items-center rounded-full border border-line-strong bg-surface text-muted hover:text-ink"><Mic className="size-5" aria-hidden /></button>
          <textarea autoFocus aria-label="Your answer" rows={1} maxLength={MOST} value={words} onChange={(e) => { now.current.heard = e.target.value; setWords(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(words); } }} placeholder="Type your answer" className="field max-h-40 min-h-12 flex-1 resize-none [field-sizing:content]" />
          <Button type="submit" aria-label="Send" disabled={!words.trim()} className="size-12 shrink-0 rounded-full! px-0!"><Send className="size-5!" aria-hidden /></Button>
        </form>
          : phase === "listening" ? <div className="flex flex-wrap justify-center gap-2">{recorder.recording || words ? <Button onClick={() => (recorder.recording ? recorder.finish() : void send(words))}>I have finished</Button> : <Button variant="secondary" onClick={() => void speak(coach.say || coach.text)}>Say it again</Button>}<Button variant="quiet" onClick={swap}>Type instead</Button></div>
          : phase === "speaking" ? <Button variant="secondary" onClick={listen}><Mic aria-hidden />Answer now</Button> : null}
      </footer>
      <Modal title="End this talk?" open={asking} onOpenChange={(o) => { if (!o) goOn(); }}>
        <p className="text-muted">{answers ? `You have answered ${answers} ${answers === 1 ? "time" : "times"}. ${lesson ? "Your progress is saved, and you can carry on from here later." : "Your score and notes are ready as soon as you end."}` : "You haven’t answered yet, so there is no score to save."}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2"><Button variant="secondary" onClick={end}>{answers ? (lesson ? "Stop for now" : "End and see my score") : "End"}</Button><Button autoFocus onClick={goOn}>Keep talking</Button></div>
      </Modal>
    </section>
  );
}
