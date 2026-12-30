"use client";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import type { Lang } from "@/lib/career";
import { sceneFor, showAt, toldIn, unfold, type Beat, type Lesson, type MapNode } from "@/lib/board";
import type { Classroom } from "@/lib/classroom";
import { ASK_CHARS, COMPANION_MODES, COMPANION_TOPICS, helloFor, recentTurns, SCENE_CHARS, TURN_CHARS, type CompanionMode, type CompanionReply, type CompanionTurn } from "@/lib/companion";
import { QUIET, SILENT } from "@/lib/ear";
import type { Sign } from "@/lib/hands";
import { labOf, lessonOfLab } from "@/lib/lab";
import { goesOn, isPlain, orderIn, type Order } from "@/lib/orders";
import { makeHold, makeNod, onScreen, type Dot, type Sight } from "@/lib/sight";
import type { ThingName } from "@/lib/things";
import { AethriaMascot } from "./aethria-mascot";
import type { LabModel } from "./aethria-lab";
import type { Room, Seen } from "./aethria-room";
import type { SightEngine, SightState } from "./aethria-sight";
import { chime, setSound, soundOn, watchSound } from "./chime";
import { BoardKeys, CompanionBoard } from "./companion-board";
import { Play, Playground, PLAYS, type PlayName } from "./companion-games";
import { CARD, FingerCard, useRoom, useSight } from "./companion-play";
import { useAir } from "./use-air";
import { ArrowLeft, ArrowRight, Camera, ImagePlus, Keyboard, Mic, RefreshCw, Send, Smile, Volume, VolumeOff, X } from "./icons";
import Link from "./link";
import { Button, cx } from "./ui";
import { useAethriaVoice } from "./use-aethria-voice";
import { useAwake, useKeys } from "./use-phone";
import { useHearing, writeDown, type Said } from "./use-hearing";

const FIRST: Seen = { way: "studio", phase: "stage", line: "", tall: "", away: 0, lost: false };
const PILL = "pointer-events-auto rounded-full border border-line bg-surface/90 text-ink shadow-sm transition-[background-color,scale] duration-150 hover:bg-surface active:scale-95";
const ROUND = `${PILL} grid size-12 shrink-0 place-items-center [&_svg]:size-5`, WORDED = `${PILL} inline-flex min-h-12 items-center gap-2 px-4 font-medium whitespace-nowrap [&_svg]:size-5`;
type Phase = "speaking" | "listening" | "thinking" | "resting";
type View = "front" | "back" | "none";

/** What a hand sign does while they talk. Everything else is left alone, so a hand that only rests is never an order. */
const SIGNS: Partial<Record<Sign, string>> = { open: "Hold it to stop Aethria", up: "Yes", down: "No", peace: "Peace", love: "Love you too" };
const SIGN_MS = 620;

/** A long line in pieces that can be read while they are heard. */
function captionsOf(text: string): string[] {
  const out: string[] = []; for (const s of text.match(/[^.!?।]+(?:[.!?।]+(?=\s|$)|[.!?।]+|$)/g) ?? [text]) { const t = s.trim(), last = out.at(-1); if (!t) continue;
    // A very long sentence is cut at a comma, near its middle.
    if (t.length > 130) { const cuts = [...t.matchAll(/[,:;] /g)].map((m) => m.index + 1), at = cuts.sort((a, b) => Math.abs(a - t.length / 2) - Math.abs(b - t.length / 2))[0]; if (at && at > 30 && t.length - at > 30) { out.push(t.slice(0, at), t.slice(at).trim()); continue; } }
    if (last && (last.length < 34 || last.length + t.length < 96)) out[out.length - 1] = `${last} ${t}`; else out.push(t); } return out;
}
/** Reads an answer that comes line by line. Every line is told as it arrives, and the last one is given back. */
async function lines(r: Response | null, told: (l: { heard?: string }) => void) {
  const reader = r?.body?.pipeThrough(new TextDecoderStream()).getReader(); if (!reader) return null; let kept = "", last: object | null = null;
  const take = (text: string) => { if (!text.trim()) return; last = JSON.parse(text) as object; told(last); };
  for (;;) { const { done, value } = await reader.read(); if (done) break; kept += value; const parts = kept.split("\n"); kept = parts.pop()!; parts.forEach(take); } take(kept); return last;
}

