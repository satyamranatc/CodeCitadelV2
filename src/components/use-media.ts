"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { SPEAK_SECONDS } from "@/lib/career";

type Device = "off" | "asking" | "on" | "blocked" | "missing";
const why = (e: unknown): Device => (e instanceof DOMException && (e.name === "NotFoundError" || e.name === "OverconstrainedError") ? "missing" : "blocked");
const stop = (s: MediaStream | null) => s?.getTracks().forEach((t) => t.stop());

/** The person's own camera, shown back to them. Nothing is recorded or sent, so it is a mirror and not a check. */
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

/** Records one answer at a time. `level` is called many times a second with how loud it is, from 0 to 1. */
export function useRecorder(level: (n: number) => void, done: (audio: Blob) => void) {
  const [state, setState] = useState<Device>("off"), [recording, setRecording] = useState(false), [seconds, setSeconds] = useState(0);
  const mic = useRef<MediaStream | null>(null), recorder = useRef<MediaRecorder | null>(null), keep = useRef(true), context = useRef<AudioContext | null>(null), calls = useRef({ level, done });
  useEffect(() => { calls.current = { level, done }; });

  const ready = useCallback(async () => {
    if (mic.current?.active) return true;
    setState("asking");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      s.getAudioTracks().forEach((t) => { t.enabled = false; });
      mic.current = s; setState("on"); return true;
    } catch (e) { setState(why(e)); return false; }
  }, []);
  const start = useCallback(async () => {
    if (recorder.current || !(await ready())) return;
    const s = mic.current!, type = ["audio/webm;codecs=opus", "audio/mp4", "audio/ogg;codecs=opus"].find((t) => MediaRecorder.isTypeSupported(t));
    s.getAudioTracks().forEach((t) => { t.enabled = true; });
    const r = new MediaRecorder(s, { ...(type && { mimeType: type }), audioBitsPerSecond: 48_000 }), parts: Blob[] = [], began = Date.now();
    context.current ??= new AudioContext(); void context.current.resume();
    const source = context.current.createMediaStreamSource(s), ear = context.current.createAnalyser(), data = new Uint8Array(256); ear.fftSize = 512; source.connect(ear);
    let frame = 0;
    const listen = () => { ear.getByteTimeDomainData(data); calls.current.level(Math.min(1, Math.sqrt(data.reduce((n, v) => n + ((v - 128) / 128) ** 2, 0) / data.length) * 5)); frame = requestAnimationFrame(listen); };
    const tick = setInterval(() => { const s = Math.floor((Date.now() - began) / 1000); setSeconds(s); if (s >= SPEAK_SECONDS && r.state === "recording") r.stop(); }, 250);
    r.ondataavailable = (e) => { if (e.data.size) parts.push(e.data); };
    r.onstop = () => {
      clearInterval(tick); cancelAnimationFrame(frame); source.disconnect(); recorder.current = null; calls.current.level(0);
      mic.current?.getAudioTracks().forEach((t) => { t.enabled = false; });
      setRecording(false);
      if (keep.current) calls.current.done(new Blob(parts, { type: (r.mimeType || type || "audio/webm").split(";")[0] }));
    };
    keep.current = true; recorder.current = r; setSeconds(0); setRecording(true); r.start(1000); listen();
  }, [ready]);
  const finish = useCallback((use = true) => { keep.current = use; if (recorder.current?.state === "recording") recorder.current.stop(); }, []);
  useEffect(() => () => { keep.current = false; if (recorder.current?.state === "recording") recorder.current.stop(); stop(mic.current); mic.current = null; void context.current?.close(); context.current = null; }, []);
  return { state, recording, seconds, ready, start, finish };
}

/** Reads questions aloud. One player is reused, because phones only let a page play sound through a player that a tap has started once. */
export function useSpeaker(urlOf: (n: number) => string) {
  const [speaking, setSpeaking] = useState(false), player = useRef<HTMLAudioElement | null>(null), turn = useRef(0);
  const hush = useCallback(() => { turn.current++; player.current?.pause(); if ("speechSynthesis" in window) speechSynthesis.cancel(); setSpeaking(false); }, []);
  const say = useCallback((n: number, text: string) => {
    hush();
    const mine = turn.current, over = () => { if (turn.current === mine) setSpeaking(false); }, a = (player.current ??= new Audio());
    let fell = false;
    const browser = () => {
      if (fell || turn.current !== mine) return;
      fell = true;
      if (!("speechSynthesis" in window)) return over();
      const u = new SpeechSynthesisUtterance(text); u.lang = "en-IN"; u.rate = 0.97; u.onend = over; u.onerror = over; speechSynthesis.speak(u);
    };
    setSpeaking(true); a.onended = over; a.onerror = browser; a.src = urlOf(n);
    a.play().catch((e: unknown) => { if (e instanceof DOMException && e.name === "AbortError") return; browser(); });
  }, [hush, urlOf]);
  useEffect(() => hush, [hush]);
  return { speaking, say, hush };
}
