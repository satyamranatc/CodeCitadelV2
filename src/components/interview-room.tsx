"use client";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ANSWER_CHARS, LANGS, MOST_LEFT, SPEAK_SECONDS, VOICES } from "@/lib/career";
import { SILENT } from "@/lib/ear";
import { fmtClock } from "@/lib/format";
import type { Room } from "@/server/career/interviews";
import { Modal } from "./client";
import { ThemeToggle } from "./theme-toggle";
import { ChevronLeft, Mic, Video, Volume } from "./icons";
import Link from "./link";
import { useCaptions } from "./use-captions";
import { useFace } from "./use-face";
import { useCamera, useRecorder, useSpeaker } from "./use-media";
import { Button, cx, Panel } from "./ui";

const BARS = [0.35, 0.5, 0.65, 0.8, 1];
type Phase = "lobby" | "ask" | "answer" | "hearing" | "thinking" | "ending";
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

/** Asking for a face this long, and eyes on the screen this long, before saying anything. */
const FACE_HINT = 1200, FACE_PAUSE = 4000, EYES_HINT = 1800, EYES_PAUSE = 6000, MANY_PAUSE = 2500, BLUR_WAIT = 800;
const STOPS = {
  left: ["You left the interview", "It’s paused. Switching tabs or apps is counted and shown in your report."],
  face: ["We can’t see you", "It’s paused, and this is counted. Sit where the camera can see your face, then carry on."],
  eyes: ["Keep your eyes on the screen", "It’s paused, and this is counted. Look at the screen the way you would look at an interviewer."],
  many: ["Someone else is in view", "It’s paused, and this is counted. Take the interview alone, then carry on."],
  camera: ["Your camera stopped", "It’s paused. Turn the camera on again to carry on."],
  offline: ["You’re offline", "It’s paused, and nothing is lost. Carry on when your connection is back."],
} as const;
type Stop = keyof typeof STOPS;
const fresh = () => ({ left: 0, away: 0, looks: 0, seen: 0, eyes: 0, warned: 0 });

