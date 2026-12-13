"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/career";

interface Heard { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }
interface Listener { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: Heard) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null; start(): void; abort(): void }
/** Phones can't give the microphone to this and to the recorder at once, so there the words come from our server at each pause. */
const maker = () => { if (typeof window === "undefined" || matchMedia("(pointer: coarse)").matches) return null; const w = window as unknown as { SpeechRecognition?: new () => Listener; webkitSpeechRecognition?: new () => Listener }; return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null; };

/** Words on screen while someone speaks, from the browser's own speech service. They are only a preview: the answer itself is turned into text by Whisper. */
export function useCaptions(lang: Lang, words: (text: string) => void) {
  const [works, setWorks] = useState(true), ear = useRef<Listener | null>(null), call = useRef(words);
  useEffect(() => { call.current = words; });
  const stop = useCallback(() => { const e = ear.current; ear.current = null; if (e) { e.onend = null; e.onresult = null; e.abort(); } }, []);
  const start = useCallback(() => {
    const Maker = maker(); stop();
    if (!Maker) return setWorks(false);
    const e = new Maker(); let before = "", now = "";
    e.lang = lang === "hinglish" ? "hi-IN" : "en-IN"; e.continuous = true; e.interimResults = true;
    e.onresult = (r) => { now = Array.from(r.results, (x) => x[0]!.transcript).join(" "); call.current(`${before} ${now}`.replace(/\s+/g, " ").trim()); };
    e.onerror = (x) => { if (x.error !== "no-speech" && x.error !== "aborted") { setWorks(false); stop(); } };
    e.onend = () => { if (ear.current !== e) return; before = `${before} ${now}`; now = ""; try { e.start(); } catch { setWorks(false); } };
    ear.current = e;
    try { e.start(); } catch { setWorks(false); }
  }, [lang, stop]);
  useEffect(() => stop, [stop]);
  return { works, start, stop };
}
