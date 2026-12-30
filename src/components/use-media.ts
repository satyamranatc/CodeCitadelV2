"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAK_SECONDS, type Lang } from "@/lib/career";
import { makeEar, QUIET, SILENT } from "@/lib/ear";

type Device = "off" | "asking" | "on" | "blocked" | "missing";
const why = (e: unknown): Device => (e instanceof DOMException && (e.name === "NotFoundError" || e.name === "OverconstrainedError") ? "missing" : "blocked");
const stop = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

/** The person's own camera, shown back to them. Nothing is recorded or sent, so this is a mirror. `use-face.ts` looks at it on the device. */
export function useCamera() {
  const [stream, setStream] = useState<MediaStream | null>(null), [state, setState] = useState<Device>("off"), live = useRef<MediaStream | null>(null);
  const off = useCallback(() => { stop(live.current); live.current = null; setStream(null); setState("off"); }, []);
  const on = useCallback(async () => {
    setState("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, facingMode: "user" } });
      stop(live.current); live.current = s; setStream(s); setState("on");
      s.getVideoTracks()[0]!.onended = off; // unplugged, or switched off in the browser
    } catch (e) { setState(why(e)); }
  }, [off]);
  useEffect(() => () => { stop(live.current); live.current = null; }, []);
  return { stream, state, on, off };
}

interface RecorderCalls {
  /** How loud it is, from 0 to 1, many times a second. */
  level: (n: number) => void;
  /** The finished recording, or null when nobody spoke. `whole` when the last `part` already had all of it. */
  done: (audio: Blob | null, seconds: number, whole: boolean) => void;
  /** Everything said so far, for showing the words while they go on. It comes at each pause, and now and then between them. */
  part?: (audio: Blob, paused: boolean) => void;
  /** Milliseconds until the answer is sent because they have stopped talking, or null when they go on. */
  ending?: (ms: number | null) => void;
  /** How much silence means that they have finished, in milliseconds. A chat moves on sooner than an interview. */
  patience?: number;
}
/** Records one answer at a time, and stops by itself when the person has finished talking. */
export function useRecorder(wanted: RecorderCalls) {
  const [state, setState] = useState<Device>("off"), [recording, setRecording] = useState(false), [seconds, setSeconds] = useState(0);
  const mic = useRef<MediaStream | null>(null), recorder = useRef<MediaRecorder | null>(null), keep = useRef(true), context = useRef<AudioContext | null>(null), calls = useRef(wanted), ear = useRef<ReturnType<typeof makeEar> | null>(null);
  useEffect(() => { calls.current = wanted; });

  const ready = useCallback(async () => {
    // Made here because phones only let sound work start from a tap.
    context.current ??= new AudioContext(); void context.current.resume();
    // After a call or a locked screen a phone may hand back a microphone that hears nothing. Then it is asked for again.
    const old = mic.current?.getAudioTracks()[0]; if (mic.current?.active && old?.readyState === "live" && !old.muted) return true;
    if (!navigator.mediaDevices?.getUserMedia) { setState("missing"); return false; } stop(mic.current); mic.current = null;
    setState("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      s.getAudioTracks().forEach((t) => { t.enabled = false; });
      mic.current = s; setState("on"); return true;
    } catch (e) { setState(why(e)); return false; }
  }, []);
  const start = useCallback(async () => {
    if (recorder.current || !(await ready()) || recorder.current) return;
    const s = mic.current!, sound = context.current!, type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    s.getAudioTracks().forEach((t) => { t.enabled = true; });
    const r = new MediaRecorder(s, { ...(type && { mimeType: type }), audioBitsPerSecond: 48_000 }), parts: Blob[] = [], began = Date.now(), listener = makeEar(), end = calls.current.patience ?? QUIET.end;
    const all = () => new Blob(parts, { type: (r.mimeType || type || "audio/webm").split(";")[0] });
    ear.current = listener;
    const source = sound.createMediaStreamSource(s), meter = sound.createAnalyser(), data = new Uint8Array(1024); meter.fftSize = 2048; source.connect(meter);
    let spoke = false, shown = false, counting = false, sent = 0;
    const listen = () => {
      meter.getByteTimeDomainData(data);
      const loud = Math.sqrt(data.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / data.length), now = listener.hear(loud, Date.now());
      spoke = now.spoke; calls.current.level(Math.min(1, loud * 5));
      if (!spoke) return;
      // At each pause, and now and then while they go on without one.
      sent ||= Date.now();
      if (now.quiet < QUIET.pause) shown = false;
      if ((now.quiet >= QUIET.pause && !shown) || Date.now() - sent > 6000) { shown = now.quiet >= QUIET.pause; sent = Date.now(); if (parts.length) calls.current.part?.(all(), shown); }
      if (now.quiet >= end) { if (r.state === "recording") r.stop(); }
      else if (now.quiet >= QUIET.warn) { counting = true; calls.current.ending?.(end - now.quiet); }
      else if (counting) { counting = false; calls.current.ending?.(null); }
    };
    const timer = setInterval(listen, 50), tick = setInterval(() => { const n = Math.floor((Date.now() - began) / 1000); setSeconds(n); if ((n >= SPEAK_SECONDS || (!spoke && n >= SILENT.end)) && r.state === "recording") r.stop(); }, 250);
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      clearInterval(timer); clearInterval(tick); source.disconnect(); recorder.current = null; ear.current = null; calls.current.level(0); calls.current.ending?.(null);
      mic.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
      setRecording(false);
      if (keep.current) calls.current.done(spoke ? all() : null, Math.round((Date.now() - began) / 1000), shown);
    };
    keep.current = true; recorder.current = r; setSeconds(0); setRecording(true); r.start(500);
  }, [ready]);
  const finish = useCallback((use = true) => { keep.current = use; if (recorder.current?.state === "recording") recorder.current.stop(); }, []);
  /** Words have appeared, so they are still talking even if it's too soft to notice. */
  const words = useCallback(() => ear.current?.words(Date.now()), []);
  useEffect(() => () => { keep.current = false; if (recorder.current?.state === "recording") recorder.current.stop(); stop(mic.current); mic.current = null; void context.current?.close(); context.current = null; }, []);
  return { state, recording, seconds, ready, start, finish, words };
}

