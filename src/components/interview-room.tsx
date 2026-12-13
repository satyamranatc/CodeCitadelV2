"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ANSWER_CHARS, SPEAK_SECONDS, VOICES } from "@/lib/career";
import { fmtClock } from "@/lib/format";
import type { Room } from "@/server/career/interviews";
import { Modal, ThemeToggle } from "./client";
import { ChevronLeft, Mic, Video, Volume, X } from "./icons";
import Link from "./link";
import { useCamera, useRecorder, useSpeaker } from "./use-media";
import { Button, cx, LiveDot, Panel } from "./ui";

const BARS = [0.35, 0.5, 0.65, 0.8, 1];
type Phase = "lobby" | "answer" | "hearing" | "thinking" | "ending";
/** What to send again if the AI was busy or the connection dropped. */
type Stuck = { text: string; end: boolean } | null;

async function post<T>(url: string, body: BodyInit, json = true) {
  const r = await fetch(url, { method: "POST", body, ...(json && { headers: { "Content-Type": "application/json" } }) }).catch(() => null), data = (await r?.json().catch(() => null)) as (T & { message?: string }) | null;
  return r?.ok && data ? { ok: true as const, data } : { ok: false as const, message: data?.message ?? "Couldn't reach the server. Check your connection." };
}

/** The interviewer, drawn as the citadel's steps. They rise and fall while a question is being read. */
const Steps = ({ talking, className }: { talking: boolean; className?: string }) => <span aria-hidden className={cx("flex items-end gap-1.5", className)}>{BARS.map((h, i) => <span key={h} className={cx("w-3 origin-bottom rounded-t-sm transition-colors", talking ? "talk bg-brand" : "bg-brand-pale")} style={{ height: `${h * 100}%`, animationDelay: `${i * 110}ms` }} />)}</span>;

function Mirror({ stream, className }: { stream: MediaStream; className?: string }) {
  const video = useRef<HTMLVideoElement>(null);
  useEffect(() => { if (video.current) video.current.srcObject = stream; }, [stream]);
  return <video ref={video} autoPlay muted playsInline aria-label="Your camera" className={cx("-scale-x-100 bg-sunken object-cover", className)} />;
}

