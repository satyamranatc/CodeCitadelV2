"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Lang } from "@/lib/career";
import { COMPANION_MODES, COMPANION_TOPICS, helloFor, recentTurns, type CompanionMode, type CompanionReply, type CompanionTurn } from "@/lib/companion";
import { isPinching, makeHold, makeNod, onScreen, type Dot, type Sight } from "@/lib/sight";
import { AethriaMascot } from "./aethria-mascot";
import type { Room, Seen } from "./aethria-room";
import type { SightEngine, SightState } from "./aethria-sight";
import { chime, setSound, soundOn, watchSound } from "./chime";
import { CARD, FingerCard, Play, PLAYS, useSight, type PlayName } from "./companion-play";
import { ArrowLeft, ArrowRight, Camera, ImagePlus, Keyboard, Mic, RefreshCw, Send, Smile, Volume, VolumeOff, X } from "./icons";
import Link from "./link";
import { Button, cx } from "./ui";
import { useAethriaVoice } from "./use-aethria-voice";
import { useCaptions } from "./use-captions";
import { useRecorder } from "./use-media";

const FIRST: Seen = { way: "studio", phase: "stage", line: "", tall: "", away: 0, lost: false };
const PILL = "pointer-events-auto rounded-full border border-line bg-surface/90 text-ink shadow-sm backdrop-blur-md transition-[background-color,scale] duration-150 hover:bg-surface active:scale-95";
const ROUND = `${PILL} grid size-12 shrink-0 place-items-center [&_svg]:size-5`, WORDED = `${PILL} inline-flex min-h-12 items-center gap-2 px-4 font-medium whitespace-nowrap [&_svg]:size-5`;
type Phase = "speaking" | "listening" | "thinking" | "resting";
type View = "front" | "back" | "none";

/** What a hand sign does while they talk. Everything else is left alone, so a hand that only rests is never an order. */
const SIGNS: Record<string, string> = { Open_Palm: "Hold it to stop Aethria", Thumb_Up: "Yes", Thumb_Down: "No", Victory: "Peace", ILoveYou: "Love you too" };
const SIGN_MS = 800;

/** Reads an answer that comes line by line. Every line is told as it arrives, and the last one is given back. */
async function lines(r: Response | null, told: (l: { heard?: string }) => void) {
  const reader = r?.body?.pipeThrough(new TextDecoderStream()).getReader(); if (!reader) return null; let kept = "", last: object | null = null;
  const take = (text: string) => { if (!text.trim()) return; last = JSON.parse(text) as object; told(last); };
  for (;;) { const { done, value } = await reader.read(); if (done) break; kept += value; const parts = kept.split("\n"); kept = parts.pop()!; parts.forEach(take); } take(kept); return last;
}

