"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { CORE_TOPICS, DEFAULT_LANG, DEFAULT_VOICE, ENGLISH_TOPICS, notesOf, recent, type CommMode, type CommTurn } from "@/lib/communication";
import { coachRespond } from "@/server/actions/communication";
import { Modal } from "./client";
import { useRecorder } from "./use-media";
import { ArrowRight, Check, Mic, RefreshCw, Send, Volume, X } from "./icons";
import { Button, cx, Panel, Ring } from "./ui";

interface Speech {
  lang: string; continuous: boolean; interimResults: boolean; start: () => void; stop: () => void;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null; onend: (() => void) | null;
}
const speechOf = () => { const w = window as unknown as Record<string, (new () => Speech) | undefined>; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };
/** The browser's own speech service, or a recording that our server turns into words. */
const canRecord = () => Boolean(speechOf() ?? (window.MediaRecorder && navigator.mediaDevices));
/** A pause this long means they have finished. */
const PAUSE = 2200, HINDI = /[ऀ-ॿ]/;
/** Played on the first press. Phones only let a page speak later if it made a sound during a touch. */
const SILENCE = "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=";
const pick = (list: string[], not: string) => { const rest = list.filter((x) => x !== not); return rest[Math.floor(Math.random() * rest.length)] ?? list[0]!; };
const opening = (mode: CommMode, topic: string, name: string) => (mode === "english" ? `Hi ${name}! Let’s talk in English for a few minutes. ${topic}` : `Explain this in your own words, as if I were a classmate who missed the lecture: ${topic}.`);
const nothing = () => () => {};
type Phase = "idle" | "listening" | "thinking" | "speaking";