export function InterviewRoom({ initial }: { initial: Room }) {
  const router = useRouter(), [room, setRoom] = useState(initial), [phase, setPhase] = useState<Phase>("lobby"), [stuck, setStuck] = useState<Stuck>(null), [sound, setSound] = useState(true);
  const [text, setText] = useState(""), [said, setSaid] = useState({ spoken: false, seconds: 0 }), meter = useRef<HTMLSpanElement>(null), box = useRef<HTMLTextAreaElement>(null), log = useRef<HTMLDivElement>(null);
  const base = `/api/career/interviews/${room.id}`, n = room.turns.length - 1, now = room.turns[n]!, urlOf = useCallback((i: number) => `${base}/voice?n=${i}`, [base]);
  const camera = useCamera(), speaker = useSpeaker(urlOf);

  const hear = async (audio: Blob) => {
    setPhase("hearing");
    const form = new FormData(); form.set("audio", audio, "answer");
    const r = await post<{ text: string; seconds: number }>(`${base}/hear`, form, false);
    setPhase("answer");
    if (!r.ok) return void toast.error(r.message);
    setSaid((s) => ({ spoken: true, seconds: s.seconds + r.data.seconds }));
    setText((t) => `${t.trim()}${t.trim() ? " " : ""}${r.data.text}`.slice(0, ANSWER_CHARS));
    requestAnimationFrame(() => box.current?.focus());
  };
  const recorder = useRecorder((l) => { if (meter.current) meter.current.style.transform = `scaleX(${l})`; }, (audio) => void hear(audio));

  const finish = async () => {
    speaker.hush(); recorder.finish(false); setStuck(null); setPhase("ending");
    const r = await post(`${base}/finish`, "{}");
    if (r.ok) { camera.off(); return router.replace(`/career/interview/${room.id}`); }
    toast.error(r.message); setStuck({ text: "", end: true });
  };
  const send = async (answer: string) => {
    speaker.hush(); setStuck(null); setPhase("thinking");
    const r = await post<Room>(`${base}/answer`, JSON.stringify({ n, text: answer.trim(), ...said }));
    if (!r.ok) { toast.error(r.message); return setStuck({ text: answer, end: false }); }
    const next = r.data; setRoom(next); setText(""); window.scrollTo({ top: 0 }); setSaid({ spoken: false, seconds: 0 });
    if (next.turns.at(-1)!.answer !== null) return next.turns.length >= next.length ? finish() : setStuck({ text: answer, end: false });
    setPhase("answer");
    if (sound) speaker.say(next.turns.length - 1, next.turns.at(-1)!.question);
  };
  const join = () => {
    // Left while an answer was being read: go on from there. The server kept it.
    if (room.waiting) return void send("");
    setPhase("answer");
    if (sound) speaker.say(n, now.question);
  };
  const speakUp = () => { speaker.hush(); void recorder.start(); };
  useEffect(() => { const l = log.current; if (l) l.scrollTop = l.scrollHeight; }, [room.turns.length]);

  const past = room.turns.slice(0, -1), who = VOICES[room.voice].name, answered = room.turns.filter((t) => t.answer !== null).length;
  const blocked = (d: string, thing: string) => (d === "blocked" ? `Your browser is blocking the ${thing}. Allow it from the icon beside the address, then try again.` : d === "missing" ? `No ${thing} was found.` : "");
  const status = phase === "thinking" ? `${who} is thinking` : phase === "ending" ? "Writing your report" : speaker.speaking ? `${who} is speaking` : recorder.recording ? `${who} is listening` : "Your turn";

  if (phase === "lobby") return (
    <div className="app min-h-dvh"><main id="main" className="mx-auto grid min-h-dvh max-w-4xl content-center gap-8 px-4 py-10 sm:px-8">
      <div><Link href="/career" className="mb-4 -ml-2 inline-flex min-h-11 items-center gap-1 pr-3 font-medium text-brand-strong"><ChevronLeft className="size-6" aria-hidden />Career</Link><h1>{room.role} interview</h1><p className="mt-1.5 text-muted">{room.focus}, {room.length} questions with {who}.{answered > 0 && ` You have answered ${answered}.`}</p></div>
      <Panel className="grid overflow-hidden md:grid-cols-2">
        <div className="relative grid aspect-video place-items-center bg-sunken md:aspect-auto md:min-h-72">{camera.stream ? <Mirror stream={camera.stream} className="absolute inset-0 size-full" /> : <div className="p-6 text-center"><Video className="mx-auto size-10 text-muted" aria-hidden /><p className="mt-2 text-muted">{blocked(camera.state, "camera") || "Your camera is off"}</p></div>}</div>
        <div className="flex flex-col gap-4 p-6 sm:p-7">
          <div className="space-y-2"><Button variant="secondary" className="w-full justify-start!" onClick={() => (camera.state === "on" ? camera.off() : void camera.on())} disabled={camera.state === "asking"}><Video aria-hidden />{camera.state === "on" ? "Turn camera off" : "Turn camera on"}</Button><Button variant="secondary" className="w-full justify-start!" onClick={() => void recorder.ready()} disabled={recorder.state === "on" || recorder.state === "asking"}><Mic aria-hidden />{recorder.state === "on" ? "Microphone is ready" : "Set up microphone"}</Button><Button variant="secondary" className="w-full justify-start!" aria-pressed={sound} onClick={() => setSound(!sound)}><Volume aria-hidden />{sound ? "Questions are read aloud" : "Questions are only shown"}</Button></div>
          {blocked(recorder.state, "microphone") && <p role="alert" className="text-danger">{blocked(recorder.state, "microphone")}</p>}
          <p className="flex-1 text-sm text-muted">The camera is only a mirror, to practise how you look. The picture never leaves this device and isn&rsquo;t part of your score. When you speak, your words are turned into text and the recording isn&rsquo;t kept. You can always type instead.</p>
          <Button onClick={join}>{answered ? "Continue the interview" : "Start the interview"}</Button>
        </div>
      </Panel>
    </main></div>
  );

  return (
    <div className="app flex min-h-dvh flex-col lg:h-dvh">
      <header className="sticky top-0 z-20 shrink-0 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex min-h-16 items-center gap-3 px-3 sm:px-5">
          <Link href="/career" title="Leave. You can come back and continue." className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><ChevronLeft className="size-6" aria-hidden /><span className="sr-only">Leave for now</span></Link>
          <div className="min-w-0 flex-1 leading-tight"><h1 className="truncate text-base!">{room.role}</h1><p className="num text-sm text-muted">Question {n + 1} of {room.length}</p></div>
          <div aria-hidden className="flex w-56 gap-1 max-md:hidden">{Array.from({ length: room.length }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors", i < answered ? "bg-brand" : i === n ? "bg-brand-pale" : "bg-line")} />)}</div>
          <ThemeToggle className="size-11! max-sm:hidden" />
          <Modal title="End the interview?" trigger={<Button size="sm" variant="danger" disabled={phase === "thinking" || phase === "ending"}>End</Button>}>{(close) => <><p className="text-muted">{answered ? `Your report will cover the ${answered === 1 ? "answer" : `${answered} answers`} you gave.` : "Answer at least one question to get a report. If you leave now, you can come back and continue."}</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Keep going</Button>{answered ? <Button variant="danger" onClick={() => { close(); void finish(); }}>End and see report</Button> : <Button variant="danger" onClick={() => { speaker.hush(); router.push("/career"); }}>Leave for now</Button>}</div></>}</Modal>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[96rem] flex-1 gap-4 p-3 max-lg:space-y-3 sm:p-4 lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-3 lg:min-h-0 lg:gap-4">
          <section aria-label="Interviewer" className="flex flex-col justify-center rounded-2xl border border-line bg-surface p-5 sm:p-10 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl">
              <div className="mb-5 flex items-end gap-4 sm:mb-6"><Steps talking={speaker.speaking || phase === "thinking" || phase === "ending"} className="h-9 sm:h-12" /><p aria-live="polite" className="flex items-center gap-2 leading-tight text-muted">{status}</p></div>
              {phase === "ending" ? <p className="text-xl sm:text-2xl">That was the last one. Your report is on its way.</p> : <>{now.followUp && <p className="mb-1.5 text-sm font-medium text-brand-strong">Follow-up</p>}<h2 key={n} className="question text-xl! leading-snug! font-medium! sm:text-[1.75rem]!" style={{ "--way": 1 } as React.CSSProperties}>{now.question}</h2></>}
              {phase === "answer" && <Button size="sm" variant="quiet" className="mt-5 -ml-3" onClick={() => (speaker.speaking ? speaker.hush() : speaker.say(n, now.question))}><Volume aria-hidden />{speaker.speaking ? "Stop reading" : "Say it again"}</Button>}
            </div>
          </section>
          <section aria-label="Your answer" className="flex min-h-48 shrink-0 flex-col justify-center rounded-2xl border border-line bg-surface p-4 sm:p-5">
            {stuck ? <div role="alert" className="flex flex-wrap items-center justify-between gap-4 py-3"><p><span className="font-semibold">That didn&rsquo;t go through.</span><span className="block text-muted">Nothing you said is lost.</span></p><Button onClick={() => void (stuck.end ? finish() : send(stuck.text))}>Try again</Button></div>
              : recorder.recording ? <div className="flex flex-wrap items-center gap-x-5 gap-y-4 py-3"><p className="flex items-center gap-2.5 font-medium text-danger"><LiveDot /><span className="num">{fmtClock(recorder.seconds * 1000)}</span><span className="text-sm font-normal text-muted">of {fmtClock(SPEAK_SECONDS * 1000)}</span></p><span className="h-2.5 min-w-24 flex-1 overflow-hidden rounded-full bg-line"><span ref={meter} className="block h-full origin-left rounded-full bg-brand" style={{ transform: "scaleX(0)" }} /></span><div className="flex gap-2"><Button variant="secondary" onClick={() => recorder.finish(false)}><X aria-hidden />Discard</Button><Button onClick={() => recorder.finish()}>Done speaking</Button></div></div>
              : <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) void send(text); }}>
                <textarea ref={box} className="field max-h-56 min-h-24 resize-none [field-sizing:content]" rows={3} maxLength={ANSWER_CHARS} disabled={phase !== "answer"} aria-label="Your answer" placeholder={phase === "hearing" ? "Turning your answer into text" : phase === "answer" ? "Speak your answer, or type it here" : ""} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (text.trim()) void send(text); } }} />
                <div className="mt-3 flex flex-wrap items-center gap-2"><Button variant={text.trim() ? "secondary" : "primary"} disabled={phase !== "answer"} onClick={speakUp}><Mic aria-hidden />{text.trim() ? "Add more by speaking" : "Speak my answer"}</Button><Button type="submit" variant={text.trim() ? "primary" : "secondary"} disabled={phase !== "answer" || !text.trim()}>Send answer</Button><Button variant="quiet" className="sm:ml-auto" disabled={phase !== "answer" || Boolean(text.trim())} onClick={() => void send("")}>I don&rsquo;t know</Button></div>
                {blocked(recorder.state, "microphone") ? <p role="alert" className="mt-2 text-sm text-danger">{blocked(recorder.state, "microphone")}</p> : said.spoken && text && <p className="mt-2 text-sm text-muted">Fix any words it misheard, then send.</p>}
              </form>}
          </section>
        </div>
        <aside className="flex flex-col gap-3 lg:min-h-0 lg:gap-4">
          <div className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-sunken lg:aspect-[4/3]", camera.stream && "max-lg:aspect-video")}>{camera.stream ? <><Mirror stream={camera.stream} className="absolute inset-0 size-full" /><Button size="sm" variant="secondary" className="absolute right-3 bottom-3" onClick={camera.off}>Turn off</Button></> : <div className="flex w-full items-center justify-between gap-4 p-4 lg:flex-col lg:justify-center"><p className="text-sm text-muted">{blocked(camera.state, "camera") || "Your camera is off"}</p><Button size="sm" variant="secondary" disabled={camera.state === "asking"} onClick={() => void camera.on()}><Video aria-hidden />Turn on</Button></div>}</div>
          <section aria-label="So far" className="flex flex-col lg:min-h-0 lg:flex-1 overflow-hidden rounded-2xl border border-line bg-surface"><h2 className="border-b border-line px-5 py-3.5 text-base!">So far</h2><div ref={log} tabIndex={0} className="space-y-5 p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">{past.length ? past.map((t, i) => <div key={i}><p className="text-sm text-muted">{t.question}</p><p className="mt-1 whitespace-pre-wrap">{t.answer || "I don’t know."}</p></div>) : <p className="text-muted">Your questions and answers collect here.</p>}</div></section>
        </aside>
      </main>
    </div>
  );
}
