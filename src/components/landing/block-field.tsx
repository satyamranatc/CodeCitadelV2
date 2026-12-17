"use client";
import { useEffect, useRef } from "react";

const W = 46, H = 23, TALL = 74, ROOM = TALL + 30;
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((x, i) => Math.round(x + (b[i]! - x) * t)).join()})`;
const LOW = [[67, 62, 168], [50, 46, 138], [42, 38, 120]], HIGH = [[199, 210, 254], [129, 140, 248], [99, 102, 241]], GOLD = [[253, 211, 106], [245, 158, 11], [217, 119, 6]];

/**
 * The ground the citadel is built on. Blocks rise under the pointer, a tap sends a ring through them, and the tallest one smiles.
 * Drawn on a plain canvas, only while it is on screen. With less motion it is drawn once and stays.
 */
export function BlockField({ className }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!, g = canvas.getContext("2d");
    if (!g) return;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let w = 0, h = 0, frame = 0, on = false, touched = -9999, x = 0, y = 0, px = 0, py = 0, tiles: { x: number; y: number; z: number }[] = [], rings: { x: number; y: number; at: number }[] = [];
    const size = () => {
      const dpr = Math.min(devicePixelRatio, 2); w = canvas.clientWidth; h = canvas.clientHeight; canvas.width = w * dpr; canvas.height = h * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0);
      tiles = []; for (let r = 0; r * (H / 2) < h; r++) for (let c = -1; c * W < w + W; c++) tiles.push({ x: c * W + (r % 2 ? W / 2 : 0), y: ROOM + r * (H / 2), z: 0 });
      if (!x) { x = px = w * 0.72; y = py = ROOM + (h - ROOM) * 0.45; }
      draw(performance.now());
    };
    const draw = (t: number) => {
      const idle = t - touched > 2600;
      if (idle && !still) { px = w * (0.5 + 0.36 * Math.sin(t / 3100)); py = ROOM + (h - ROOM) * (0.45 + 0.25 * Math.cos(t / 2300)); }
      const ease = idle ? 0.03 : 0.16; x += (px - x) * ease; y += (py - y) * ease;
      rings = rings.filter((r) => t - r.at < 1700);
      g.clearRect(0, 0, w, h);
      let top = tiles[0]!;
      for (const b of tiles) {
        const d2 = ((b.x - x) / 88) ** 2 + ((b.y - y) / 46) ** 2; let z = Math.exp(-d2);
        for (const r of rings) { const age = (t - r.at) / 1000, d = Math.hypot(b.x - r.x, (b.y - r.y) * 2); z += Math.exp(-(((d - age * 420) / 48) ** 2)) * 0.62 * (1 - age / 1.7); }
        b.z = Math.min(1, z); if (b.z > top.z) top = b;
      }
      for (const b of tiles) {
        const gold = b === top && b.z > 0.5, /* The tallest stands clear of the rest, so its face is never hidden. */ up = b.z * TALL + (gold ? 24 : 0), at = b.y - up, c = [0, 1, 2].map((i) => (gold ? mix(GOLD[i]!, GOLD[i]!, 0) : mix(LOW[i]!, HIGH[i]!, b.z * 0.9)));
        const face = (fill: string, ...p: [number, number][]) => { g.fillStyle = fill; g.beginPath(); p.forEach(([a, e], i) => (i ? g.lineTo(a, e) : g.moveTo(a, e))); g.closePath(); g.fill(); }, s = 1.2, l = b.x - W / 2 + s, r = b.x + W / 2 - s, m = at + H / 2 - s / 2, base = up + 5;
        face(c[1]!, [l, at], [b.x, m], [b.x, m + base], [l, at + base]); face(c[2]!, [b.x, m], [r, at], [r, at + base], [b.x, m + base]); face(c[0]!, [b.x, at - H / 2 + s / 2], [r, at], [b.x, m], [l, at]);
        if (gold) { g.fillStyle = g.strokeStyle = "#1e1b4b"; const fy = at + 20; for (const e of [-8, 8]) { g.beginPath(); g.arc(b.x + e, fy, 2.5, 0, 7); g.fill(); } g.lineWidth = 2.2; g.lineCap = "round"; g.beginPath(); g.arc(b.x, fy + 3.5, 4.5, 0.35, Math.PI - 0.35); g.stroke(); }
      }
    };
    const loop = (t: number) => { draw(t); frame = on ? requestAnimationFrame(loop) : 0; };
    const spot = (e: PointerEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
    const move = (e: PointerEvent) => { const p = spot(e); if (p.y < -60 || p.y > h + 40) return; px = p.x; py = Math.max(ROOM, p.y); touched = performance.now(); };
    const tap = (e: PointerEvent) => { const p = spot(e); rings.push({ ...p, at: performance.now() }); if (rings.length > 4) rings.shift(); move(e); };
    const sized = new ResizeObserver(size); sized.observe(canvas);
    if (still) return () => sized.disconnect();
    const seen = new IntersectionObserver(([e]) => { on = e!.isIntersecting; if (on && !frame) frame = requestAnimationFrame(loop); (on ? addEventListener : removeEventListener)("pointermove", move as EventListener, { passive: true }); });
    seen.observe(canvas); canvas.addEventListener("pointerdown", tap);
    return () => { on = false; cancelAnimationFrame(frame); seen.disconnect(); sized.disconnect(); removeEventListener("pointermove", move); canvas.removeEventListener("pointerdown", tap); };
  }, []);
  return <canvas ref={ref} aria-hidden className={className} />;
}