/** Aethria in person: it stands beside you in your camera's picture, listens, answers out loud, sees your hands and plays. Shown inside the app, over the menu. */
export function Companion({ firstName, brain, topic: given }: { firstName: string; brain: boolean; topic: string }) {
  const canvas = useRef<HTMLCanvasElement>(null), video = useRef<HTMLVideoElement>(null), overlay = useRef<HTMLDivElement>(null), pad = useRef<HTMLDivElement>(null), bubble = useRef<HTMLParagraphElement>(null), dwell = useRef<HTMLDivElement>(null), edge = useRef<HTMLDivElement>(null), rings = useRef<HTMLDivElement>(null), room = useRef<Room | null>(null);
  const [seen, setSeen] = useState(FIRST), [anew, setAnew] = useState(0), [ready, setReady] = useState(false), [flat, setFlat] = useState(false), [inside, setInside] = useState(false), [opening, setOpening] = useState(false), [note, setNote] = useState("");
  const [mode, setMode] = useState<CompanionMode>(given ? "teach" : "talk"), [topic, setTopic] = useState(given), [lang, setLang] = useState<Lang>("english");
  const [phase, setPhase] = useState<Phase>("resting"), [said, setSaid] = useState(""), [reply, setReply] = useState<CompanionReply | null>(null), [why, setWhy] = useState(""), [typing, setTyping] = useState(false), [draft, setDraft] = useState("");
  const [menu, setMenu] = useState(false), [play, setPlay] = useState<PlayName | null>(null), [framing, setFraming] = useState(false), [sight, setSight] = useState<SightEngine | null>(null), [eyes, setEyes] = useState<SightState>("loading"), [sign, setSign] = useState<Sign | "">(""), [tour, setTour] = useState<"" | "soon" | "on">(""), [halo, setHalo] = useState(false);
  // The board: a lesson, the beat it is at, what is written under it, and where everything stands. `stack` has the lessons that a question interrupted.
  const [lesson, setLesson] = useState<Lesson | null>(null), [beat, setBeat] = useState(0), [playing, setPlaying] = useState(false), [ended, setEnded] = useState(false), [caption, setCaption] = useState(""), [laid, setLaid] = useState<Classroom | null>(null), [stack, setStack] = useState<{ lesson: Lesson; beat: number }[]>([]), targetRef = useRef<(() => { x: number; y: number } | null) | null>(null), labRef = useRef<LabModel | null>(null);
  const [subject, setSubject] = useState<string>(), [wanted, setWanted] = useState<{ things: ThingName[]; thrown: boolean; at: number } | null>(null);
  const sound = useSyncExternalStore(watchSound, soundOn, () => true), mic = useRef<HTMLSpanElement>(null);
  // What the callbacks of the microphone, the voice and the camera need long after they were made. A new `round` makes every older one stale.
  const now = useRef({ round: 0, turns: [] as CompanionTurn[], greeted: false, typing: false, again: "", blanks: 0 }), api = useRef({ greet: () => {}, stopTalking: () => {}, sign: (_: Sight, __: number) => {}, key: (_: KeyboardEvent) => {}, again: () => {} });

  useEffect(() => {
    let over = false, made: Room | null = null;
    import("./aethria-room").then(({ openRoom }) => {
      if (over) return;
      made = room.current = openRoom({ canvas: canvas.current!, video: video.current!, overlay: overlay.current!, pad: pad.current!, bubble: bubble.current!, rings: rings.current, gentle: matchMedia("(prefers-reduced-motion: reduce)").matches, tell: setSeen, onLost: () => setFlat(true), onBack: () => { setReady(false); setAnew((n) => n + 1); }, high: true }); setReady(true); setFlat(false); api.current.again();
    }).catch((e) => { console.error("[aethria]", e); if (!over) setFlat(true); });
    return () => { over = true; made?.dispose(); room.current = null; };
    // A phone may throw the drawing away while another app is open. Then the room is made once more.
  }, [anew]);
  useAwake(inside); useKeys(overlay);
  useEffect(() => () => sight?.close(), [sight]);

  /** What was said and shown so far. A follow-up question is answered from this. */
  const remember = (who: CompanionTurn["who"], text: string) => { now.current.turns = [...now.current.turns, { who, text }].slice(-30); };

  /* ---- Talking. It speaks, then listens, then thinks, and round again until something stops it. ---- */
  const voice = useAethriaVoice((n) => room.current?.voice(n)), { hush, say, wake } = voice;
  const hearing = useHearing({
    // A chat moves on sooner. An answer to a question needs time to think, as in the interview.
    lang, patience: mode === "talk" ? 2200 : QUIET.end, write: (audio) => writeDown("/api/aethria/hear", audio, { lang, topic: mode === "talk" ? "" : topic.trim() }),
    level: (n) => { if (mic.current) mic.current.style.transform = `scale(${(1 + n * 0.7).toFixed(2)})`; },
    words: (t) => { setWhy(""); setSaid(t); if (lesson) setCaption(t); }, done: (s) => void spoken(s),
  }), { finish, drop } = hearing;
  const cut = useCallback(() => { now.current.round++; drop(); hush(); return now.current.round; }, [drop, hush]);
  const rest = (words = "") => { cut(); setPhase("resting"); setWhy(words); setSaid(""); if (lesson && words) setCaption(words); room.current?.poise("rest"); };
  async function speak(words: string, then: "listen" | "rest" = "listen") {
    const round = cut(); setPhase("speaking"); setWhy(""); room.current?.poise("talk");
    const heard = await say(words); if (!heard || now.current.round !== round) return;
    if (then === "listen" && !now.current.typing) void listen(); else rest();
  }
  async function listen(hint = "") {
    const round = cut(); setSaid(""); setWhy(hint); setPlaying(false);
    if (!brain) return rest("Aethria can’t talk yet, because the AI isn’t switched on. The games and the board work.");
    const ok = Boolean(window.MediaRecorder && navigator.mediaDevices) && (await hearing.ready()); if (now.current.round !== round) return;
    if (!ok) { now.current.typing = true; setTyping(true); return rest("The microphone is blocked. Allow it in your browser, or type here."); }
    setPhase("listening"); room.current?.poise("listen"); if (lesson) setCaption(hint || "Go on, I’m listening."); void hearing.start();
  }
  /** They have finished. A plain order is followed at once, and everything else is answered from what Whisper wrote down. */
  async function spoken(s: Said | null) {
    if (!s) return rest("Tap the microphone when you want to talk.");
    const o = orderIn(s.guess); if (o && isPlain(o)) return follow(o, s.guess);
    const round = now.current.round; setPhase("thinking"); room.current?.poise("think");
    const early = await s.early; if (now.current.round !== round) return;
    if (early && !early.text && !early.message) return missed();
    if (early?.text) void ask({ text: early.text.slice(0, ASK_CHARS), spoken: true }); else void ask({ audio: s.audio, text: s.guess.slice(0, ASK_CHARS) });
  }
  /** A cough or a chair. It listens again by itself, but not for ever. */
  const missed = () => { if (now.current.blanks++ < 2) void listen("I didn’t catch that. Say it once more."); else { now.current.blanks = 0; rest("I can’t hear you well. Come closer to the microphone, then tap it."); } };

  /* ---- Teaching at the board ---- */
  /** Says one beat after the other, until something stops it. Our own lessons use the browser's voice, so a long one costs nothing. */
  async function tellFrom(l: Lesson, from: number) {
    const round = cut(), stale = () => now.current.round !== round; setWhy(""); setSaid(""); setEnded(false); setPlaying(true); setPhase("speaking");
    for (let n = from; n < l.beats.length; n++) {
      const b = l.beats[n]!, ours = l.from !== null; setBeat(n); room.current?.poise(b.quick ? "rest" : "talk");
      if (b.quick) { setCaption(b.say); await new Promise((r) => setTimeout(r, 850)); if (stale()) return; continue; }
      for (const part of ours && !b.text ? captionsOf(b.say) : [b.say]) { setCaption(b.text ?? part); if (part && !(await say(part, ours))) return; if (stale()) return; }
      if (n + 1 < l.beats.length) { await new Promise((r) => setTimeout(r, 380)); if (stale()) return; }
    }
    setEnded(true); setPlaying(false); setPhase("resting"); room.current?.poise("rest"); room.current?.act("star"); if (l.check) { setCaption("One question, so that it stays."); }
  }
  /** Puts a lesson on the board. With `keep`, the one that was there waits underneath. */
  function openLesson(l: Lesson, { keep = false, from = 0 } = {}) {
    if (l.from) remember("you", `(opens the lesson "${l.title}")`); if (l.beats.length > 1) remember("aethria", toldIn(l, TURN_CHARS));
    rest(); setMenu(false); setPlay(null); setFraming(false); setReply(null); if (innerWidth < 900) setTyping(false); setStack((s) => (keep && lesson ? [...s, { lesson, beat }].slice(-4) : keep ? s : [])); const full = unfold(l); setLesson(full); setEnded(false);
    const pad = edge.current ? getComputedStyle(edge.current) : null; room.current?.person.edges({ head: 12 + (parseFloat(pad?.paddingTop ?? "") || 0), foot: 80 + (parseFloat(pad?.paddingBottom ?? "") || 0) }); if (!laid) room.current?.teach(setLaid); void tellFrom(full, from);
  }
  const closeLesson = () => { rest(); setTyping(now.current.typing); setLesson(null); setLaid(null); setPlaying(false); setEnded(false); setStack([]); setCaption(""); room.current?.show(null); room.current?.teach(null); };
  const backLesson = () => { const last = stack.at(-1); if (!last) return; setStack(stack.slice(0, -1)); setLesson(last.lesson); void tellFrom(last.lesson, last.beat); };
  const goBeat = (n: number) => { if (lesson) void tellFrom(lesson, Math.min(lesson.beats.length - 1, Math.max(0, n))); }, pause = () => { cut(); setPlaying(false); setPhase("resting"); room.current?.poise("rest"); };
  /** Somebody touched a part or asked in between: say that, and wait. */
  const aside = async (text: string) => { const round = cut(); setPlaying(false); setPhase("speaking"); setCaption(text); room.current?.poise("talk"); const heard = await say(text, true); if (heard && now.current.round === round) { setPhase("resting"); room.current?.poise("rest"); } };
  const fetchLesson = (query: string) => fetch(`/api/aethria/lesson?${query}`).then((r) => (r.ok ? r.json() : null), () => null).then((j: { lesson?: Lesson | null } | null) => j?.lesson ?? null);
  /** Our own notes, algorithms and models first. Only what we don't have is left to the AI. */
  async function teach(about: string, said = `Explain ${about} to me on the board.`) {
    const round = cut(); setPhase("thinking"); room.current?.poise("think"); if (lesson) setCaption(`Looking for ${about}.`); const found = await fetchLesson(`q=${encodeURIComponent(about)}`); if (now.current.round !== round) return;
    if (found) openLesson(found, { keep: true }); else if (brain) void ask({ text: said, asked: true }); else rest("I don’t have a lesson on that yet, and the AI isn’t switched on.");
  }
  const openNode = async (n: MapNode) => { if (!lesson) return; if (n.go) { const round = cut(); setPlaying(false); setCaption(`Opening ${n.label}.`); const l = await fetchLesson(`id=${encodeURIComponent(n.go)}`); if (now.current.round === round && l) openLesson(l, { keep: true }); return; } const at = lesson.beats.findIndex((b) => b.focus === n.id || b.focus === n.to); if (at > 0 && lesson.beats.length > 2) goBeat(at); else if (n.note) void aside(`${n.label}. ${n.note}`); else if (brain) void ask({ text: `Tell me more about ${n.label}.`, asked: true }); };
  /** What somebody told Aethria to do. It happens at once, without the AI. */
  function follow(o: Order, said = "") {
    chime("pop"); setSaid(""); const r = room.current, quietly = () => { if (lesson) pause(); else rest(); };
    switch (o.do) {
      case "stop": quietly(); break; case "next": if (lesson) goBeat(beat + 1); break; case "back": if (lesson) goBeat(beat - 1); break; case "again": if (lesson) goBeat(beat); else if (now.current.again) void speak(now.current.again); break;
      case "come": quietly(); if (!r?.reach.come()) void (lesson ? aside("Open your palm to the camera, and I'll come.") : speak("Open your palm to the camera, and I'll come.", "rest")); break; case "home": quietly(); r?.reach.home(); break;
      case "around": if (lesson) closeLesson(); travel("circle"); break; case "hide": if (lesson) closeLesson(); travel("peek"); break; case "portal": closeLesson(); start("portal"); break; case "board-away": closeLesson(); break; case "photo": quietly(); keepPhoto(); break;
      case "apart": labRef.current?.open(true); break; case "together": labRef.current?.open(false); break; case "clear": if (play === "summon") { setPlay(null); } quietly(); break; case "act": quietly(); r?.ask(o.act); break;
      case "catch": if (lesson) closeLesson(); start("summon"); setWanted((x) => ({ things: ["ball"], thrown: true, at: (x?.at ?? 0) + 1 })); break; case "summon": if (lesson) closeLesson(); if (play !== "summon") start("summon"); else rest(); setWanted((x) => ({ things: o.things, thrown: o.thrown, at: (x?.at ?? 0) + 1 })); break;
      case "lab": { const l = labOf(o.id); if (l) openLesson(lessonOfLab(l)); break; } case "teach": void teach(o.topic, o.asked ? said : undefined); break;
      case "play": if (lesson) closeLesson(); if (o.name === "lab") { rest(); setMenu(true); } else { setSubject(o.subject); start(o.name); } break;
    }
  }
  interface Ask { audio?: Blob; text?: string; photo?: Blob; kind?: "photo" | "drawing"; /** Not an order any more: it goes to the AI. */ asked?: boolean; /** Said and not typed, so a short answer is an answer. */ spoken?: boolean }
  async function ask({ audio, text = "", photo, kind = "photo", asked = false, spoken = false }: Ask) {
    const order = text && !audio && !photo && !asked ? orderIn(text) : null; if (order) { follow(order, text); return; }
    // A few words that are no answer to anything are most likely the name of a topic.
    if (text && !audio && !photo && !asked && !spoken && mode !== "viva" && text.split(/\s+/).length <= 3 && !goesOn(text) && !/\?\s*$/.test(reply?.reply ?? "")) { void teach(text, text); return; }
    const round = cut(), n = now.current; setPlaying(false); setPhase("thinking"); setWhy(""); if (text) setSaid(text); if (lesson) setCaption(text || "Let me think."); room.current?.poise("think");
    const scene = lesson ? sceneFor(lesson, beat, SCENE_CHARS) : "";
    const form = new FormData(); form.set("ask", JSON.stringify({ mode, topic: mode === "talk" ? "" : topic.trim(), lang, text, kind, scene, history: recentTurns(n.turns) })); if (audio) form.set("audio", audio); if (photo) form.set("photo", photo, "photo.jpg");
    const r = await fetch("/api/aethria/talk", { method: "POST", body: form }).catch(() => null);
    // What was heard comes first, so they see at once that they were understood.
    const got = (await lines(r, (l) => { if (n.round === round && typeof l.heard === "string" && l.heard) { setSaid(l.heard); if (lesson) setCaption(l.heard); } }).catch(() => null)) as (CompanionReply & { message?: string; order?: boolean; unheard?: boolean }) | null;
    if (n.round !== round) return;
    if (got?.unheard) return missed(); n.blanks = 0;
    const told = got?.order ? orderIn(got.heard) : null; if (told) { follow(told, got!.heard); return; }
    if (lesson && !got?.reply) { setPhase("resting"); room.current?.poise("rest"); setCaption(got?.message ?? "Couldn’t reach the server. Check your connection, then try again."); return; }
    if (!r?.ok || !got?.reply) return rest(got?.message ?? "Couldn’t reach the server. Check your connection, then try again.");
    remember("you", photo ? `(shows you a ${kind}${got.saw ? `. It shows: ${got.saw}` : ""}) ${got.heard}`.trim() : got.heard);
    remember("aethria", [got.reply, got.board && `(on the board: ${[got.board.title, ...got.board.points, got.board.code].filter(Boolean).join("; ")})`, got.check && `${got.check.question} (${got.check.options.join(" / ")})`].filter(Boolean).join(" "));
    n.again = got.say; if (got.act !== "none") room.current?.act(got.act);
    // What is easier to see than to hear goes on the board, and the talk goes on from there.
    const beats: Beat[] | null = got.lesson?.beats ?? (lesson && got.board ? [{ say: got.say, text: got.reply, show: { kind: "words", title: got.board.title, points: got.board.points, code: got.board.code || undefined } }] : null);
    if (beats) { openLesson({ id: `ai/${n.round}`, title: got.lesson?.title ?? got.board?.title ?? "On the board", from: null, beats, check: got.check }, { keep: true }); return; }
    if (lesson && got.check) { openLesson({ ...lesson, id: `ai/${n.round}`, from: null, beats: [{ ...(showAt(lesson, beat) ? { show: showAt(lesson, beat)! } : {}), say: got.say, text: got.reply, focus: lesson.beats[beat]?.focus }], check: got.check }, { keep: true }); return; }
    if (lesson) { setCaption(got.reply); setPhase("speaking"); room.current?.poise("talk"); const at = cut(); if ((await say(got.say)) && now.current.round === at) { setPhase("resting"); room.current?.poise("rest"); } return; }
    setSaid(got.heard); setReply(got);
    await speak(got.check ? `${got.say} ${got.check.question}` : got.say);
  }
  const hello = () => {
    now.current.greeted = true; if (mode === "teach" && topic.trim()) { now.current.turns = []; void fetchLesson(`q=${encodeURIComponent(topic.trim())}`).then((l) => { const lab = orderIn(`show me ${topic.trim()}`); if (lab?.do === "lab") follow(lab); else if (l) openLesson(l); else greet(); }); return; } greet();
  };
  const greet = () => {
    const h = helloFor(mode, lang, firstName, topic.trim() || "programming"); now.current.turns = [{ who: "aethria", text: h.show }]; now.current.again = h.say;
    setReply({ heard: "", saw: "", reply: h.show, say: h.say, act: "none", board: null, lesson: null, check: null, read: [] }); void speak(h.say);
  };
  /** The question at the end of a lesson. */
  const answered = (i: number) => { const c = lesson?.check; if (!c) return; const ok = i === c.right; remember("aethria", c.question); remember("you", `${c.options[i]} (${ok ? "right" : `wrong, the right answer is: ${c.options[c.right]}`})`); room.current?.act(ok ? "cheer" : "curious"); if (ok) room.current?.burst(); void aside(ok ? `Yes! ${c.why}` : `Not quite. ${c.why}`); };
  /** An answer on its fingers or by nodding counts like a spoken one. */
  const picked = (i: number) => { const c = reply?.check; if (!c) return; const ok = i === c.right; room.current?.act(ok ? "star" : "curious"); void ask({ text: `My answer is: ${c.options[i]}. ${ok ? "That was the right one." : `The right one was: ${c.options[c.right]}.`}` }); };

  /* ---- The camera ---- */
  async function open(view: View) {
    const r = room.current; if (opening || (!r && view !== "none")) return;
    wake(); setNote(""); setOpening(true); if (inside) rest();
    try {
      // An iPhone shows its own questions only right after the tap, so nothing is waited for that needn't be.
      if (seen.way !== "studio") { setSight(null); const left = r?.leave(); if (left) await left; }
      if (view === "front") await r!.enterMirror();
      else if (view === "back") {
        // Real AR measures the room, but keeps the camera's picture to itself, so hands can't be seen there.
        const xr = navigator.xr && (await navigator.xr.isSessionSupported("immersive-ar").catch(() => false)) && (await r!.enterXR().then(() => true, (e) => { if ((e as DOMException).name === "NotAllowedError") throw e; return false; }));
        if (xr) { begin(); return; } await r!.enterCamera();
      }
      if (view !== "none") { setEyes("loading"); const { openSight } = await import("./aethria-sight"); if (room.current && video.current) setSight(openSight(video.current, setEyes)); }
      begin();
    } catch (e) {
      const name = (e as DOMException).name; setNote(name === "NotSupportedError" ? "This browser can’t open a camera. Open CodeCitadel in Safari or Chrome. You can also talk without it." : name === "NotAllowedError" ? "The camera is blocked. Allow it for this site in your browser’s settings, then try again. You can also talk without it." : name === "NotFoundError" || name === "OverconstrainedError" ? "We can’t find a camera here. You can still talk without it." : "The camera didn’t open. Close other apps that use it, then try again.");
      if (inside) setWhy("The camera didn’t open. You can still talk.");
    } finally { setOpening(false); }
  }
  const begin = () => { if (!inside) now.current.greeted = false; setInside(true); };
  // It greets once it stands there, whichever way it came.
  const here = seen.phase === "here" || seen.way === "studio";
  useEffect(() => { if (!inside || !here || now.current.greeted) return; const t = setTimeout(() => api.current.greet(), seen.way === "studio" ? 200 : 1500); return () => clearTimeout(t); }, [inside, here, seen.way]);
  const leave = useCallback(() => { cut(); setSight(null); room.current?.poise("rest"); room.current?.copy(null); room.current?.leave(); now.current.greeted = false; now.current.turns = []; setInside(false); setPlay(null); setMenu(false); setFraming(false); setReply(null); setSaid(""); setWhy(""); setPhase("resting"); setTour(""); setHalo(false); room.current?.wear(false); setLesson(null); setLaid(null); setPlaying(false); setEnded(false); setStack([]); room.current?.show(null); room.current?.teach(null); }, [cut]);
  useEffect(() => {
    if (!inside) return;
    const key = (e: KeyboardEvent) => { api.current.key(e); }, hidden = () => { if (document.hidden) api.current.stopTalking(); };
    addEventListener("keydown", key); document.addEventListener("visibilitychange", hidden); return () => { removeEventListener("keydown", key); document.removeEventListener("visibilitychange", hidden); };
  }, [inside, leave]);
  useEffect(() => () => { cut(); }, [cut]);

  /* ---- What it sees ---- */
  const mirrored = seen.way === "mirror", teaching = lesson !== null;
  useEffect(() => { if (!sight) return; if (play === "copy") sight.want("body", "face"); else if (tour) sight.want("man", "face"); else if (play === "portal") return; else if (mirrored && teaching) sight.want("hands", "face", "man"); else if (mirrored) sight.want("hands", "face"); else sight.want("hands"); }, [sight, play, mirrored, tour, teaching]);
  // Beside the board they are cut out of their room, as soon as their outline is seen.
  useEffect(() => { if (!sight || !teaching || !mirrored) return; sight.outline((m) => { room.current?.man(m.data, m.w, m.h); room.current?.person.seen(); }); return () => sight.outline(null); }, [sight, teaching, mirrored]);
  useEffect(() => { if (!sight || !mirrored) return; const t = setTimeout(() => sight.fetch("man"), 4000); return () => clearTimeout(t); }, [sight, mirrored]);
  const at = (d: Dot) => { const v = video.current, c = canvas.current; return v?.videoWidth && c ? onScreen(d, { w: v.videoWidth, h: v.videoHeight }, { w: c.clientWidth, h: c.clientHeight }, mirrored) : { x: 0, y: 0 }; };
  const hold = useRef(makeHold<Sign>(SIGN_MS)), nod = useRef(makeNod());
  const signs = (s: Sight, t: number) => {
    const question = Boolean(reply?.check) || (teaching && ended), free = !play && !framing && !menu && !typing, asked = /\?\s*$/.test(reply?.reply ?? "") && !question && (phase === "listening" || phase === "resting");
    // While there is a question, fingers are the answer to it and nothing else.
    const g = !free || question ? null : s.hands.find((x) => x.sign && SIGNS[x.sign] && (x.sign !== "open" || (phase === "speaking" && Math.hypot(x.v.x, x.v.y) < 0.4)))?.sign ?? null, h = hold.current(g, t);
    if ((h.done ? "" : h.value ?? "") !== sign) setSign(h.done ? "" : h.value ?? "");
    const answer = (words: string) => { chime("pop"); void ask({ text: words }); };
    if (h.done && h.value) {
      if (h.value === "open") { chime("mend"); void listen(); }
      else if (h.value === "up") { if (asked) answer("Yes."); else room.current?.act("star"); }
      else if (h.value === "down") { if (asked) answer("No."); else room.current?.act("curious"); }
      else room.current?.act(h.value === "peace" ? "wink" : "hug");
      return;
    }
    const n = mirrored && s.face ? nod.current(s.face.yaw, s.face.pitch, t) : null; if (n && free && asked && phase === "listening") answer(n === "yes" ? "Yes." : "No.");
  };
  useEffect(() => { api.current = { greet: hello, stopTalking: () => { if (lesson) pause(); else rest(); }, sign: signs, again: () => { if (lesson) room.current?.teach(setLaid); if (inside && seen.way !== "studio") void open(seen.way === "mirror" ? "front" : "back"); }, key: (e) => { const at = e.target as HTMLElement; if (e.key === "Escape") { if (lesson) closeLesson(); else leave(); } else if (lesson && !at.closest("input, textarea, button, a, [role=button]")) { if (e.key === "ArrowRight") goBeat(beat + 1); else if (e.key === "ArrowLeft") goBeat(beat - 1); else if (e.key === " ") { e.preventDefault(); if (playing) pause(); else goBeat(beat); } } } }; });
  useSight(sight, (s, t) => {
    if (mirrored) { const f = s.face, on = (d: Dot) => (teaching && room.current ? room.current.onPerson(d) : at(d)), c = f && on(f), top = f && on(f.top), l = f && on(f.left), r = f && on(f.right); if (f && teaching) room.current?.person.face(f.x); room.current?.see(c && top && l && r ? { x: c.x, y: c.y, top, wide: Math.hypot(l.x - r.x, l.y - r.y), roll: Math.atan2(top.x - c.x, c.y - top.y), smile: f.smile } : null); }
    room.current?.hands(s.hands, s.events, t); api.current.sign(s, t);
  });
  // An open palm calls Aethria over, and fingers play with it, unless they are the answer to something right now.
  useEffect(() => { const asked = (Boolean(reply?.check) && !play) || (teaching && ended), game = PLAYS.find((p) => p.name === play), free = !asked && !framing && !(game && !game.palm); room.current?.reach.rule({ calls: free && !teaching && phase !== "speaking", plays: free, sparks: play !== "draw" }); }, [reply, play, phase, framing, ready, teaching, ended]);
  // While it explains, its arm follows what is talked about.
  useEffect(() => { const r = room.current; if (!r || !teaching) return; let wait = 0; const off = r.stage.every((dt) => { if ((wait -= dt) > 0) return; wait = 0.1; r.show(playing ? targetRef.current?.() ?? null : null); }); return () => { off(); r.show(null); }; }, [teaching, playing]);
  useRoom(room, (e) => { if (e.what === "swipe" && lesson && !ended && room.current?.reach.where() === "floor") { if (e.way === "left") goBeat(beat + 1); else if (e.way === "right") goBeat(beat - 1); } }, ready);
  // One finger can be an answer, a pen or a catcher. Then it presses nothing.
  useAir(room, dwell, Boolean(sight) && ready && !reply?.check && !(ended && lesson?.check) && !["quiz", "draw", "portal", "catch", "chase"].includes(play ?? ""));
  useEffect(() => { if (!sight) room.current?.reach.clear(); }, [sight]);

  /** Only the picture taken with this button leaves the device, and only to be read once. */
  const showIt = () => { const v = video.current; if (!v?.videoWidth) return; const k = Math.min(1, 1100 / Math.max(v.videoWidth, v.videoHeight)), c = document.createElement("canvas"); c.width = v.videoWidth * k; c.height = v.videoHeight * k; c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height); chime("pop"); setFraming(false); c.toBlob((b) => { if (b) void ask({ photo: b, text: "Look at this. Can you help me with it?" }); }, "image/jpeg", 0.82); };
  const keepPhoto = () => { chime("wink"); room.current?.photo()?.toBlob(async (b) => {
    if (!b) return; const file = new File([b], "me-and-aethria.jpg", { type: "image/jpeg" });
    if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) { const shared = await navigator.share({ files: [file] }).then(() => true, (e: DOMException) => e.name === "AbortError"); if (shared) return; }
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
  const status = phase === "speaking" ? "Aethria is talking" : phase === "thinking" ? "Aethria is thinking" : phase === "listening" ? (hearing.ending !== null ? `Sending in ${hearing.ending}. Keep talking to add more.` : !said && hearing.seconds >= SILENT.hint ? "I can’t hear you. Is your microphone on?" : "Go on, I’m listening") : typing ? "" : "Tap to talk";

  const talk = <span className="relative grid place-items-center"><span ref={mic} aria-hidden className={cx("absolute inset-0 rounded-full bg-brand-pale transition-transform duration-75", phase !== "listening" && "opacity-0")} />
    <button type="button" aria-label={phase === "listening" ? "I have finished" : phase === "speaking" ? "Stop Aethria and talk" : "Talk"} disabled={phase === "thinking"} onClick={() => { wake(); if (phase === "listening") finish(); else void listen(); }} className={cx("pointer-events-auto relative grid place-items-center rounded-full bg-brand text-on-brand shadow-sm transition-[background-color,scale] duration-150 hover:bg-brand-strong active:scale-95 disabled:opacity-60", teaching ? "size-14" : "size-16")}>{phase === "listening" ? <span aria-hidden className="size-5 rounded-sm bg-current" /> : <Mic className="size-7" aria-hidden />}</button></span>;
  const form = <form className="pointer-events-auto flex w-full max-w-2xl items-center gap-2" onSubmit={(e) => { e.preventDefault(); const t = draft.trim(); if (!t || phase === "thinking") return; wake(); setDraft(""); if (laid && laid.board.w < 640) setTyping(false); void ask({ text: t }); }}>
    <button type="button" aria-label="Speak instead" title="Speak instead" onClick={() => { now.current.typing = false; setTyping(false); void listen(); }} className={ROUND}><Mic /></button>
    {teaching ? <button type="button" aria-label="Back to the buttons" title="Back to the buttons" onClick={() => { now.current.typing = false; setTyping(false); }} className={ROUND}><X /></button> : <button type="button" aria-label="Play and learn" title="Play and learn" onClick={() => { rest(); setMenu(true); }} className={ROUND}><Smile /></button>}
    <input autoFocus aria-label="Say something to Aethria" value={draft} onChange={(e) => setDraft(e.target.value)} maxLength={600} placeholder={teaching ? "Ask about this" : "Type to Aethria"} enterKeyHint="send" className="field min-h-12! min-w-0 flex-1 rounded-full! px-5!" />
    <Button type="submit" aria-label="Send" disabled={!draft.trim() || phase === "thinking"} className="size-12 shrink-0 rounded-full! px-0!"><Send className="size-5!" aria-hidden /></Button>
  </form>;

  return (
    <section data-talk data-aethria-room aria-label="Aethria" className="fixed inset-0 z-[35] overflow-hidden overscroll-none bg-bg select-none">
      <video ref={video} playsInline muted aria-hidden className={cx("absolute inset-0 size-full object-cover transition-opacity duration-700", mirrored && "-scale-x-100", (mirrored || seen.way === "camera") && !teaching ? "opacity-100" : "opacity-0")} />
      <canvas ref={canvas} aria-hidden className={cx("absolute inset-0 size-full transition-opacity duration-700", ready && !flat ? "opacity-100" : "opacity-0")} />
      <div ref={overlay} className="absolute inset-0">
        <div ref={pad} data-pad className="absolute inset-0 touch-none" />
        <div ref={rings} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">{[0, 1].map((i) => <span key={i} data-how="idle" className="absolute top-0 left-0 size-14 rounded-full border-2 border-white opacity-0 shadow-[0_0_0_1.5px_#4f46e5] transition-[opacity,background-color,border-width] duration-150 will-change-transform data-[how=held]:border-[7px] data-[how=lost]:border-dashed data-[how=near]:bg-brand/35" />)}</div>
        <div ref={dwell} aria-hidden style={{ background: "conic-gradient(#4f46e5 calc(var(--part) * 1%), rgb(255 255 255 / 0.75) 0)", mask: "radial-gradient(circle, transparent 17px, black 18px)" }} className="pointer-events-none absolute top-0 left-0 z-20 size-12 rounded-full opacity-0 transition-opacity duration-150" />
        <div ref={edge} aria-hidden className="invisible absolute pt-[env(safe-area-inset-top)] pb-[env(safe-area-inset-bottom)]" />
        <p ref={bubble} role="status" className="pointer-events-none absolute top-0 left-0 w-max max-w-[min(17rem,80vw)] rounded-2xl border border-line bg-surface px-4 py-2.5 text-center text-ink opacity-0 shadow-sm transition-opacity duration-200" />

        {lesson && laid && <>
          <CompanionBoard {...{ lesson, playing, caption, laid, sight, room, targetRef, labRef }} ended={ended} at={Math.min(beat, lesson.beats.length - 1)} go={goBeat} picked={answered} pick={(n) => void openNode(n)} told={(w) => void aside(w)} close={closeLesson} back={stack.length ? backLesson : null} corner={mirrored && canSee ? () => { room.current?.person.corner(); } : null}
            numbers={(g) => { const l = lesson.beats.find((b) => b.show?.kind === "run")?.show; if (l?.kind === "run") openLesson({ ...lesson, id: `${lesson.id}/again`, beats: [{ say: "", show: { ...l, given: g } }] }, { keep: true }); }} other={(id) => { const l = labOf(id); if (l) openLesson(lessonOfLab(l), { keep: true }); }} />
          <BoardKeys laid={laid} at={beat} last={lesson.beats.length - 1} playing={playing} go={goBeat} toggle={() => { if (playing) pause(); else goBeat(ended || beat >= lesson.beats.length - 1 ? 0 : beat); }} form={typing ? form : null}>{talk}<button type="button" aria-label="Type a question" title="Type a question" onClick={() => { now.current.typing = true; setTyping(true); pause(); }} className={ROUND}><Keyboard /></button></BoardKeys>
        </>}
        <div hidden={teaching} className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-3 px-[max(1rem,env(safe-area-inset-left))] [&[hidden]]:hidden pt-[calc(1rem+env(safe-area-inset-top))]">
          {inside ? <button type="button" aria-label="Say goodbye" title="Say goodbye" onClick={leave} className={ROUND}><X /></button> : <Link href="/dashboard" aria-label="Back to CodeCitadel" className={ROUND}><ArrowLeft /></Link>}
          <div className="flex gap-2">
            {inside && !needsFloor && (camera ? <button type="button" disabled={opening} onClick={() => void open(mirrored ? "back" : "front")} className={cx(WORDED, mirrored && "lg:hidden")}><RefreshCw />{mirrored ? "Show my room" : "Show me"}</button> : <button type="button" disabled={opening || flat} onClick={() => void open("front")} className={WORDED}><Camera />Open camera</button>)}
            {inside && camera && seen.way !== "xr" && !needsFloor && <button type="button" aria-label="Take a photo together" title="Take a photo together" onClick={keepPhoto} className={ROUND}><Camera /></button>}
            <button type="button" aria-label="Sound effects" aria-pressed={sound} onClick={() => setSound(!sound)} className={ROUND}>{sound ? <Volume /> : <VolumeOff />}</button>
          </div>
        </div>

        {inside && guide && <p key={guide} role="status" className="pointer-events-none absolute top-[calc(5rem+env(safe-area-inset-top))] left-1/2 w-max max-w-[88vw] -translate-x-1/2 overflow-hidden rounded-full border border-line bg-surface/90 px-5 py-2.5 text-center font-medium text-ink shadow-sm">{sign && !needsFloor && <span aria-hidden style={{ animationDuration: `${SIGN_MS}ms` }} className="absolute inset-0 origin-left animate-[held_linear_both] bg-brand-soft" />}<span className="relative">{guide}</span></p>}
        {inside && seen.away !== 0 && <button type="button" onClick={() => room.current?.comeHere()} className={cx(WORDED, "absolute top-1/2 -translate-y-1/2", seen.away < 0 ? "left-[max(1rem,env(safe-area-inset-left))]" : "right-[max(1rem,env(safe-area-inset-right))]")}>{seen.away < 0 && <ArrowLeft />}Call Aethria{seen.away > 0 && <ArrowRight />}</button>}

        {inside && !needsFloor && !teaching && <div data-airs className="pointer-events-none absolute inset-x-0 bottom-[var(--keys,0px)] flex max-h-[62%] flex-col items-center gap-3 px-4 pb-[calc(1rem+env(safe-area-inset-bottom))] lg:inset-y-0 lg:right-auto lg:max-h-none lg:w-[28rem] lg:justify-end lg:pt-24 lg:pb-8 lg:pl-8 short:inset-y-0 short:max-h-none short:w-1/2 short:justify-end short:pt-[4.75rem]">
          {play ? <Play key={play} name={play} sight={sight} room={room} at={at} tell={(w) => void speak(w, "rest")} close={shutPlay} subject={subject} wanted={wanted} listen={() => void listen()} show={(b) => { setPlay(null); void ask({ photo: b, kind: "drawing", text: "I drew this. Can you guess what it is?" }); }} />
            : framing ? <section className={CARD}><h2 className="text-lg!">Show Aethria something</h2><p className="mt-1 text-muted">Hold your notebook, code or diagram up to the camera, with good light. This one picture goes to our AI to be read, and isn’t kept.</p><div className="mt-4 flex gap-2"><Button onClick={showIt}>Take the picture</Button><Button variant="quiet" onClick={() => setFraming(false)}>Cancel</Button></div></section>
            : menu ? <Playground {...{ canSee, mirrored, halo, start, travel }} lab={(id) => { const l = labOf(id); if (l) openLesson(lessonOfLab(l)); }} wear={() => { setMenu(false); setHalo(!halo); room.current?.wear(!halo); }} act={(a) => { rest(); setMenu(false); room.current?.ask(a); }} learn={(t) => { setMenu(false); setSaid(t); void teach(t); }} close={() => setMenu(false)} />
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

          {(!play || (play === "summon" && phase !== "resting")) && !framing && !menu && (typing && !play ? form : <div className="flex w-full flex-col items-center gap-2">
            <div className="flex items-center gap-3">
              {!play && <button type="button" aria-label="Play and learn" title="Play and learn" onClick={() => { rest(); setMenu(true); }} className={ROUND}><Smile /></button>}
              {talk}
              {!play && canSee && <button type="button" aria-label="Show Aethria something" title="Show Aethria something" onClick={() => { rest(); setFraming(true); }} className={ROUND}><ImagePlus /></button>}
              {!play && <button type="button" aria-label="Type instead" title="Type instead" onClick={() => { now.current.typing = true; setTyping(true); rest(); }} className={ROUND}><Keyboard /></button>}
            </div>
            <p role="status" className="rounded-full bg-surface/90 px-3 py-0.5 text-sm font-medium">{status}</p>
          </div>)}
        </div>}

        {!inside && <Door {...{ flat, note, opening, ready, brain, mode, setMode, topic, setTopic, lang, setLang }} open={(v) => void open(v)} />}
      </div>
    </section>
  );
}

interface DoorProps { flat: boolean; note: string; opening: boolean; ready: boolean; brain: boolean; mode: CompanionMode; setMode: (m: CompanionMode) => void; topic: string; setTopic: (t: string) => void; lang: Lang; setLang: (l: Lang) => void; open: (v: View) => void }
/** Before the camera opens: what to do together, and in which language. */
function Door({ flat, note, opening, ready, brain, mode, setMode, topic, setTopic, lang, setLang, open }: DoorProps) {
  const pick = (on: boolean) => cx("min-h-11 rounded-full border px-4 font-medium transition-colors", on ? "border-brand bg-brand-soft text-brand-strong" : "border-line bg-surface hover:border-line-strong"), needs = COMPANION_MODES[mode].topic, missing = needs && !topic.trim();
  const Set = ({ label, children }: { label: string; children: ReactNode }) => <div role="group" aria-label={label} className="flex flex-wrap gap-2">{children}</div>;
  return (
    <div className="pointer-events-auto absolute inset-x-0 bottom-[var(--keys,0px)] max-h-[60%] overflow-y-auto rounded-t-3xl border-t border-line bg-surface px-5 pt-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:pointer-events-none lg:rounded-none lg:border-0 lg:bg-transparent lg:inset-y-0 lg:right-auto lg:flex lg:max-h-none lg:w-[52%] lg:items-center lg:py-24 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] short:inset-y-0 short:right-auto short:max-h-none short:w-1/2 short:pt-20">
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