export function InterviewRoom({ initial }: { initial: Room }) {
  const router = useRouter(), [room, setRoom] = useState(initial), [phase, setPhase] = useState<Phase>("lobby"), [stuck, setStuck] = useState<Stuck>(null), [typing, setTyping] = useState(false);
  const [text, setText] = useState(""), [live, setLive] = useState(""), [ending, setEnding] = useState<number | null>(null), [stopped, setStopped] = useState<Stop | null>(null), [asking, setAsking] = useState(false), [leftTimes, setLeftTimes] = useState(initial.left), [hint, setHint] = useState("");
  const meter = useRef<HTMLSpanElement>(null), log = useRef<HTMLDivElement>(null), kept = useRef(""), said = useRef({ spoken: false, seconds: 0 }), held = useRef(false), watch = useRef(fresh()), since = useRef({ face: 0, eyes: 0, many: 0, left: 0 }), leaves = useRef(initial.left), blanks = useRef(0), previews = useRef(0), thanked = useRef(false);
  const base = `/api/career/interviews/${room.id}`, n = room.turns.length - 1, now = room.turns[n]!, urlOf = useCallback((i: number) => `${base}/voice?n=${i}`, [base]);
  const camera = useCamera(), speaker = useSpeaker(urlOf, room.lang), running = phase !== "lobby" && phase !== "ending";

  const listen = async () => { if (held.current) return; setLive(""); setPhase("answer"); await recorder.start(); captions.start(); };
  const asked = (i: number, q: Room["turns"][number]) => { setPhase("ask"); speaker.say(i, room.lang === "hinglish" ? q.say || q.question : q.question, () => { if (!typing) void listen(); else setPhase("answer"); }); };

  const hear = async (audio: Blob) => {
    const form = new FormData(); form.set("audio", audio, "answer");
    return post<{ text: string; seconds: number }>(`${base}/hear`, form, false);
  };
  const add = (more: string) => { kept.current = `${kept.current} ${more}`.trim().slice(0, ANSWER_CHARS); setText(kept.current); };
  const heard = async (audio: Blob | null) => {
    const cut = held.current; // a pause ended this recording, not the person
    captions.stop(); previews.current++; setEnding(null);
    if (!audio) {
      if (held.current) return;
      // Nothing more was said. What they had said before a pause is sent, and silence counts as "I don't know".
      return void send(kept.current);
    }
    setPhase("hearing");
    const r = await hear(audio);
    if (r.ok) { said.current = { spoken: true, seconds: said.current.seconds + r.data.seconds }; add(r.data.text); setLive(""); }
    // The browser's own words are better than losing the answer.
    else if (live) { said.current.spoken = true; add(live); setLive(""); }
    else { setPhase("answer"); return void toast.error(r.message); }
    // A cough or a chair. They get one more go before it counts as no answer.
    if (r.ok && !kept.current && !cut && !held.current && blanks.current++ < 2) { toast("I didn’t catch that. Say it again."); return void listen(); }
    if (cut || held.current) { setPhase("answer"); if (!held.current) void listen(); return; }
    void send(kept.current);
  };
  const recorder = useRecorder({
    level: (l) => { if (meter.current) meter.current.style.transform = `scaleX(${l})`; },
    done: (audio) => void heard(audio),
    ending: (ms) => setEnding(ms === null ? null : Math.max(1, Math.ceil(ms / 1000))),
    // Only at a real pause: everybody shares the few recordings a day that can be written down.
    part: (audio, paused) => { if (captions.works || !paused) return; const mine = ++previews.current; void hear(audio).then((r) => { if (r.ok && mine === previews.current) setLive(r.data.text); }); },
  });
  const captions = useCaptions(room.lang, (w) => { setLive(w); recorder.words(); });

  const finish = async () => {
    speaker.hush(); captions.stop(); recorder.finish(false); setStuck(null); setPhase("ending");
    const r = await post(`${base}/finish`, "{}");
    if (r.ok) { thanked.current = true; camera.off(); return router.replace(`/career/interview/${room.id}`); }
    toast.error(r.message); setStuck({ text: "", end: true });
  };
  const send = async (answer: string) => {
    speaker.hush(); captions.stop(); recorder.finish(false); setStuck(null); setEnding(null); setPhase("thinking");
    const w = watch.current, share = (k: number) => (w.looks >= 8 ? Math.round((k / w.looks) * 100) : null);
    const r = await post<Room>(`${base}/answer`, JSON.stringify({ n, text: answer.trim(), ...said.current, watch: { left: Math.min(200, w.left), warned: Math.min(200, w.warned), away: Math.round(w.away / 1000), seen: share(w.seen), eyes: share(w.eyes) } }));
    if (!r.ok) { toast.error(r.message); return setStuck({ text: answer, end: false }); }
    const next = r.data, q = next.turns.at(-1)!; setRoom(next); setText(""); setLive(""); kept.current = ""; said.current = { spoken: false, seconds: 0 }; watch.current = fresh(); blanks.current = 0; window.scrollTo({ top: 0 });
    if (q.answer !== null) return next.turns.length >= next.length ? finish() : setStuck({ text: answer, end: false });
    if (held.current) return setPhase("ask"); // read when they come back
    asked(next.turns.length - 1, q);
  };

  /** Leaving for any reason ends it as incomplete. A beacon still goes out while the page is closing. */
  const gone = useCallback(() => { if (thanked.current) return; thanked.current = true; navigator.sendBeacon(`${base}/leave`); }, [base]);
  const leave = () => { speaker.hush(); captions.stop(); recorder.finish(false); camera.off(); gone(); router.replace(room.turns.some((t) => t.answer !== null) ? `/career/interview/${room.id}` : "/career"); router.refresh(); };
  const pause = (why: Stop) => {
    if (!running || held.current) return;
    held.current = true; setStopped(why); setHint(""); speaker.hush(); captions.stop(); setEnding(null);
    if (why === "left") { watch.current.left++; leaves.current++; setLeftTimes(leaves.current); since.current.left = Date.now(); if (leaves.current >= MOST_LEFT) return leave(); }
    if (why === "face" || why === "eyes" || why === "many") watch.current.warned++;
    recorder.finish(true); // what they had already said still counts
  };
  const carryOn = async () => {
    if (since.current.left) { watch.current.away += Date.now() - since.current.left; since.current.left = 0; }
    if (stopped === "camera" && needsCamera && camera.state !== "on") return void camera.on();
    since.current.face = since.current.eyes = since.current.many = 0; held.current = false; setStopped(null);
    if (phase === "thinking" || phase === "hearing" || stuck) return;
    if (phase === "ask" || (!typing && !kept.current)) return asked(n, now);
    if (!typing) void listen();
  };
  const guard = useRef(pause);
  useEffect(() => { guard.current = pause; });
  useEffect(() => {
    if (!running) return;
    let blur: ReturnType<typeof setTimeout> | undefined;
    const hidden = () => { if (document.hidden) guard.current("left"); }, away = () => { clearTimeout(blur); blur = setTimeout(() => { if (!document.hasFocus()) guard.current("left"); }, BLUR_WAIT); }, back = () => clearTimeout(blur);
    const offline = () => guard.current("offline"), warn = (e: BeforeUnloadEvent) => { if (!thanked.current) e.preventDefault(); };
    document.addEventListener("visibilitychange", hidden); window.addEventListener("blur", away); window.addEventListener("focus", back); window.addEventListener("offline", offline); window.addEventListener("beforeunload", warn);
    return () => { clearTimeout(blur); document.removeEventListener("visibilitychange", hidden); window.removeEventListener("blur", away); window.removeEventListener("focus", back); window.removeEventListener("offline", offline); window.removeEventListener("beforeunload", warn); };
  }, [running]);

  /** Back stays on this page and asks first. Closing the tab, or going anywhere else, ends it. */
  useEffect(() => {
    if (!running) return;
    const stay = () => history.pushState(null, "", location.href), back = () => { if (thanked.current) return; stay(); setAsking(true); }, restored = (e: PageTransitionEvent) => { if (e.persisted) location.reload(); };
    stay();
    window.addEventListener("popstate", back); window.addEventListener("pagehide", gone); window.addEventListener("pageshow", restored);
    return () => { window.removeEventListener("popstate", back); window.removeEventListener("pagehide", gone); window.removeEventListener("pageshow", restored); };
  }, [running, gone]);
  const going = useRef(false);
  useEffect(() => { going.current = running; });
  useEffect(() => () => { if (going.current) gone(); }, [gone]);

  const { face, center } = useFace(camera.stream, (f) => {
    if (!running || held.current) return;
    const t = Date.now(), w = watch.current, at = since.current;
    w.looks++; if (f !== "none") w.seen++; if (f === "ok") w.eyes++;
    at.face = f === "none" ? at.face || t : 0; at.eyes = f === "away" ? at.eyes || t : 0; at.many = f === "many" ? at.many || t : 0;
    if (at.face && t - at.face > FACE_PAUSE) return pause("face");
    if (at.many && t - at.many > MANY_PAUSE) return pause("many");
    if (at.eyes && t - at.eyes > EYES_PAUSE) return pause("eyes");
    setHint(at.face && t - at.face > FACE_HINT ? "We can’t see your face. Move into view." : f === "many" ? "Someone else is in view. Try to be alone." : at.eyes && t - at.eyes > EYES_HINT ? "Look at the screen, as you would at the interviewer." : "");
  });
  const sawCamera = useRef(false);
  useEffect(() => { if (camera.stream) sawCamera.current = true; else if (sawCamera.current && camera.state === "off") { sawCamera.current = false; guard.current("camera"); } }, [camera.stream, camera.state]);

  const setUp = () => { void recorder.ready(); void camera.on(); };
  const join = async () => {
    const mic = await recorder.ready();
    if (!mic) setTyping(true);
    center(); held.current = false;
    // Left while an answer was being read: go on from there. The server kept it.
    if (room.waiting) return void send("");
    asked(n, now);
  };
  const type = () => { speaker.hush(); captions.stop(); recorder.finish(false); setEnding(null); setTyping(true); setPhase("answer"); if (live) add(live); setLive(""); };
  const talk = () => { speaker.hush(); kept.current = text; setTyping(false); void listen(); };
  const startOver = () => { recorder.finish(false); kept.current = ""; said.current = { spoken: false, seconds: 0 }; setText(""); setLive(""); setEnding(null); setTimeout(() => void listen(), 150); };
  const again = () => { recorder.finish(false); captions.stop(); asked(n, now); };
  useEffect(() => { const l = log.current; if (l) l.scrollTop = l.scrollHeight; }, [room.turns.length]);

  const past = room.turns.slice(0, -1), who = VOICES[room.voice].name, answered = room.turns.filter((t) => t.answer !== null).length, words = `${text} ${live}`.trim();
  const blocked = (d: string, thing: string) => (d === "blocked" ? `Your browser is blocking the ${thing}. Allow it from the icon beside the address, then try again.` : d === "missing" ? `No ${thing} was found.` : "");
  const status = stopped ? "Paused" : phase === "thinking" ? `${who} is thinking` : phase === "ending" ? "Writing your report" : phase === "ask" ? `${who} is speaking` : phase === "hearing" ? `${who} heard you` : recorder.recording ? `${who} is listening` : "Your turn";
  // No camera at all is allowed. One that is switched off is not.
  const needsCamera = camera.state !== "missing";
  const faceLine = face === "loading" ? "Getting face tracking ready" : face === "failed" ? "Face tracking isn’t available on this device. The interview works without it." : face === "on" ? "Face and eyes are tracked on this device only" : "";

  if (phase === "lobby") return (
    <div className="app min-h-dvh"><main id="main" className="mx-auto grid min-h-dvh max-w-4xl content-center gap-8 px-4 py-10 sm:px-8">
      <div><Link href="/career" className="mb-4 -ml-2 inline-flex min-h-11 items-center gap-1 pr-3 font-medium text-brand-strong"><ChevronLeft className="size-6" aria-hidden />Career</Link><h1>{room.role} interview</h1><p className="mt-1.5 text-muted">{room.focus}, {room.level} level in {LANGS[room.lang].name}, {room.length} questions with {who}.{answered > 0 && ` You have answered ${answered}.`}</p></div>
      <Panel className="grid grid-cols-1 overflow-hidden md:grid-cols-2">
        <div className="relative grid aspect-video place-items-center bg-sunken md:aspect-auto md:min-h-72">{camera.stream ? <Mirror stream={camera.stream} className="absolute inset-0 size-full" /> : <div className="p-6 text-center"><Video className="mx-auto size-10 text-muted" aria-hidden /><p className="mt-2 text-muted">{blocked(camera.state, "camera") || "Your camera is off"}</p></div>}</div>
        <div className="flex flex-col gap-4 p-6 sm:p-7">
          <Button variant="secondary" onClick={setUp} disabled={(camera.state === "on" && recorder.state === "on") || camera.state === "asking" || recorder.state === "asking"}><Video aria-hidden />{camera.state === "on" && recorder.state === "on" ? "Camera and microphone are ready" : "Set up camera and microphone"}</Button>
          {(["microphone", "camera"] as const).map((k) => { const why = blocked(k === "camera" ? camera.state : recorder.state, k); return why && <p key={k} role="alert" className="text-sm text-danger">{why}</p>; })}
          <ul className="flex-1 space-y-2.5 text-sm text-muted">
            <li><span className="font-medium text-ink">Just talk.</span> {who} asks, then listens. When you stop for about three seconds, your answer is sent by itself. After {SILENT.end} seconds of silence it moves on.</li>
            <li><span className="font-medium text-ink">Stay on this page.</span> Closing the tab or going back ends it as incomplete. So does switching to another tab or app {MOST_LEFT} times.</li>
            <li><span className="font-medium text-ink">Look at the screen.</span> It pauses if you look away, leave the picture or aren&rsquo;t alone. This is worked out on your device. No picture is sent or saved, only how much of the time you looked.</li>
            <li>Your voice is turned into text and the recording isn&rsquo;t kept. In some browsers the live words come from the browser&rsquo;s own speech service.</li>
          </ul>
          {faceLine && <p aria-live="polite" className="text-sm text-muted">{faceLine}</p>}
          {needsCamera && camera.state !== "on" && <p className="text-sm text-muted">Turn on your camera to start.</p>}
          <Button disabled={needsCamera && camera.state !== "on"} onClick={() => void join()}>{answered ? "Continue the interview" : "Start the interview"}</Button>
        </div>
      </Panel>
    </main></div>
  );

  return (
    <div className="app flex min-h-dvh flex-col lg:h-dvh">
      <header className="sticky top-0 z-20 shrink-0 border-b border-line bg-surface pt-[env(safe-area-inset-top)]">
        <div className="flex min-h-16 items-center gap-3 px-3 sm:px-5">
          <button type="button" onClick={() => setAsking(true)} className="-ml-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-sunken hover:text-ink"><ChevronLeft className="size-6" aria-hidden /><span className="sr-only">Leave the interview</span></button>
          <div className="min-w-0 flex-1 leading-tight"><h1 className="truncate text-base!">{room.role}</h1><p className="num text-sm text-muted">Question {n + 1} of {room.length}</p></div>
          <div aria-hidden className="flex w-56 gap-1 max-md:hidden">{Array.from({ length: room.length }, (_, i) => <span key={i} className={cx("h-1.5 flex-1 rounded-full transition-colors", i < answered ? "bg-brand" : i === n ? "bg-brand-pale" : "bg-line")} />)}</div>
          <ThemeToggle className="size-11! max-sm:hidden" />
          <Modal title="End the interview?" open={asking} onOpenChange={setAsking} trigger={<Button size="sm" variant="danger" disabled={phase === "thinking" || phase === "hearing" || phase === "ending"}>End</Button>}>{(close) => <><p className="text-muted">{answered ? `It will be marked incomplete, because you answered ${answered} of ${room.length}. Your report will cover what you said.` : "It will be marked incomplete, and there’s no report because you haven’t answered yet."} You can&rsquo;t come back to it.</p><div className="mt-6 flex justify-end gap-2"><Button variant="secondary" onClick={close}>Keep going</Button>{answered ? <Button variant="danger" onClick={() => { close(); void finish(); }}>End and see report</Button> : <Button variant="danger" onClick={leave}>Leave</Button>}</div></>}</Modal>
        </div>
      </header>
      <main id="main" className="mx-auto w-full max-w-[96rem] flex-1 gap-4 p-3 max-lg:space-y-3 sm:p-4 lg:grid lg:min-h-0 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <div className="flex flex-col gap-3 lg:min-h-0 lg:gap-4">
          <section aria-label="Interviewer" className="flex flex-col justify-center rounded-2xl border border-line bg-surface p-5 sm:p-10 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl">
              <div className="mb-5 flex items-end gap-4 sm:mb-6"><Steps talking={speaker.speaking || phase === "thinking" || phase === "ending"} className="h-9 sm:h-12" /><p aria-live="polite" className="flex items-center gap-2 leading-tight text-muted">{status}</p></div>
              {phase === "ending" ? <p className="text-xl sm:text-2xl">That was the last one. Your report is on its way.</p> : <>{now.followUp && <p className="mb-1.5 text-sm font-medium text-brand-strong">Follow-up</p>}<h2 key={n} className="question text-xl! leading-snug! font-medium! sm:text-[1.75rem]!" style={{ "--way": 1 } as React.CSSProperties}>{now.question}</h2></>}
              {phase === "answer" && !words && <Button size="sm" variant="quiet" className="mt-5 -ml-3" onClick={again}><Volume aria-hidden />Say it again</Button>}
            </div>
          </section>
          <section aria-label="Your answer" className="flex min-h-48 shrink-0 flex-col justify-center rounded-2xl border border-line bg-surface p-4 sm:p-5">
            {stuck ? <div role="alert" className="flex flex-wrap items-center justify-between gap-4 py-3"><p><span className="font-semibold">That didn&rsquo;t go through.</span><span className="block text-muted">Nothing you said is lost.</span></p><Button onClick={() => void (stuck.end ? finish() : send(stuck.text))}>Try again</Button></div>
              : typing && (phase === "answer" || phase === "ask") ? <form onSubmit={(e) => { e.preventDefault(); if (text.trim()) void send(text); }}>
                <textarea autoFocus className="field max-h-56 min-h-24 resize-none [field-sizing:content]" rows={3} maxLength={ANSWER_CHARS} aria-label="Your answer" placeholder="Type your answer" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); if (text.trim()) void send(text); } }} />
                <div className="mt-3 flex flex-wrap items-center gap-2"><Button type="submit" disabled={!text.trim()}>Send answer</Button><Button type="button" variant="secondary" onClick={talk}><Mic aria-hidden />Speak instead</Button><Button type="button" variant="quiet" className="sm:ml-auto" disabled={Boolean(text.trim())} onClick={() => void send("")}>I don&rsquo;t know</Button></div>
                {blocked(recorder.state, "microphone") && <p role="alert" className="mt-2 text-sm text-danger">{blocked(recorder.state, "microphone")}</p>}
              </form>
              : <div className="flex flex-1 flex-col gap-4">
                <p aria-live="off" className={cx("min-h-16 max-h-44 flex-1 overflow-y-auto text-lg leading-relaxed whitespace-pre-wrap", !words && "text-muted")}>{words || (phase === "ask" ? `${who} is asking. It’s your turn right after.` : phase === "answer" && recorder.recording ? "Go ahead, I’m listening. Your words show up here." : phase === "answer" ? "Press Start speaking when you’re ready." : "")}</p>
                <div className="flex items-center gap-3"><span className="h-2 min-w-16 flex-1 overflow-hidden rounded-full bg-line"><span ref={meter} className="block h-full origin-left rounded-full bg-brand" style={{ transform: "scaleX(0)" }} /></span><span aria-live="polite" className="text-sm font-medium">{phase === "answer" && recorder.recording && !words && recorder.seconds >= SILENT.hint ? `I can’t hear you. Moving on in ${Math.max(0, SILENT.end - recorder.seconds)}.` : ending !== null ? `Sending in ${ending}. Keep talking to add more.` : phase === "hearing" ? "Got it" : recorder.recording && recorder.seconds > SPEAK_SECONDS - 30 ? <span className="num">{fmtClock((SPEAK_SECONDS - recorder.seconds) * 1000)} left</span> : ""}</span></div>
                <div className="flex flex-wrap items-center gap-2">
                  {phase === "answer" && !recorder.recording && <Button onClick={() => void listen()}><Mic aria-hidden />Start speaking</Button>}
                  {recorder.recording && words && <><Button onClick={() => recorder.finish()}>Send now</Button><Button variant="secondary" onClick={startOver}>Start over</Button></>}
                  {phase === "ask" && <Button variant="secondary" onClick={() => { speaker.hush(); void listen(); }}><Mic aria-hidden />Answer now</Button>}
                  {(phase === "answer" || phase === "ask") && <Button variant="quiet" className="sm:ml-auto" onClick={type}>Type instead</Button>}
                  {phase === "answer" && !words && <Button variant="quiet" onClick={() => void send("")}>I don&rsquo;t know</Button>}
                </div>
              </div>}
          </section>
        </div>
        <aside className="flex flex-col gap-3 lg:min-h-0 lg:gap-4">
          <div className={cx("relative grid shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-sunken lg:aspect-[4/3]", camera.stream && "max-lg:aspect-video")}>{camera.stream ? <><Mirror stream={camera.stream} className="absolute inset-0 size-full" />{hint && <p role="status" className="absolute inset-x-3 top-3 rounded-xl bg-warn-soft px-3.5 py-2.5 text-sm font-medium text-warn">{hint}</p>}<span className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-surface/90 px-3 py-1.5 text-sm"><span aria-hidden className={cx("size-2 rounded-full", face === "on" && !hint ? "bg-brand" : hint ? "bg-gold-mark" : "bg-line-strong")} />{face === "on" ? (hint ? "Check your view" : "Looking good") : face === "loading" ? "Getting ready" : "No tracking"}</span></> : <div className="flex w-full items-center justify-between gap-4 p-4 lg:flex-col lg:justify-center"><p className="text-sm text-muted">{blocked(camera.state, "camera") || "Your camera is off"}</p><Button size="sm" variant="secondary" disabled={camera.state === "asking"} onClick={() => void camera.on()}><Video aria-hidden />Turn on</Button></div>}</div>
          <section aria-label="So far" className="flex flex-col lg:min-h-0 lg:flex-1 overflow-hidden rounded-2xl border border-line bg-surface"><h2 className="border-b border-line px-5 py-3.5 text-base!">So far</h2><div ref={log} tabIndex={0} className="space-y-5 p-5 lg:min-h-0 lg:flex-1 lg:overflow-y-auto">{past.length ? past.map((t, i) => <div key={i}><p className="text-sm text-muted">{t.question}</p><p className="mt-1 whitespace-pre-wrap">{t.answer || "I don’t know."}</p></div>) : <p className="text-muted">Your questions and answers collect here.</p>}</div></section>
        </aside>
      </main>
      <Modal title={stopped ? STOPS[stopped][0] : ""} open={Boolean(stopped)} onOpenChange={(o) => { if (!o) void carryOn(); }}>
        {stopped && <><p>{STOPS[stopped][1]}{stopped === "left" && ` That was ${leftTimes} of ${MOST_LEFT}. At ${MOST_LEFT} the interview ends as incomplete.`}</p><p className="mt-3 text-muted">{words ? "What you had already said is kept. Go on from there." : "The question will be read again."}</p><div className="mt-6 flex flex-wrap justify-end gap-2">{stopped === "camera" && needsCamera && camera.state !== "on" ? <Button onClick={() => void camera.on()}><Video aria-hidden />Turn camera on</Button> : <Button onClick={() => void carryOn()}>Carry on</Button>}</div></>}
      </Modal>
    </div>
  );
}