/** Aethria in person: it stands beside you in your camera's picture, listens, answers out loud, sees your hands and plays. Shown inside the app, over the menu. */
export function Companion({ firstName, brain, topic: given }: { firstName: string; brain: boolean; topic: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null), overlay = useRef<HTMLDivElement>(null), pad = useRef<HTMLDivElement>(null), bubble = useRef<HTMLParagraphElement>(null), tips = useRef(new Map<string, { x: number; y: number }>()), holding = useRef(false), room = useRef<Room | null>(null);
  const [seen, setSeen] = useState(FIRST), [ready, setReady] = useState(false), [flat, setFlat] = useState(false), [inside, setInside] = useState(false), [opening, setOpening] = useState(false), [note, setNote] = useState("");
  const [mode, setMode] = useState<CompanionMode>(given ? "teach" : "talk"), [topic, setTopic] = useState(given), [lang, setLang] = useState<Lang>("english");
  const [phase, setPhase] = useState<Phase>("resting"), [said, setSaid] = useState(""), [reply, setReply] = useState<CompanionReply | null>(null), [why, setWhy] = useState(""), [typing, setTyping] = useState(false), [draft, setDraft] = useState("");
  const [menu, setMenu] = useState(false), [play, setPlay] = useState<PlayName | null>(null), [framing, setFraming] = useState(false), [sight, setSight] = useState<SightEngine | null>(null), [eyes, setEyes] = useState<SightState>("loading"), [sign, setSign] = useState(""), [tour, setTour] = useState<"" | "soon" | "on">(""), [halo, setHalo] = useState(false);
  const sound = useSyncExternalStore(watchSound, soundOn, () => true), mic = useRef<HTMLSpanElement>(null);
  // What the callbacks of the microphone, the voice and the camera need long after they were made. A new `round` makes every older one stale.
  const now = useRef({ round: 0, turns: [] as CompanionTurn[], greeted: false, typing: false, again: "" }), api = useRef({ greet: () => {}, stopTalking: () => {}, sign: (_: Sight, __: number) => {} });

  useEffect(() => {
    let over = false, made: Room | null = null;
    import("./aethria-room").then(({ openRoom }) => {
      if (over) return;
      made = room.current = openRoom({ canvas: canvas.current!, video: video.current!, overlay: overlay.current!, pad: pad.current!, bubble: bubble.current!, gentle: matchMedia("(prefers-reduced-motion: reduce)").matches, tell: setSeen, onLost: () => setFlat(true), high: true }); setReady(true);
    }).catch((e) => { console.error("[aethria]", e); if (!over) setFlat(true); });
    return () => { over = true; made?.dispose(); room.current = null; };
  }, []);
  useEffect(() => () => sight?.close(), [sight]);

  /* ---- Talking. It speaks, then listens, then thinks, and round again until something stops it. ---- */
  const voice = useAethriaVoice((n) => room.current?.voice(n)), { hush, say, wake } = voice;
  const recorder = useRecorder({ patience: mode === "talk" ? 1600 : 2200, level: (n) => { if (mic.current) mic.current.style.transform = `scale(${(1 + n * 0.7).toFixed(2)})`; }, done: (audio) => { captions.stop(); if (audio) void ask({ audio }); else rest("Tap the microphone when you want to talk."); } }), { finish } = recorder;
  const captions = useCaptions(lang, setSaid), { stop: noCaptions } = captions;
  const cut = useCallback(() => { now.current.round++; finish(false); noCaptions(); hush(); return now.current.round; }, [finish, noCaptions, hush]);
  const rest = (words = "") => { cut(); setPhase("resting"); setWhy(words); setSaid(""); room.current?.poise("rest"); };
  async function speak(words: string, then: "listen" | "rest" = "listen") {
    const round = cut(); setPhase("speaking"); setWhy(""); room.current?.poise("talk");
    const heard = await say(words); if (!heard || now.current.round !== round) return;
    if (then === "listen" && !now.current.typing) void listen(); else rest();
  }
  async function listen() {
    const round = cut(); setSaid(""); setWhy("");
    if (!brain) return rest("Aethria can’t talk yet, because the AI isn’t switched on. The games work.");
    const ok = Boolean(window.MediaRecorder && navigator.mediaDevices) && (await recorder.ready()); if (now.current.round !== round) return;
    if (!ok) { now.current.typing = true; setTyping(true); return rest("The microphone is blocked. Allow it in your browser, or type here."); }
    setPhase("listening"); room.current?.poise("listen"); void recorder.start(); captions.start();
  }
  interface Ask { audio?: Blob; text?: string; photo?: Blob; kind?: "photo" | "drawing" }
  async function ask({ audio, text = "", photo, kind = "photo" }: Ask) {
    const round = cut(), n = now.current; setPhase("thinking"); setWhy(""); if (text) setSaid(text); room.current?.poise("think");
    const form = new FormData(); form.set("ask", JSON.stringify({ mode, topic: mode === "talk" ? "" : topic.trim(), lang, text, kind, history: recentTurns(n.turns) })); if (audio) form.set("audio", audio); if (photo) form.set("photo", photo, "photo.jpg");
    const r = await fetch("/api/aethria/talk", { method: "POST", body: form }).catch(() => null);
    // What was heard comes first, so they see at once that they were understood.
    const got = (await lines(r, (l) => { if (n.round === round && typeof l.heard === "string" && l.heard) setSaid(l.heard); }).catch(() => null)) as (CompanionReply & { message?: string }) | null;
    if (n.round !== round) return;
    if (!r?.ok || !got?.reply) return rest(got?.message ?? "Couldn’t reach the server. Check your connection, then try again.");
    n.turns = [...n.turns, { who: "you" as const, text: got.heard || (kind === "drawing" ? "(shows you a drawing)" : "(shows you something)") }, { who: "aethria" as const, text: got.check ? `${got.reply} ${got.check.question}` : got.reply }].slice(-20);
    n.again = got.say; setSaid(got.heard); setReply(got); if (got.act !== "none") room.current?.act(got.act);
    await speak(got.check ? `${got.say} ${got.check.question}` : got.say);
  }
  const hello = () => {
    now.current.greeted = true; const h = helloFor(mode, lang, firstName, topic.trim() || "programming"); now.current.turns = [{ who: "aethria", text: h.show }]; now.current.again = h.say;
    setReply({ heard: "", reply: h.show, say: h.say, act: "none", board: null, check: null, read: [] }); void speak(h.say);
  };
  /** An answer on its fingers or by nodding counts like a spoken one. */
  const picked = (i: number) => { const c = reply?.check; if (!c) return; const ok = i === c.right; room.current?.act(ok ? "star" : "curious"); void ask({ text: `My answer is: ${c.options[i]}. ${ok ? "That was the right one." : `The right one was: ${c.options[c.right]}.`}` }); };

  /* ---- The camera ---- */
  async function open(view: View) {
    const r = room.current; if (opening || (!r && view !== "none")) return;
    wake(); setNote(""); setOpening(true); if (inside) rest();
    try {
      if (seen.way !== "studio") { setSight(null); await r?.leave(); }
      if (view === "front") await r!.enterMirror();
      else if (view === "back") {
        // Real AR measures the room, but keeps the camera's picture to itself, so hands can't be seen there.
        const xr = navigator.xr && (await navigator.xr.isSessionSupported("immersive-ar").catch(() => false)) && (await r!.enterXR().then(() => true, (e) => { if ((e as DOMException).name === "NotAllowedError") throw e; return false; }));
        if (xr) { begin(); return; } await r!.enterCamera();
      }
      if (view !== "none") { setEyes("loading"); const { openSight } = await import("./aethria-sight"); if (room.current && video.current) setSight(openSight(video.current, setEyes)); }
      begin();
    } catch (e) {
      const name = (e as DOMException).name; setNote(name === "NotAllowedError" ? "The camera is blocked. Allow it for this site in your browser’s settings, then try again. You can also talk without it." : name === "NotFoundError" || name === "OverconstrainedError" ? "We can’t find a camera here. You can still talk without it." : "The camera didn’t open. Close other apps that use it, then try again.");
      if (inside) setWhy("The camera didn’t open. You can still talk.");
    } finally { setOpening(false); }
  }
  const begin = () => { if (!inside) now.current.greeted = false; setInside(true); };
  // It greets once it stands there, whichever way it came.
  const here = seen.phase === "here" || seen.way === "studio";
  useEffect(() => { if (!inside || !here || now.current.greeted) return; const t = setTimeout(() => api.current.greet(), seen.way === "studio" ? 200 : 1500); return () => clearTimeout(t); }, [inside, here, seen.way]);
  const leave = useCallback(() => { cut(); setSight(null); room.current?.poise("rest"); room.current?.copy(null); room.current?.leave(); now.current.greeted = false; now.current.turns = []; setInside(false); setPlay(null); setMenu(false); setFraming(false); setReply(null); setSaid(""); setWhy(""); setPhase("resting"); setTour(""); setHalo(false); room.current?.wear(false); }, [cut]);
  useEffect(() => {
    if (!inside) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") leave(); }, hidden = () => { if (document.hidden) api.current.stopTalking(); };
    addEventListener("keydown", key); document.addEventListener("visibilitychange", hidden); return () => { removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hidden); };
  }, [inside, leave]);
  useEffect(() => () => { cut(); }, [cut]);

  /* ---- What it sees ---- */
  const mirrored = seen.way === "mirror";
  useEffect(() => { if (!sight) return; if (play === "copy") sight.want("body", "face"); else if (tour) sight.want("man", "face"); else if (mirrored) sight.want("hands", "face"); else sight.want("hands"); }, [sight, play, mirrored, tour]);
  useEffect(() => { if (!sight || !mirrored) return; const t = setTimeout(() => sight.fetch("man"), 4000); return () => clearTimeout(t); }, [sight, mirrored]);
  const at = (d: Dot) => { const v = video.current, c = canvas.current; return v?.videoWidth && c ? onScreen(d, { w: v.videoWidth, h: v.videoHeight }, { w: c.clientWidth, h: c.clientHeight }, mirrored) : { x: 0, y: 0 }; };
  const hold = useRef(makeHold<string>(SIGN_MS)), nod = useRef(makeNod());
  const signs = (s: Sight, t: number) => {
    const question = Boolean(reply?.check), free = !play && !framing && !menu && !typing, asked = /\?\s*$/.test(reply?.reply ?? "") && !question && (phase === "listening" || phase === "resting");
    // While there is a question, fingers are the answer to it and nothing else.
    const g = !free || question ? null : s.hands.map((h) => h.gesture).find((x) => SIGNS[x] && (x !== "Open_Palm" || phase === "speaking")) ?? null, h = hold.current(g, t);
    if ((h.done ? "" : h.value ?? "") !== sign) setSign(h.done ? "" : h.value ?? "");
    const answer = (words: string) => { chime("pop"); void ask({ text: words }); };
    if (h.done && h.value) {
      if (h.value === "Open_Palm") { chime("mend"); void listen(); }
      else if (h.value === "Thumb_Up") { if (asked) answer("Yes."); else room.current?.act("star"); }
      else if (h.value === "Thumb_Down") { if (asked) answer("No."); else room.current?.act("curious"); }
      else room.current?.act(h.value === "Victory" ? "wink" : "hug");
      return;
    }
    const n = mirrored && s.face ? nod.current(s.face.yaw, s.face.pitch, t) : null; if (n && free && asked && phase === "listening") answer(n === "yes" ? "Yes." : "No.");
  };
  useEffect(() => { api.current = { greet: hello, stopTalking: () => rest(), sign: signs }; });
  /** Light falls from every fingertip that is out, so the hand is plainly seen. */
  const trail = (s: Sight) => { const was = tips.current, now2 = new Map<string, { x: number; y: number }>(); s.hands.forEach((h, k) => { if (h.fingers === 0) return; for (const i of [8, 12, 16, 20]) { if (h.fingers === 1 && i !== 8) continue; const p = at(h.dots[i]!), key = `${k}-${i}`, last = was.get(key); now2.set(key, p); if (last && Math.hypot(p.x - last.x, p.y - last.y) < 260) room.current?.trace(last, p); } }); tips.current = now2; };
  const lost = useRef(0);
  /** Thumb and finger together on Aethria picks it up. */
  const pick = (s: Sight, t: number) => { const h = !play && !framing && !menu ? s.hands.find((x) => isPinching(x.dots, s.aspect, holding.current)) : null; if (h) { const a = at(h.dots[4]!), b = at(h.dots[8]!); holding.current = Boolean(room.current?.pinch({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })); lost.current = t; } else if (holding.current && t - lost.current > 220) { holding.current = false; room.current?.pinch(null); } };
  useSight(sight, (s, t) => {
    if (mirrored) { const f = s.face, c = f && at(f), top = f && at(f.top), l = f && at(f.left), r = f && at(f.right); room.current?.see(c && top && l && r ? { x: c.x, y: c.y, top, wide: Math.hypot(l.x - r.x, l.y - r.y), roll: Math.atan2(top.x - c.x, c.y - top.y), smile: f.smile } : null); }
    if (play !== "draw") trail(s); if (mirrored) pick(s, t); if (!holding.current) api.current.sign(s, t);
  });

  /** Only the picture taken with this button leaves the device, and only to be read once. */
  const showIt = () => { const v = video.current; if (!v?.videoWidth) return; const k = Math.min(1, 1100 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas"); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); chime("pop"); setFraming(false); c.toBlob((b) => { if (b) void ask({ photo: b, text: "Look at this. Can you help me with it?" }); }, "image/jpeg", 0.82); };
  const keepPhoto = () => { chime("wink"); room.current?.photo()?.toBlob(async (b) => {
    if (!b) return; const file = new File([b], "me-and-aethria.jpg", { type: "image/jpeg" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file] }).catch(() => {}); return; }
    const url = URL.createObjectURL(b), a = document.createElement("a"); a.href = url; a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, "image/jpeg", 0.9); };
  const start = (p: PlayName) => { rest(); setMenu(false); setReply(null); setPlay(p); };
  const shutPlay = () => { setPlay(null); };
  /** Behind them, or round them. It needs their outline first, and begins the moment that is there. */
  const travel = (name: "peek" | "circle") => {
    rest(); setMenu(false); if (!sight) return; setTour("soon"); let begun = false; const over = () => { sight.outline(null); setTour(""); };
    // A slow phone may still be fetching the model. Only once it can look does it count as not finding anybody.
    const stop = (words: string) => { if (begun) return; begun = true; over(); setWhy(words); }; let giveUp = setTimeout(() => stop("That took too long to get ready. Check your connection, then try again."), 25_000), looked = false;
    sight.outline((m) => {
      if (!looked) { looked = true; clearTimeout(giveUp); giveUp = setTimeout(() => stop("I can’t see you well enough for that. Come into the middle of the picture, with some light on your face."), 6000); }
      room.current?.man(m.data, m.w, m.h); if (!begun && room.current?.tour(name, over)) { begun = true; clearTimeout(giveUp); setTour("on"); }
    });
  };
  const canSee = Boolean(sight), camera = seen.way !== "studio", needsFloor = seen.phase === "search" || seen.phase === "aim";
  const guide = seen.lost ? "Hold on. Move your phone slowly, so it finds its place again." : seen.phase === "search" ? (seen.way === "xr" ? "Point your phone at the floor and move it slowly." : "Point your phone at the floor, a few steps away.") : seen.phase === "aim" ? "Tap to let Aethria in." : seen.tall || (tour === "soon" ? "Look at the camera, and stay in the picture." : sign ? SIGNS[sign] : camera && canSee && eyes === "loading" ? "Aethria is opening its eyes" : camera && canSee && eyes === "failed" ? "Aethria can’t see your hands on this device. Talking works as usual." : "");
  const status = phase === "speaking" ? "Aethria is talking" : phase === "thinking" ? "Aethria is thinking" : phase === "listening" ? "Go on, I’m listening" : typing ? "" : "Tap to talk";

  return (
    <section data-talk data-aethria-room aria-label="Aethria" className="fixed inset-0 z-[35] overflow-hidden overscroll-none bg-bg select-none">
      <video ref={video} playsInline muted aria-hidden className={cx("absolute inset-0 size-full object-cover transition-opacity duration-700", mirrored && "-scale-x-100", mirrored || seen.way === "camera" ? "opacity-100" : "opacity-0")} />
      <canvas ref={canvas} aria-hidden className={cx("absolute inset-0 size-full transition-opacity duration-700", ready && !flat ? "opacity-100" : "opacity-0")} />
      <div ref={overlay} className="absolute inset-0">
        <div ref={pad} data-pad className="absolute inset-0 touch-none" />
        <p ref={bubble} role="status" className="pointer-events-none absolute top-0 left-0 w-max max-w-[min(17rem,80vw)] rounded-2xl border border-line bg-surface px-4 py-2.5 text-center text-ink opacity-0 shadow-sm transition-opacity duration-200" />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] pt-[calc(1rem+env(safe-area-inset-top))]">
          {inside ? <button type="button" aria-label="Say goodbye" title="Say goodbye" onClick={leave} className={ROUND}><X /></button> : <Link href="/dashboard" aria-label="Back to CodeCitadel" className={ROUND}><ArrowLeft /></Link>}
          <div className="flex gap-2">
            {inside && !needsFloor && (camera ? <button type="button" disabled={opening} onClick={() => void open(mirrored ? "back" : "front")} className={cx(WORDED, mirrored && "lg:hidden")}><RefreshCw />{mirrored ? "Show my room" : "Show me"}</button> : <button type="button" disabled={opening || flat} onClick={() => void open("front")} className={WORDED}><Camera />Open camera</button>)}
            {inside && camera && seen.way !== "xr" && !needsFloor && <button type="button" aria-label="Take a photo together" title="Take a photo together" onClick={keepPhoto} className={ROUND}><Camera /></button>}
            <button type="button" aria-label="Sound effects" aria-pressed={sound} onClick={() => setSound(!sound)} className={ROUND}>{sound ? <Volume /> : <VolumeOff />}</button>
          </div>
        </div>

        {inside && guide && <p key={guide} role="status" className="pointer-events-none absolute top-[calc(5rem+env(safe-area-inset-top))] left-1/2 w-max max-w-[88vw] -translate-x-1/2 overflow-hidden rounded-full border border-line bg-surface/90 px-5 py-2.5 text-center font-medium text-ink shadow-sm">{sign && !needsFloor && <span aria-hidden style={{ animationDuration: `${SIGN_MS}ms` }} className="absolute inset-0 origin-left animate-[held_linear_both] bg-brand-soft" />}<span className="relative">{guide}</span></p>}
        {inside && seen.away !== 0 && <button type="button" onClick={() => room.current?.comeHere()} className={cx(WORDED, "absolute top-1/2 -translate-y-1/2", seen.away < 0 ? "left-4" : "right-4")}>{seen.away < 0 && <ArrowLeft />}Call Aethria{seen.away > 0 && <ArrowRight />}</button>}

        {inside && !needsFloor && <div className="pointer-events-none absolute inset-x-0 bottom-0 flex max-h-[62%] flex-col items-center gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:inset-y-0 lg:right-auto lg:max-h-none lg:w-[28rem] lg:justify-end lg:pt-24 lg:pb-8 lg:pl-8 short:max-h-none short:w-1/2">
          {play ? <Play key={play} name={play} sight={sight} room={room} at={at} tell={(w) => void speak(w, "rest")} close={shutPlay} show={(b) => { setPlay(null); void ask({ photo: b, kind: "drawing", text: "I drew this. Can you guess what it is?" }); }} />
            : framing ? <section className={CARD}><h2 className="text-lg!">Show Aethria something</h2><p className="mt-1 text-muted">Hold your notebook, code or diagram up to the camera, with good light. This one picture goes to our AI to be read, and isn’t kept.</p><div className="mt-4 flex gap-2"><Button onClick={showIt}>Take the picture</Button><Button variant="quiet" onClick={() => setFraming(false)}>Cancel</Button></div></section>
            : menu ? <section className={cx(CARD, "min-h-0 overflow-y-auto")}><div className="flex items-center justify-between"><h2 className="text-lg!">Do something together</h2><button type="button" aria-label="Close" onClick={() => setMenu(false)} className="-mr-1 grid size-11 place-items-center rounded-full text-muted hover:bg-sunken"><X className="size-5" /></button></div>
              <ul className="mt-2 grid gap-1">{mirrored && canSee && <><li><Choice title="Hide behind me" about="Look over your own shoulder" onClick={() => travel("peek")} /></li><li><Choice title="Fly around me" about="All the way round, twice" onClick={() => travel("circle")} /></li><li><Choice title={halo ? "Give the halo back" : "Let me wear your halo"} about="It stays on when you move" onClick={() => { setMenu(false); setHalo(!halo); room.current?.wear(!halo); }} /></li></>}{PLAYS.map((p) => <li key={p.name}><Choice title={p.title} about={p.about} onClick={() => start(p.name)} /></li>)}{(["dance", "sing"] as const).map((a) => <li key={a}><Choice title={a === "dance" ? "Dance" : "Sing"} about={a === "dance" ? "Aethria shows you its best move" : "A very short concert"} onClick={() => { rest(); setMenu(false); room.current?.ask(a); }} /></li>)}</ul></section>
            : <div aria-live="polite" className="flex min-h-0 w-full flex-col gap-2 overflow-y-auto [scrollbar-width:none]">
              {reply?.check && phase !== "thinking" ? <FingerCard key={reply.check.question} check={reply.check} sight={sight} onPick={picked} head={<p className="mb-3 text-muted">{reply.reply}</p>} />
                : (reply || said || why) && <section className={CARD}>
                  {said && <p className="text-sm text-muted"><span className="font-medium">You: </span>{said}</p>}
                  {why && said ? <p role="alert" className="mt-2">{why}</p> : phase === "thinking" ? <p className="mt-2 flex h-6 items-center gap-1.5" role="status"><span className="sr-only">Aethria is thinking</span>{[0, 1, 2].map((i) => <span key={i} aria-hidden style={{ animationDelay: `${i * 0.2}s` }} className="size-2 animate-[pulse-dot_1.2s_infinite] rounded-full bg-brand" />)}</p> : reply && <p className={cx("text-lg leading-relaxed text-pretty select-text", said && "mt-2")}>{reply.reply}</p>}
                  {why && !said && <p role="alert" className={cx("text-muted", reply && "mt-2")}>{why}</p>}
                  {reply?.board && phase !== "thinking" && <div className="mt-3 rounded-2xl bg-sunken p-4 select-text"><p className="font-semibold">{reply.board.title}</p>{reply.board.points.length > 0 && <ul className="mt-1.5 list-disc space-y-1 pl-5">{reply.board.points.map((p, i) => <li key={i}>{p}</li>)}</ul>}{reply.board.code && <pre className="mt-2 overflow-x-auto text-sm leading-relaxed"><code>{reply.board.code}</code></pre>}</div>}
                  {reply && reply.read.length > 0 && phase !== "thinking" && <p className="mt-3 flex flex-wrap gap-x-4 text-sm"><span className="py-2 text-muted">Read more in Notes:</span>{reply.read.map((c) => <a key={c.path} href={`/notes/${c.path}`} target="_blank" rel="noopener" className="py-2 font-medium text-brand-strong underline underline-offset-4">{c.title}</a>)}</p>}
                </section>}
            </div>}

          {!play && !framing && !menu && (typing ? <form className="pointer-events-auto flex w-full items-center gap-2" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (!t || phase === "thinking") return; wake(); setDraft(""); void ask({ text: t }); }}>
            <button type="button" aria-label="Speak instead" title="Speak instead" onClick={() => { now.current.typing = false; setTyping(false); void listen(); }} className={ROUND}><Mic /></button>
            <button type="button" aria-label="Play and more" title="Play and more" onClick={() => { rest(); setMenu(true); }} className={ROUND}><Smile /></button>
            <input autoFocus aria-label="Say something to Aethria" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder="Type to Aethria" enterKeyHint="send" className="field min-h-12! flex-1 rounded-full! px-5!" />
            <Button type="submit" aria-label="Send" disabled={!draft.trim() || phase === "thinking"} className="size-12 shrink-0 rounded-full! px-0!"><Send className="size-5!" aria-hidden /></Button>
          </form> : <div className="flex w-full flex-col items-center gap-2">
            <div className="flex items-center gap-3">
              <button type="button" aria-label="Play and more" title="Play and more" onClick={() => { rest(); setMenu(true); }} className={ROUND}><Smile /></button>
              <span className="relative grid place-items-center"><span ref={mic} aria-hidden className={cx("absolute inset-0 rounded-full bg-brand-pale transition-transform duration-75", phase !== "listening" && "opacity-0")} />
                <button type="button" aria-label={phase === "listening" ? "I have finished" : phase === "speaking" ? "Stop Aethria and talk" : "Talk"} disabled={phase === "thinking"} onClick={() => { wake(); if (phase === "listening") finish(); else void listen(); }} className="pointer-events-auto relative grid size-16 place-items-center rounded-full bg-brand text-on-brand shadow-sm transition-[background-color,scale] duration-150 hover:bg-brand-strong active:scale-95 disabled:opacity-60">{phase === "listening" ? <span aria-hidden className="size-5 rounded-sm bg-current" /> : <Mic className="size-7" aria-hidden />}</button></span>
              {canSee && <button type="button" aria-label="Show Aethria something" title="Show Aethria something" onClick={() => { rest(); setFraming(true); }} className={ROUND}><ImagePlus /></button>}
              <button type="button" aria-label="Type instead" title="Type instead" onClick={() => { now.current.typing = true; setTyping(true); rest(); }} className={ROUND}><Keyboard /></button>
            </div>
            <p role="status" className="rounded-full bg-surface/90 px-3 py-0.5 text-sm font-medium">{status}</p>
          </div>)}
        </div>}

        {!inside && <Door {...{ flat, note, opening, ready, brain, mode, setMode, topic, setTopic, lang, setLang }} open={(v) => void open(v)} />}
      </div>
    </section>
  );
}
const Choice = ({ title, about, onClick }: { title: string; about: string; onClick: () => void }) => <button type="button" onClick={onClick} className="flex min-h-14 w-full flex-col justify-center rounded-xl px-3 py-2 text-left hover:bg-sunken"><span className="font-medium">{title}</span><span className="text-sm text-muted">{about}</span></button>;

