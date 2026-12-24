"use client";
import { AethriaMascot } from "./aethria-mascot";
import { chime } from "./chime";

/** Heard by the castle's 3D scene: its beam flares and its blocks ripple outwards. */
export const STRIKE = "citadel-strike";
const strike = () => dispatchEvent(new Event(STRIKE));

/** Aethria on the castle's tallest tower. It comes down the beam once the castle has built itself, and a tap on it calls the beam again. */
export function AethriaGuest() {
  return (
    <div className="guest-square"><div data-guest data-resident className="guest-spot">
      <div className="guest-land" onAnimationStart={(e) => { if (e.animationName === "guest-land") strike(); }} onClick={(e) => { if (!(e.target as Element).closest("button")) return; strike(); chime("beam"); }}>
        <AethriaMascot quiet stage="silent" className="pointer-events-auto w-full" />
      </div>
    </div></div>
  );
}