/** One conversation: the coach speaks, the student answers by voice or by typing, and each answer gets a short note. Nothing is stored. */
export function CommunicationStudio({ firstName, firstTopic }: { firstName: string; firstTopic: string }) {
  const [mode, setMode] = useState<CommMode>("english"), [subjectId, setSubjectId] = useState(CORE_TOPICS[0]!.id), [lang, setLang] = useState<Lang>(DEFAULT_LANG), [voice, setVoice] = useState<Voice>(DEFAULT_VOICE), [aloud, setAloud] = useState(true);
  const [topic, setTopic] = useState(firstTopic), [turns, setTurns] = useState<CommTurn[]>([{ id: "0", role: "coach", text: opening("english", firstTopic, firstName) }]), [draft, setDraft] = useState("");
  const [phase, setPhase] = useState<Phase>("idle"), [live, setLive] = useState(false), [saying, setSaying] = useState("");
  const canHear = useSyncExternalStore(nothing, canRecord, () => true);
  const subject = CORE_TOPICS.find((s) => s.id === subjectId)!, speaks: Lang = mode === "english" ? "english" : lang, notes = notesOf(turns);
  // What the callbacks of the microphone and the speaker need to know long after they were made.
  const now = useRef({ live: false, round: 0, id: 0, heard: "", rec: null as Speech | null, audio: null as HTMLAudioElement | null, quiet: undefined as ReturnType<typeof setTimeout> | undefined, fails: 0 });
  const waiting = useRef(false);
  const actions = useRef({ listen: () => {}, send: (_text: string) => {} }), end = useRef<HTMLDivElement>(null);

  /** Some browsers and the Windows app have no speech service. There the answer is recorded, and our server writes it down. */
  const byServer = useRef(false), recorder = useRecorder({
    level: () => {},
    done: async (audio) => {
      const n = now.current, round = n.round, still = () => n.live && n.round === round;
      if (!still()) return;
      if (!audio) { toast("I couldn’t hear you. Press the microphone to try again."); return stop(); }
      setPhase("thinking");
      const form = new FormData(); form.set("audio", audio); form.set("lang", speaks); form.set("topic", topic);
      try {
        const r = await fetch("/api/communication/hear", { method: "POST", body: form }), got = (await r.json()) as { text?: string; message?: string };
        if (!still()) return;
        if (!r.ok || !got.text) { toast.error(got.message ?? "Couldn’t hear that. Try again."); setPhase("idle"); return stop(); }
        actions.current.send([n.heard, got.text].filter(Boolean).join(" "));
      } catch { if (still()) { toast.error("Couldn’t reach the server. Check your connection and try again."); setPhase("idle"); stop(); } }
    },
  }), drop = recorder.finish;

  const hush = useCallback(() => {
    const n = now.current; clearTimeout(n.quiet); drop(false);
    if (n.rec) { n.rec.onend = n.rec.onerror = n.rec.onresult = null; try { n.rec.stop(); } catch { /* It had stopped already. */ } n.rec = null; }
    if (n.audio) { n.audio.onended = n.audio.onerror = null; n.audio.pause(); }
    window.speechSynthesis?.cancel(); setSaying("");
  }, [drop]);
  /** Ends the voice chat. Whatever was on its way back belongs to an older round and is ignored. */
  const stop = useCallback(() => { now.current.live = false; setLive(false); hush(); setPhase(waiting.current ? "thinking" : "idle"); }, [hush]);
  useEffect(() => { const n = now.current; return () => { n.round++; n.live = false; hush(); }; }, [hush]);

  async function speak(text: string, id: string, then?: () => void) {
    hush(); setSaying(id); setPhase("speaking");
    const n = now.current, round = n.round, done = () => { if (n.round !== round) return; setSaying(""); setPhase("idle"); then?.(); };
    try {
      const r = await fetch("/api/communication/speak", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text: text.slice(0, 690), voice, lang: HINDI.test(text) ? "hinglish" : speaks }) });
      if (!r.ok) throw new Error();
      const url = URL.createObjectURL(await r.blob());
      if (n.round !== round) return URL.revokeObjectURL(url);
      const a = (n.audio ??= new Audio()), over = () => { URL.revokeObjectURL(url); done(); };
      a.onended = a.onerror = over; a.src = url; await a.play();
    } catch {
      if (n.round !== round) return;
      // Without the coach's own voice, the one in the browser reads it.
      if (!window.speechSynthesis) return done();
      const u = new SpeechSynthesisUtterance(text); u.lang = HINDI.test(text) ? "hi-IN" : "en-IN"; u.onend = u.onerror = done; window.speechSynthesis.speak(u);
    }
  }
  function listen() {
    const Ctor = speechOf(), n = now.current;
    hush();
    if (!Ctor || byServer.current) {
      n.heard = draft.trim(); setPhase("listening");
      return void recorder.ready().then((ok) => { if (!n.live) return; if (ok) return recorder.start(); toast.error("Allow the microphone in your browser, then start again."); stop(); });
    }
    const rec = new Ctor(), round = n.round, before = draft.trim(); n.heard = before; n.rec = rec;
    rec.lang = speaks === "hinglish" ? "hi-IN" : "en-IN"; rec.continuous = true; rec.interimResults = true;
    const finish = () => { const said = n.heard.trim(); if (n.round === round && n.live && said.length > 1) { hush(); actions.current.send(said); } };
    rec.onresult = (e) => {
      n.fails = 0; n.heard = [before, Array.from(e.results, (r) => r[0]?.transcript.trim() ?? "").join(" ")].filter(Boolean).join(" "); setDraft(n.heard.slice(0, 2500));
      clearTimeout(n.quiet); n.quiet = setTimeout(finish, PAUSE);
    };
    rec.onerror = (e) => { if (e.error === "network" || e.error === "language-not-supported" || e.error === "service-not-allowed") { byServer.current = true; return actions.current.listen(); } if (e.error === "not-allowed") { toast.error("Allow the microphone in your browser, then start again."); stop(); } };
    // Browsers stop listening by themselves after a while. If nothing was said yet, it simply starts again.
    rec.onend = () => { n.rec = null; if (!n.live || n.round !== round) return; if (n.heard.trim().length > 1) return finish(); if (++n.fails > 4) { toast.error("The microphone keeps stopping. Type your answer, or start again."); return stop(); } setTimeout(() => { if (n.live && n.round === round) actions.current.listen(); }, 300); };
    setPhase("listening");
    try { rec.start(); } catch { stop(); }
  }
  async function send(text: string) {
    const message = text.trim().slice(0, 2500), n = now.current;
    if (!message || waiting.current) return;
    hush(); setDraft(""); setPhase("thinking");
    waiting.current = true; const round = n.round, id = `s${++n.id}`;
    setTurns((t) => [...t, { id, role: "student", text: message }]);
    const r = await coachRespond({ mode, topic, subject: subject.name, lang: speaks, voice, message, history: recent(turns) }).catch(() => ({ ok: false as const, message: "Couldn’t reach the coach. Check your connection and send it again." }));
    if (n.round !== round) return;
    waiting.current = false;
    if (!r.ok || !r.data) { setTurns((t) => t.filter((x) => x.id !== id)); setDraft(message); setPhase("idle"); n.live = false; setLive(false); return void toast.error(r.ok ? "The coach had no answer. Send it again." : r.message); }
    const { reply, say, ...feedback } = r.data, answer = `c${++n.id}`;
    setTurns((t) => [...t.map((x) => (x.id === id ? { ...x, feedback } : x)), { id: answer, role: "coach", text: reply, say }]);
    const next = () => { if (n.live) actions.current.listen(); };
    if (aloud || n.live) void speak(say || reply, answer, next); else setPhase("idle");
  }
  useEffect(() => { actions.current = { listen, send: (t) => void send(t) }; });
  useEffect(() => { if (turns.length > 1) end.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [turns.length, phase]);

  function begin() {
    const n = now.current, last = turns.at(-1)!; n.live = true; n.fails = 0; setLive(true);
    n.audio ??= new Audio(); n.audio.src = SILENCE; void n.audio.play().catch(() => {});
    if (last.role === "coach" && !draft.trim()) void speak(last.say || last.text, last.id, () => actions.current.listen()); else listen();
  }
  function fresh(to: CommMode, sid = subjectId, chosen?: string) {
    const n = now.current; n.round++; waiting.current = false; stop(); setPhase("idle"); setDraft("");
    const t = chosen ?? pick(to === "english" ? ENGLISH_TOPICS : CORE_TOPICS.find((s) => s.id === sid)!.topics, topic);
    setMode(to); setSubjectId(sid); setTopic(t); setTurns([{ id: `c${++n.id}`, role: "coach", text: opening(to, t, firstName) }]);
  }

  const status = phase === "speaking" ? `${VOICES[voice].name} is speaking` : phase === "thinking" ? "Reading your answer" : phase === "listening" ? "Listening. Pause when you have finished." : live ? "One moment" : canHear ? "Press the microphone and talk, or type." : "Type your answer. This browser can’t use a microphone here.";
  const pill = (on: boolean) => cx("min-h-11 shrink-0 rounded-lg px-4 font-medium whitespace-nowrap transition-colors", on ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink");
  return (
    <div className="space-y-5">
      <div role="group" aria-label="What to practise" className="flex rounded-xl bg-sunken p-1">{([["english", "Talk in English"], ["explain", "Explain a topic"]] as const).map(([k, label]) => <button key={k} type="button" aria-pressed={mode === k} onClick={() => k !== mode && fresh(k)} className={cx(pill(mode === k), "flex-1")}>{label}</button>)}</div>

      <Panel className="space-y-4 p-4 sm:p-6">
        {mode === "explain" && <div className="grid grid-cols-2 gap-3"><label className="min-w-0"><span className="mb-1.5 block text-sm text-muted">Subject</span><select className="field" value={subjectId} onChange={(e) => fresh("explain", e.target.value)}>{CORE_TOPICS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></label>
          <label className="min-w-0"><span className="mb-1.5 block text-sm text-muted">Speak in</span><select className="field" value={lang} onChange={(e) => { stop(); setLang(e.target.value as Lang); }}><option value="english">English</option><option value="hinglish">Hinglish</option></select></label></div>}
        <div><p className="text-sm text-muted">{mode === "english" ? "Today’s question" : "Your topic"}</p><h2 className="mt-1 text-xl sm:text-2xl">{topic}</h2></div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" onClick={() => fresh(mode)}><RefreshCw aria-hidden />Another one</Button>
          <label className="flex items-center gap-2"><span className="sr-only">The coach’s voice</span><select className="field min-h-11 w-auto!" value={voice} onChange={(e) => { stop(); setVoice(e.target.value as Voice); }}>{(Object.keys(VOICES) as Voice[]).map((k) => <option key={k} value={k}>{VOICES[k].name}, {VOICES[k].about}</option>)}</select></label>
          <Button variant="quiet" aria-pressed={aloud} onClick={() => { if (aloud) { hush(); setPhase((p) => (p === "speaking" ? "idle" : p)); if (live) stop(); } setAloud(!aloud); }}><Volume aria-hidden className={cx(!aloud && "opacity-40")} />{aloud ? "Reads aloud" : "Silent"}</Button>
          {notes.answers > 1 && <Modal title="Your notes from this talk" trigger={<Button variant="secondary" className="sm:ml-auto" onClick={stop}>Finish</Button>}>{(close) => <Notes notes={notes} again={() => { close(); fresh(mode); }} />}</Modal>}
        </div>
      </Panel>

      <ol aria-label="Conversation" aria-live="polite" className="space-y-4">{turns.map((t) => t.role === "coach" ? (
        <li key={t.id} className="flex max-w-[92%] items-start gap-2 sm:max-w-[82%]"><p className="rounded-2xl rounded-tl-md border border-line bg-surface px-4 py-3 leading-relaxed whitespace-pre-line">{t.text}</p><Hear on={saying === t.id} label="Hear this" onClick={() => (saying === t.id ? stop() : void speak(t.say || t.text, t.id))} /></li>
      ) : (
        <li key={t.id} className="flex flex-col items-end gap-2"><p className="max-w-[92%] rounded-2xl rounded-tr-md bg-brand px-4 py-3 leading-relaxed break-words whitespace-pre-line text-on-brand sm:max-w-[82%]">{t.text}</p>
          {t.feedback && (t.feedback.right || t.feedback.wrong || t.feedback.nicer) && <div className="w-full max-w-[92%] space-y-2.5 rounded-2xl bg-sunken p-4 sm:max-w-[82%]">
            {t.feedback.score !== null && <p className="num font-semibold">{t.feedback.score} of 10 for a clear explanation</p>}
            {t.feedback.right && <p className="flex gap-2.5"><Check aria-label="Good" className="mt-0.5 size-5 shrink-0 text-brand" />{t.feedback.right}</p>}
            {t.feedback.wrong && <p className="flex gap-2.5"><X aria-label="To fix" className="mt-0.5 size-5 shrink-0 text-danger" />{t.feedback.wrong}</p>}
            {t.feedback.nicer && <div className="flex items-start gap-2 border-t border-line pt-2.5"><p className="min-w-0 flex-1"><span className="block text-sm text-muted">Say it like this</span>{t.feedback.nicer}</p><Hear on={saying === `${t.id}n`} label="Hear the better way" onClick={() => (saying === `${t.id}n` ? stop() : void speak(t.feedback!.nicer, `${t.id}n`))} /></div>}
          </div>}</li>
      ))}</ol>
      <div ref={end} className="scroll-mb-48" />

      <form onSubmit={(e) => { e.preventDefault(); void send(draft); }} className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom))] z-20 rounded-2xl border border-line bg-surface p-3 shadow-[0_-8px_24px_-18px_rgb(0_0_0/0.35)] sm:p-4 lg:bottom-4">
        <p role="status" className="mb-2 flex items-center gap-2 px-1 text-sm text-muted">{phase !== "idle" && <span aria-hidden className={cx("size-2 animate-[pulse-dot_1.6s_infinite] rounded-full", phase === "listening" ? "bg-danger" : "bg-brand")} />}{status}</p>
        <div className="flex items-end gap-2">
          {canHear && <button type="button" aria-label={live ? "Stop talking" : "Start talking"} title={live ? "Stop talking" : "Start talking"} aria-pressed={live} disabled={phase === "thinking" && !live} onClick={() => (live ? stop() : begin())} className={cx("grid size-12 shrink-0 place-items-center rounded-full transition-colors disabled:opacity-55", live ? "bg-danger text-white" : "bg-brand text-on-brand hover:bg-brand-strong")}>{live ? <X className="size-6" aria-hidden /> : <Mic className="size-6" aria-hidden />}</button>}
          <textarea aria-label="Your answer" rows={1} value={draft} maxLength={2500} onChange={(e) => { if (live) stop(); setDraft(e.target.value); }} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); void send(draft); } }} placeholder={phase === "listening" ? "Your words appear here" : "Type your answer"} className="field max-h-40 min-h-12 flex-1 resize-none [field-sizing:content]" />
          <Button type="submit" aria-label="Send" disabled={!draft.trim() || phase === "thinking"} className="size-12 shrink-0 rounded-full! px-0!"><Send className="size-5!" aria-hidden /></Button>
        </div>
      </form>
    </div>
  );
}
const Hear = ({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) => <button type="button" aria-label={on ? "Stop" : label} title={on ? "Stop" : label} aria-pressed={on} onClick={onClick} className={cx("grid size-11 shrink-0 place-items-center rounded-full transition-colors", on ? "bg-brand text-on-brand" : "text-muted hover:bg-sunken hover:text-ink")}><Volume className="size-5" aria-hidden /></button>;

/** What to take away: the sentences worth saying once more, in the student's own conversation. */
function Notes({ notes, again }: { notes: ReturnType<typeof notesOf>; again: () => void }) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-4">{notes.score !== null && <Ring value={notes.score * 10} className="size-20"><strong className="block text-xl leading-none font-semibold">{notes.score}</strong><span className="text-xs text-muted">of 10</span></Ring>}<p>You answered {notes.answers} times{notes.fixes.length ? ` and have ${notes.fixes.length} ${notes.fixes.length === 1 ? "thing" : "things"} to remember.` : ", and nothing needed fixing. Well done."}</p></div>
      {notes.fixes.length > 0 && <ul className="space-y-4">{notes.fixes.map((f) => <li key={f.id} className="border-t border-line pt-4">{f.wrong && <p>{f.wrong}</p>}{f.nicer && <p className="mt-1.5 rounded-xl bg-brand-soft px-3.5 py-2.5 text-brand-strong">{f.nicer}</p>}</li>)}</ul>}
      <p className="text-sm text-muted">Say each better sentence aloud twice. These notes aren’t saved, so copy what you want to keep.</p>
      <Button onClick={again}>Start another talk<ArrowRight aria-hidden /></Button>
    </div>
  );
}
