"use client";
import { useCallback, useEffect, useRef } from "react";
import { inPieces } from "@/lib/companion";
import { SILENCE } from "./voice-pick";

const HINDI = /[ऀ-ॿ]/, STEP = 0.03;
/** How loud a recording is, over 30 times a second, so that the mouth moves with the words. */
async function loudness(sound: ArrayBuffer) {
  const d = (await new OfflineAudioContext(1, 1, 22_050).decodeAudioData(sound)).getChannelData(0), n = Math.floor(22_050 * STEP), out: number[] = [];
  for (let i = 0; i < d.length; i += n) { let sum = 0, c = 0; for (let j = i; j < Math.min(d.length, i + n); j += 4) { sum += d[j]! ** 2; c++; } out.push(Math.sqrt(sum / Math.max(1, c))); }
  const top = Math.max(0.01, ...out); return out.map((v) => v / top);
}
/** Without a recording to look at, a mouth that opens and closes at the speed of talking. */
const babble = (s: number) => Math.max(0, Math.sin(s * 15) * 0.5 + Math.sin(s * 6.3) * 0.5);
const fetchVoice = (text: string) => fetch("/api/aethria/voice", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ text }) }).then((r) => (r.ok ? r.blob() : null), () => null);

/** Aethria's own voice, and the browser's when that can't be had. `level` hears how loud it is, from 0 to 1, many times a second. */
export function useAethriaVoice(level: (n: number) => void) {
  const player = useRef<HTMLAudioElement | null>(null), turn = useRef(0), frame = useRef(0), late = useRef<ReturnType<typeof setTimeout>>(undefined), cut = useRef<(() => void) | null>(null), call = useRef(level), words = useRef<SpeechSynthesisUtterance | null>(null);
  useEffect(() => { call.current = level; });
  const hush = useCallback(() => {
    turn.current++; cancelAnimationFrame(frame.current); clearTimeout(late.current);
    const a = player.current; if (a) { a.onended = a.onerror = null; a.pause(); } window.speechSynthesis?.cancel(); call.current(0); cut.current?.(); cut.current = null;
  }, []);
  /** Belongs in a tap: phones only let a page speak through a player that a touch began. */
  const wake = useCallback(() => {
    if (player.current) return; player.current = new Audio(SILENCE); void player.current.play().catch(() => {});
    // iPhones want the same for the browser's own voice, which tells the long lessons.
    try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; window.speechSynthesis?.speak(u); } catch { /* No voice here. The words can still be read. */ }
  }, []);
  /** Says it. True once it has been heard to the end, false when something else cut in. */
  const say = useCallback((text: string, /** With the browser's own voice, which costs nothing. For long lessons. */ free = false) => {
    hush(); const mine = turn.current, live = () => turn.current === mine;
    return new Promise<boolean>((resolve) => {
      cut.current = () => resolve(false);
      const move = (at: () => number) => { cancelAnimationFrame(frame.current); const step = () => { if (!live()) return; call.current(at()); frame.current = requestAnimationFrame(step); }; step(); };
      const recorded = (blob: Blob) => new Promise<boolean>((done) => {
        let loud: number[] | null = null; void blob.arrayBuffer().then(loudness).then((l) => { loud = l; }, () => {});
        const url = URL.createObjectURL(blob), a = (player.current ??= new Audio()), over = (ok: boolean) => { a.onended = a.onerror = null; URL.revokeObjectURL(url); done(ok); };
        a.src = url; a.onended = () => over(true); a.onerror = () => over(false); a.play().then(() => move(() => (loud ? loud[Math.floor(a.currentTime / STEP)] ?? 0 : babble(a.currentTime))), () => over(false));
      });
      const browser = (part: string) => new Promise<void>((done) => {
        // Some browsers never say when they have finished, and some have no voice at all. Then there is still time to read it.
        const n = part.split(/\s+/).length; let spoke = false; late.current = setTimeout(done, 1200 + n * 430); if (!window.speechSynthesis) return;
        const u = new SpeechSynthesisUtterance(part), hindi = HINDI.test(part), voice = speechSynthesis.getVoices().find((v) => (hindi ? /^hi/i : /^en[-_]IN/i).test(v.lang)); u.lang = hindi ? "hi-IN" : "en-IN"; u.pitch = 1.15; if (voice) u.voice = voice;
        u.onstart = () => { spoke = true; clearTimeout(late.current); late.current = setTimeout(done, 3000 + n * 560); move(() => babble(performance.now() / 1000)); }; u.onend = () => { if (spoke) { clearTimeout(late.current); done(); } };
        words.current = u; speechSynthesis.speak(u);
      });
      void (async () => {
        // The first sentence is asked for by itself, so it can be heard while the rest is still being made.
        const parts = inPieces(text), voices = parts.map((p) => (free ? null : fetchVoice(p)));
        for (const [i, part] of parts.entries()) {
          const blob = await voices[i]!; if (!live()) return; if (!blob || !(await recorded(blob))) { if (!live()) return; await browser(part); } if (!live()) return; call.current(0);
        }
        cut.current = null; hush(); resolve(true);
      })();
    });
  }, [hush]);
  useEffect(() => hush, [hush]);
  return { say, hush, wake };
}
