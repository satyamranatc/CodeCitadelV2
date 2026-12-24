"use client";
import { lean, settle, type Held } from "@/lib/tilt";

type Ask = typeof DeviceOrientationEvent & { requestPermission?: () => Promise<"granted" | "denied"> };
const hearers = new Set<(x: number, y: number) => void>();
let usual: Held | null = null, frame = 0, now: Held | null = null;
const tell = () => {
  frame = 0; if (!now) return;
  usual = usual ? settle(usual, now) : now;
  const { x, y } = lean(now, usual, screen.orientation?.angle ?? 0);
  hearers.forEach((f) => f(x, y));
};
const felt = (e: DeviceOrientationEvent) => { if (e.beta === null || e.gamma === null) return; now = { beta: e.beta, gamma: e.gamma }; frame ||= requestAnimationFrame(tell); };

/** Hears how a phone or tablet leans, from -1 to 1 each way. Never on a computer, nor for people who prefer less motion. */
export function onTilt(f: (x: number, y: number) => void) {
  if (!matchMedia("(pointer: coarse)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  hearers.add(f); if (hearers.size === 1) addEventListener("deviceorientation", felt, { passive: true });
  return () => { hearers.delete(f); if (hearers.size) return; removeEventListener("deviceorientation", felt); cancelAnimationFrame(frame); frame = 0; usual = now = null; };
}
let asked = false;
/** iPhones only share this after a tap and a yes. Asked once per visit. Everywhere else it already works. */
export function askTilt() {
  if (asked || typeof DeviceOrientationEvent === "undefined" || !hearers.size) return;
  asked = true; void (DeviceOrientationEvent as Ask).requestPermission?.().catch(() => {});
}
