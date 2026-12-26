"use client";
import { herVoice, voiceOf } from "@/lib/check-in";
import { taste } from "./live-call";
import { SILENCE } from "./voice-pick";

/** Softer than the teacher, who is speaking too. An iPhone sets the volume with its buttons only. */
const VOLUME = 0.7;
/** A question that comes long after its bubble only disturbs, so then it stays unsaid. */
const LATE_MS = 2500;
/** Longer than either question. Some browsers never say that they have finished. */
const LONG_MS = 6000;
type Player = HTMLAudioElement & { setSinkId?: (id: string) => Promise<void> };
let player: Player | null = null;

/** Belongs in a tap: phones only let a page speak through a player that a touch began. */
export function wakeVoice() { if (player) return; player = new Audio(SILENCE); void player.play().catch(() => {}); }

/**
 * One line, said on this device only. It never touches the call, so nobody else in the class can get it. It starts to load at once, and `say` speaks it:
 * the recording, or the browser's own voice while there is none. Wherever sound can't start it stays silent, because the words are on screen anyway.
 */
export function readyVoice(line: string, /** True while it can be heard, so that the mouth moves. */ talking: (on: boolean) => void) {
  const a = (player ??= new Audio() as Player), { speaker } = taste(); let over = false, late: ReturnType<typeof setTimeout> | undefined, own: SpeechSynthesisUtterance | null = null;
  const stop = () => {
    if (over) return;
    over = true; clearTimeout(late); a.onplaying = a.onended = null; a.pause();
    if (own) { own.onstart = own.onend = own.onerror = null; speechSynthesis.cancel(); }
    talking(false);
  };
  const started = () => { if (over) return; clearTimeout(late); late = setTimeout(stop, LONG_MS); talking(true); };
  window.speechSynthesis?.getVoices(); // Chrome only starts to look for its voices when it is asked the first time.
  a.src = voiceOf(line); a.volume = VOLUME; a.onplaying = started; a.onended = stop;
  // The same speaker as the class. If that one is gone, the class has moved to the usual one as well.
  const placed = Promise.resolve(a.setSinkId?.(speaker)).catch(() => {});
  const browser = () => {
    // This voice always comes from the usual speaker. Whoever chose headphones for the class would have it fill the room.
    if (!window.speechSynthesis || (speaker && speaker !== "default")) return stop();
    const voice = herVoice(speechSynthesis.getVoices()); own = new SpeechSynthesisUtterance(line);
    own.lang = voice?.lang ?? "en-IN"; own.pitch = 1.15; own.volume = VOLUME; if (voice) own.voice = voice;
    own.onstart = started; own.onend = own.onerror = stop; speechSynthesis.speak(own);
  };
  return {
    stop,
    say: () => {
      if (over) return;
      late = setTimeout(stop, LATE_MS);
      // Without a recording the browser says it can't read the file. Any other no means that it wants a tap first, and its own voice would want one too.
      void placed.then(() => { if (!over) return a.play(); }).catch((e: unknown) => { if (over) return; if ((e as Error)?.name === "NotSupportedError") browser(); else stop(); });
    },
  };
}