/** Reads questions aloud. One player is reused, because phones only let a page play sound through a player that a tap has started once. */
export function useSpeaker(urlOf: (n: number) => string, lang: Lang) {
  const [speaking, setSpeaking] = useState(false), player = useRef<HTMLAudioElement | null>(null), turn = useRef(0), words = useRef<SpeechSynthesisUtterance | null>(null);
  const late = useRef<ReturnType<typeof setTimeout>>(undefined);
  const hush = useCallback(() => { turn.current++; clearTimeout(late.current); player.current?.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); setSpeaking(false); }, []);
  /** `then` runs once the question has been read, however it was read. It doesn't run if reading is stopped. */
  const say = useCallback((n: number, text: string, then?: () => void) => {
    hush();
    const mine = turn.current, over = () => { if (turn.current !== mine) return; turn.current++; clearTimeout(late.current); setSpeaking(false); then?.(); }, a = (player.current ??= new Audio());
    let fell = false;
    const browser = () => {
      if (fell || turn.current !== mine) return;
      fell = true;
      // Some browsers never say when they have finished, so a generous guess ends it.
      late.current = setTimeout(over, 5000 + text.split(/\s+/).length * 600);
      if (!("speechSynthesis" in window)) return;
      const u = new SpeechSynthesisUtterance(text); const hindi = lang === "hinglish"; u.lang = hindi ? "hi-IN" : "en-IN"; u.rate = 0.97; u.onend = over; u.onerror = over;
      const all = speechSynthesis.getVoices(), voice = hindi ? all.find((v) => /^hi/i.test(v.lang)) : all.find((v) => /^en[-_]IN/i.test(v.lang)) ?? all.find((v) => /^en/i.test(v.lang));
      if (voice) u.voice = voice;
      words.current = u; // Chrome forgets a sentence nothing holds on to, and stops halfway
      speechSynthesis.resume(); speechSynthesis.speak(u);
    };
    setSpeaking(true); a.onended = over; a.onerror = browser; a.src = urlOf(n);
    a.play().catch((e: unknown) => { if (e instanceof DOMException && e.name === "AbortError") return; browser(); });
  }, [hush, urlOf, lang]);
  useEffect(() => hush, [hush]);
  return { speaking, say, hush };
}
