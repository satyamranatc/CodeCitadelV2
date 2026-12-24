"use client";
import { useSyncExternalStore } from "react";
import { setSound, soundOn, watchSound } from "./chime";
import { Volume, VolumeOff } from "./icons";

/** Turns the landing page's sounds off and on, and remembers it. */
export function SoundButton() {
  const on = useSyncExternalStore(watchSound, soundOn, () => true), Icon = on ? Volume : VolumeOff;
  return <button type="button" aria-label="Sounds" aria-pressed={on} title={on ? "Turn sounds off" : "Turn sounds on"} onClick={() => setSound(!on)} className="fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 grid size-11 place-items-center rounded-full border border-line bg-surface text-muted transition-colors hover:text-ink print:hidden"><Icon className="size-5" /></button>;
}
