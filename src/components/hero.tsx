import type { ReactNode } from "react";
import { CodeCube } from "./citadel";
import { DayStage } from "./day-stage";
import { Buddy } from "./exam-report";
import "./hero.css";

/** The blocks coming down the light: which language, how far from its middle, how big, how slow, and when. */
const FALLING: [name: string, x: number, size: number, seconds: number, wait: number][] = [
  ["Python", -34, 46, 13, 0], ["JavaScript", 46, 34, 16, -5], ["React", -62, 28, 18, -11], ["Java", 18, 30, 15, -9], ["SQL", 70, 26, 19, -15],
];

/**
 * The top of the landing page. A beam of light falls on the little citadel and spreads along the top of the app,
 * which plays a student's day. The light is only CSS, so it paints with the page and needs no JavaScript.
 */
export function Hero({ children }: { children: ReactNode }) {
  return (
    <section className="hero">
      <div className="hero-words">{children}</div>
      <div className="hero-app">
        <div aria-hidden className="beam">
          <span className="beam-wide" /><span className="beam-mid" /><span className="beam-core" />
          {FALLING.map(([name, x, size, seconds, wait]) => <span key={name} className="beam-block" style={{ left: `calc(50% + ${x - size / 2}px)`, width: size, animationDuration: `${seconds}s`, animationDelay: `${wait}s` }}><CodeCube name={name} className="w-full" /></span>)}
          <span className="beam-flare" /><span className="beam-hot" />
        </div>
        <Buddy mood="great" className="hero-buddy" />
        <span aria-hidden className="hero-rim" />
        <DayStage />
      </div>
    </section>
  );
}
