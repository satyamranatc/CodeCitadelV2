"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/career";
import { useCaptions } from "./use-captions";
import { useRecorder } from "./use-media";

/** What Whisper wrote down. Without a `message`, empty words mean that nobody could be heard. */
export interface Heard { text: string; message?: string }
/** Sends a recording to one of our own routes to be written down. `about` helps with names and terms. */
export async function writeDown(url: string, audio: Blob, about: Record<string, string>): Promise<Heard> {
  const form = new FormData(); form.set("audio", audio, "answer"); for (const [k, v] of Object.entries(about)) form.set(k, v);
  const r = await fetch(url, { method: "POST", body: form }).catch(() => null), got = (await r?.json().catch(() => null)) as { text?: string; message?: string } | null;
  return r?.ok && typeof got?.text === "string" ? { text: got.text } : { text: "", message: got?.message ?? "Couldn’t reach the server. Check your connection." };
}

export interface Said { audio: Blob; /** Words from the preview. Better than losing what was said, and used for nothing else. */ guess: string; /** Already being written down since their last pause, when nothing was said after it. */ early: Promise<Heard> | null }
interface Wanted {
  lang: Lang; /** How much silence means that they have finished, in milliseconds. */ patience: number;
  write: (audio: Blob) => Promise<Heard>;
  /** The words so far, while they are still talking. */
  words: (text: string) => void;
  /** They have finished, or null when nobody spoke. */
  done: (said: Said | null) => void;
  level?: (n: number) => void;
}

/**
 * Listening the way the practice interview does it. Everything is recorded and Whisper writes it down. The words on screen while
 * somebody talks are only a preview: from the browser where it can, and from our server at each pause where it can't, as on phones.
 * Ask for `ready` first, because the microphone may be blocked.
 */
export function useHearing(wanted: Wanted) {
  const calls = useRef(wanted), guess = useRef(""), early = useRef<Promise<Heard> | null>(null), [ending, setEnding] = useState<number | null>(null);
  useEffect(() => { calls.current = wanted; });
  const recorder = useRecorder({
    patience: wanted.patience, level: (n) => calls.current.level?.(n),
    ending: (ms) => setEnding(ms === null ? null : Math.max(1, Math.ceil(ms / 1000))),
    part: (audio, paused) => {
      // Groq's free plan writes down ten recordings a minute with each model, for the whole institute. So only a real pause is worth one.
      if (captions.works || !paused) return;
      const mine = (early.current = calls.current.write(audio)); void mine.then((r) => { if (early.current === mine && r.text) { guess.current = r.text; calls.current.words(r.text); } });
    },
    done: (audio, _, whole) => { const before = whole ? early.current : null; early.current = null; noCaptions(); setEnding(null); calls.current.done(audio && { audio, guess: guess.current, early: before }); },
  }), { start: record, finish, ready } = recorder;
  // New words also tell the ear that they are still talking, however softly.
  const captions = useCaptions(wanted.lang, (t) => { guess.current = t; recorder.words(); calls.current.words(t); }), { start: caption, stop: noCaptions } = captions;

  const start = useCallback(async () => { guess.current = ""; early.current = null; await record(); caption(); }, [record, caption]);
  /** Stops and forgets what was said. `finish` stops and uses it. */
  const drop = useCallback(() => { early.current = null; finish(false); noCaptions(); setEnding(null); }, [finish, noCaptions]);
  return { ready, start, finish, drop, ending, recording: recorder.recording, seconds: recorder.seconds };
}
