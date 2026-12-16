"use client";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { LayoutGroup } from "motion/react";
import * as m from "motion/react-m";
import { toast } from "sonner";
import { VOICES, type Lang, type Voice } from "@/lib/career";
import { CORE_TOPICS, DEFAULT_LANG, DEFAULT_VOICE, ENGLISH_TOPICS, type CommMode, type CommTurn } from "@/lib/communication";
import { coachRespond } from "@/server/actions/communication";
import { Check, Mic, RefreshCw, Send, Sparkle, Volume, X } from "./icons";
import { useAction } from "./client";
import { Badge, Button, cx, Panel } from "./ui";

interface BrowserSpeech {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechCtor = new () => BrowserSpeech;

function pickNext<T>(list: T[], current?: T): T {
  if (list.length <= 1) return list[0]!;
  const pool = list.filter((x) => x !== current);
  return pool[Math.floor(Math.random() * pool.length)]!;
}

export function CommunicationStudio({ firstName }: { firstName: string }) {
  const tabId = useId();
  const { pending, run } = useAction();

  const [mode, setMode] = useState<CommMode>("english");
  const [subjectId, setSubjectId] = useState(CORE_TOPICS[0]!.id);
  const [lang, setLang] = useState<Lang>(DEFAULT_LANG);
  const [voice, setVoice] = useState<Voice>(DEFAULT_VOICE);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [topic, setTopic] = useState(ENGLISH_TOPICS[0]!);
  const [turns, setTurns] = useState<CommTurn[]>([
    {
      id: "init-0",
      role: "coach",
      text: `Hi ${firstName}! Let's practise speaking clearly. ${ENGLISH_TOPICS[0]}`,
    },
  ]);
  const [draft, setDraft] = useState("");
  const [listening, setListening] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const recRef = useRef<BrowserSpeech | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const subject = CORE_TOPICS.find((s) => s.id === subjectId) ?? CORE_TOPICS[0]!;
  const activeLang: Lang = mode === "english" ? "english" : lang;

  const stopAudio = useCallback(() => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.src = "";
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setSpeakingId(null);
  }, []);