interface DoorProps { flat: boolean; note: string; opening: boolean; ready: boolean; brain: boolean; mode: CompanionMode; setMode: (m: CompanionMode) => void; topic: string; setTopic: (t: string) => void; lang: Lang; setLang: (l: Lang) => void; open: (v: View) => void }
/** Before the camera opens: what to do together, and in which language. */
function Door({ flat, note, opening, ready, brain, mode, setMode, topic, setTopic, lang, setLang, open }: DoorProps) {
  const pick = (on: boolean) => cx("min-h-11 rounded-full border px-4 font-medium transition-colors", on ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface hover:border-line-strong"), needs = COMPANION_MODES[mode].topic, missing = needs && !topic.trim();
  const Set = ({ label, children }: { label: string; children: ReactNode }) => <div role="group" aria-label={label} className="flex flex-wrap gap-2">{children}</div>;
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-0 max-h-[60%] overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:pointer-events-none lg:rounded-none lg:border-0 lg:bg-transparent lg:inset-y-0 lg:right-auto lg:flex lg:max-h-none lg:w-[52%] lg:items-center lg:py-24 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] short:inset-y-0 short:right-auto short:max-h-none short:w-1/2 short:pt-20">
      <div className="pointer-events-auto mx-auto w-full max-w-lg lg:mx-0">
        {flat && <AethriaMascot stage className="mb-4 w-32" />}
        <h1 className="text-[1.65rem] leading-[1.1] tracking-[-0.02em] sm:text-4xl lg:text-5xl">Aethria is here for you</h1>
        <p className="mt-2 text-muted sm:text-lg lg:mt-4">Open your camera and it stands beside you. Talk to it, show it your fingers, or let it teach you something.</p>
        {!brain && <p role="alert" className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-warn">Talking isn’t switched on yet, because the admin needs to add a Groq key. The games work.</p>}
        <div className="mt-5 space-y-3">
          {Set({ label: "What to do", children: (Object.keys(COMPANION_MODES) as CompanionMode[]).map((m) => <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={pick(mode === m)}>{COMPANION_MODES[m].name}</button>) })}
          <p className="text-muted">{COMPANION_MODES[mode].about}</p>
          {needs && <><input aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={80} placeholder="Any topic, such as SQL joins" className="field min-h-12!" />
            <ul aria-label="Topics to try" className="flex gap-2 overflow-x-auto [scrollbar-width:none]">{COMPANION_TOPICS.map((t) => <li key={t}><button type="button" onClick={() => setTopic(t)} className="min-h-11 rounded-full bg-sunken px-4 text-sm whitespace-nowrap hover:bg-brand-soft">{t}</button></li>)}</ul></>}
          {Set({ label: "Language", children: (["english", "hinglish"] as const).map((l) => <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={pick(lang === l)}>{l === "english" ? "English" : "Hinglish"}</button>) })}
        </div>
        {note && <p role="alert" className="mt-4 rounded-xl bg-warn-soft px-4 py-3 text-warn">{note}</p>}
        <div className="mt-5 flex flex-wrap gap-2">{!flat && <Button disabled={!ready || opening || missing} onClick={() => open("front")} className="min-h-13! px-6! text-lg max-sm:w-full"><Camera className="size-5!" aria-hidden />{opening ? "Opening the camera" : "Open the camera"}</Button>}<Button variant={flat ? "primary" : "secondary"} disabled={opening || missing} onClick={() => open("none")} className="min-h-13! px-6! text-lg max-sm:w-full">Without a camera</Button></div>
        <p className="mt-4 text-sm text-muted">Your camera’s picture stays on this device. Aethria is an AI and can be wrong, so check what matters. What you say is turned into text to answer you, and isn’t saved.</p>
      </div>
    </div>
  );
}
