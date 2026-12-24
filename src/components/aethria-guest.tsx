"use client";
import { AethriaMascot } from "./aethria-mascot";
import { chime } from "./chime";

/** Heard by the castle's 3D scene: its blocks ripple outwards and the languages fly round. */
export const STRIKE = "citadel-strike";
const strike = () => dispatchEvent(new Event(STRIKE));

/** Aethria on the castle's tallest tower. It drops in once the castle has built itself, and the blocks ripple then and on every tap. */
export function AethriaGuest() {
  return (
    <div className="guest-square"><div data-guest data-resident className="guest-spot">
      <div className="guest-land" onAnimationStart={(e) => { if (e.animationName === "guest-land") strike(); }} onClick={(e) => { if (!(e.target as Element).closest("button")) return; strike(); chime("strike"); }}>
        <AethriaMascot quiet stage="silent" className="pointer-events-auto w-full" />
      </div>
    </div></div>
  );
}