  /** Speaks text via Cartesia (/api/communication/speak), falling back cleanly to browser TTS if unavailable. */
  const speakOut = useCallback(async (text: string, id: string, overrideLang?: Lang) => {
    stopAudio();
    const useLang = overrideLang ?? activeLang;
    setSpeakingId(id);
    try {
      const res = await fetch("/api/communication/speak", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 680), voice, lang: useLang }),
      });
      if (!res.ok) throw new Error("tts unavailable");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audioRef.current = audio;
      audio.onended = () => { URL.revokeObjectURL(url); setSpeakingId(null); };
      audio.onerror = () => { URL.revokeObjectURL(url); setSpeakingId(null); };
      await audio.play();
    } catch {
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = useLang === "hinglish" ? "hi-IN" : "en-IN";
        u.onend = () => setSpeakingId(null);
        u.onerror = () => setSpeakingId(null);
        window.speechSynthesis.speak(u);
      } else {
        setSpeakingId(null);
      }
    }
  }, [activeLang, stopAudio, voice]);

  useEffect(() => () => {
    stopAudio();
    recRef.current?.stop();
  }, [stopAudio]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [turns.length]);

  const startFresh = (nextMode: CommMode, nextSubjectId = subjectId, nextTopic?: string) => {
    stopAudio();
    recRef.current?.stop();
    setListening(false);
    setDraft("");
    const subj = CORE_TOPICS.find((s) => s.id === nextSubjectId) ?? CORE_TOPICS[0]!;
    const chosen = nextTopic ?? (nextMode === "english" ? pickNext(ENGLISH_TOPICS, topic) : pickNext(subj.topics, topic));
    setMode(nextMode);
    setSubjectId(subj.id);
    setTopic(chosen);
    const intro = nextMode === "english"
      ? `Let's talk! ${chosen}`
      : `Your topic from ${subj.name}: "${chosen}". Explain it in your own words as if you're teaching a classmate or answering in an interview.`;
    setTurns([{ id: `c-${Date.now()}`, role: "coach", text: intro }]);
  };

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      setListening(false);
      return;
    }
    const w = window as unknown as { SpeechRecognition?: SpeechCtor; webkitSpeechRecognition?: SpeechCtor };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) {
      toast.error("Voice input works best in Chrome or Edge. You can type your answer below.");
      return;
    }
    stopAudio();
    const rec = new Ctor();
    rec.lang = activeLang === "hinglish" ? "hi-IN" : "en-IN";
    rec.continuous = true;
    rec.interimResults = true;
    const base = draft.trim();
    rec.onresult = (e) => {
      let spoken = "";
      for (let i = 0; i < e.results.length; i++) {
        spoken += e.results[i]?.[0]?.transcript ?? "";
      }
      setDraft(base ? `${base} ${spoken.trim()}` : spoken.trim());
    };
    rec.onerror = (e) => {
      if (e.error !== "no-speech" && e.error !== "aborted") toast.error("Microphone stopped. Try again or type.");
      setListening(false);
    };
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setListening(true);
    rec.start();
  };

  const send = () => {
    const message = draft.trim();
    if (!message || pending) return;
    if (listening) { recRef.current?.stop(); setListening(false); }
    stopAudio();

    const studentTurnId = `s-${Date.now()}`;
    const history = turns.map((t) => ({ role: t.role, text: t.text }));
    setDraft("");
    setTurns((prev) => [...prev, { id: studentTurnId, role: "student", text: message }]);

    run(
      () => coachRespond({ mode, topic, subject: subject.name, lang: activeLang, voice, message, history }),
      (data) => {
        if (!data) return;
        const coachTurnId = `c-${Date.now()}`;
        setTurns((prev) => [
          ...prev.map((t) => (t.id === studentTurnId ? { ...t, feedback: { right: data.right, wrong: data.wrong, nicer: data.nicer, score: data.score } } : t)),
          { id: coachTurnId, role: "coach", text: data.reply, say: data.say },
        ]);
        if (autoSpeak) {
          void speakOut(data.say || data.reply, coachTurnId);
        }
      },
    );
  };

  return (
    <div className="space-y-6">
      {/* Mode Switcher Tabs */}
      <LayoutGroup id={tabId}>
        <div role="tablist" aria-label="Communication practice mode" className="grid gap-3 sm:grid-cols-2">
          {([
            ["english", "Fluent English Talk", "Chat freely on random topics. Get instant tips on grammar, tone, and smoother phrasing."],
            ["explain", "Explain a Core Topic", "Present a syllabus concept in English or Hindi/Hinglish. Build real explanation power."],
          ] as const).map(([id, title, sub]) => {
            const on = mode === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={on}
                onClick={() => { if (id !== mode) startFresh(id); }}
                className={cx(
                  "relative isolate rounded-2xl border p-4 text-left transition-colors sm:p-5",
                  on ? "border-brand bg-brand-soft/50 text-ink" : "border-line bg-surface text-muted hover:border-line-strong hover:text-ink",
                )}
              >
                {on && <m.span layoutId="comm-tab" aria-hidden className="absolute inset-0 -z-10 rounded-2xl ring-2 ring-brand" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
                <p className="text-lg font-semibold text-ink">{title}</p>
                <p className="mt-1 text-sm text-muted">{sub}</p>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Controls Bar: Voice, Language, Subject */}
      <Panel className="p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
            <label className="flex min-w-0 items-center gap-2 text-sm text-muted">
              <span className="shrink-0">Voice</span>
              <select value={voice} onChange={(e) => setVoice(e.target.value as Voice)} className="field min-h-10! min-w-0 flex-1 py-1.5! text-sm sm:w-auto sm:flex-none">
                {(Object.keys(VOICES) as Voice[]).map((k) => (
                  <option key={k} value={k}>{VOICES[k].name} ({VOICES[k].about})</option>
                ))}
              </select>
            </label>
            {mode === "explain" && (
              <div role="group" aria-label="Language" className="flex rounded-xl bg-sunken p-1 text-sm">
                {([["english", "English"], ["hinglish", "Hindi / Hinglish"]] as const).map(([l, label]) => (
                  <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={cx("min-h-9 flex-1 rounded-lg px-3 font-medium whitespace-nowrap transition-colors sm:flex-none", lang === l ? "bg-surface text-ink shadow-sm" : "text-muted hover:text-ink")}>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button type="button" aria-pressed={autoSpeak} onClick={() => { if (autoSpeak) stopAudio(); setAutoSpeak(!autoSpeak); }} className={cx("inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 text-sm font-medium transition-colors sm:flex-none", autoSpeak ? "border-brand/40 bg-brand-soft text-brand-strong" : "border-line text-muted hover:text-ink")}>
              <Volume className="size-4" aria-hidden />{autoSpeak ? "Voice on" : "Voice muted"}
            </button>
            <Button variant="secondary" size="sm" className="min-h-10! flex-1 sm:flex-none" onClick={() => startFresh(mode)}><RefreshCw className="size-4" aria-hidden />New topic</Button>
          </div>
        </div>

        {/* Subject pills for Explain mode */}
        {mode === "explain" && (
          <div className="-mx-4 mt-4 flex gap-1.5 overflow-x-auto border-t border-line px-4 pt-4 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
            {CORE_TOPICS.map((s) => {
              const on = s.id === subjectId;
              return (
                <button key={s.id} type="button" onClick={() => startFresh("explain", s.id)} className={cx("min-h-9 shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium whitespace-nowrap transition-colors", on ? "bg-ink text-bg" : "bg-sunken text-muted hover:text-ink")}>
                  {s.name}
                </button>
              );
            })}
          </div>
        )}

        {/* Active Topic Banner */}
        <div className="mt-4 rounded-xl bg-brand-soft/60 px-4 py-3">
          <p className="text-xs font-semibold text-brand-strong">{mode === "english" ? "Current topic" : `${subject.name} presentation topic`}</p>
          <p className="mt-0.5 text-base font-medium text-ink">{topic}</p>
        </div>
      </Panel>

      {/* Conversation & Live Coaching Feed */}
      <div className="space-y-4">
        {turns.map((t) => (
          <div key={t.id} className={cx("flex flex-col", t.role === "student" ? "items-end" : "items-start")}>
            <div className={cx("max-w-[92%] rounded-2xl px-4 py-3.5 sm:max-w-[82%]", t.role === "student" ? "bg-brand text-on-brand" : "border border-line bg-surface")}>
              <div className="flex items-start justify-between gap-3">
                <p className="whitespace-pre-line text-base leading-relaxed">{t.text}</p>
                {t.role === "coach" && (
                  <button
                    type="button"
                    aria-label={speakingId === t.id ? "Stop speaking" : "Hear aloud"}
                    onClick={() => speakingId === t.id ? stopAudio() : void speakOut(t.say || t.text, t.id)}
                    className={cx("grid size-9 shrink-0 place-items-center rounded-full transition-colors", speakingId === t.id ? "bg-brand text-on-brand" : "bg-sunken text-muted hover:text-ink")}
                  >
                    <Volume className="size-4" aria-hidden />
                  </button>
                )}
              </div>
            </div>

            {/* Coach Feedback Card right under the student's message */}
            {t.feedback && (
              <Panel className="mt-2.5 w-full max-w-[95%] space-y-3 p-4 sm:max-w-[86%] sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-1.5 text-sm font-semibold text-brand-strong"><Sparkle className="size-4" aria-hidden />Coach feedback</p>
                  {t.feedback.score !== null && (
                    <Badge tone={t.feedback.score >= 7 ? "brand" : t.feedback.score >= 5 ? "gold" : "danger"}>
                      Clarity: {t.feedback.score} / 10
                    </Badge>
                  )}
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {t.feedback.right && (
                    <div className="rounded-xl bg-brand-soft/60 p-3 text-sm">
                      <p className="flex items-center gap-1.5 font-semibold text-brand-strong"><Check className="size-4" aria-hidden />What went right</p>
                      <p className="mt-1 text-ink/90">{t.feedback.right}</p>
                    </div>
                  )}
                  {t.feedback.wrong && (
                    <div className="rounded-xl bg-warn-soft/70 p-3 text-sm">
                      <p className="flex items-center gap-1.5 font-semibold text-warn"><X className="size-4" aria-hidden />What to fix</p>
                      <p className="mt-1 text-ink/90">{t.feedback.wrong}</p>
                    </div>
                  )}
                </div>
                {t.feedback.nicer && (
                  <div className="flex items-start justify-between gap-3 rounded-xl border border-line bg-sunken/50 p-3 text-sm">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-ink">How to say it nicely</p>
                      <p className="mt-1 break-words text-ink/90">&ldquo;{t.feedback.nicer}&rdquo;</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Hear better phrasing"
                      onClick={() => void speakOut(t.feedback!.nicer, `${t.id}-nicer`, "english")}
                      className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-brand-strong hover:border-brand"
                      title="Hear how to say it"
                    >
                      <Volume className="size-4" aria-hidden />
                    </button>
                  </div>
                )}
              </Panel>
            )}
          </div>
        ))}
        {pending && <p role="status" className="text-sm text-muted">Listening and preparing feedback…</p>}
        <div ref={bottomRef} />
      </div>

      {/* Speak or Type Input Bar */}
      <Panel className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom))] z-20 p-3 shadow-sm sm:p-4 lg:bottom-4">
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); send(); }}>
          <div className="min-w-0 flex-1">
            <textarea
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
              placeholder={listening ? "Listening… speak naturally" : mode === "english" ? "Tap Speak to talk in English, or type…" : `Tap Speak to explain "${topic}" (${activeLang === "hinglish" ? "Hindi/Hinglish" : "English"}), or type…`}
              maxLength={2500}
              className="field resize-none [field-sizing:content]"
            />
          </div>
          <div className="flex items-center gap-2 sm:justify-end">
            <button
              type="button"
              onClick={toggleMic}
              aria-pressed={listening}
              className={cx(
                "inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-medium transition-colors sm:flex-none",
                listening ? "bg-danger text-white animate-pulse" : "border border-line-strong bg-surface text-ink hover:bg-sunken",
              )}
            >
              <Mic className="size-5" aria-hidden />{listening ? "Stop" : "Speak"}
            </button>
            <Button type="submit" disabled={pending || !draft.trim()} className="min-h-11 flex-1 px-5! sm:flex-none">
              <Send className="size-4" aria-hidden />Send
            </Button>
          </div>
        </form>
      </Panel>
    </div>
  );
}
