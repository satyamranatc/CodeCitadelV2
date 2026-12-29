"use client";

import { useEffect, useRef } from "react";

const ATLAS_SRC = "/sakura/petals-atlas.webp?v=2";
const COLS = 4;
const ROWS = 2;
const PETAL_COUNT = 22;

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  tileCol: number;
  tileRow: number;
  rot: number;
  vRot: number;
  tilt: number;
  vTilt: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  depth: number;
}

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makePetals(w: number, h: number): Petal[] {
  const out: Petal[] = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const depth = i < 7 ? 0 : i < 18 ? 1 : 2; // far, mid, foreground
    const tile = i % (COLS * ROWS);
    const baseSize = depth === 0 ? 11 + seeded(i, 1) * 5 : depth === 1 ? 16 + seeded(i, 2) * 8 : 24 + seeded(i, 3) * 8;
    const speed = depth === 0 ? 18 + seeded(i, 4) * 10 : depth === 1 ? 28 + seeded(i, 5) * 16 : 38 + seeded(i, 6) * 16;
    out.push({
      x: seeded(i, 7) * (w + 80) - 40,
      y: seeded(i, 8) * (h + 60) - 30,
      vx: speed * (0.85 + seeded(i, 9) * 0.35),
      vy: speed * (0.28 + seeded(i, 10) * 0.24),
      size: baseSize,
      tileCol: tile % COLS,
      tileRow: Math.floor(tile / COLS),
      rot: seeded(i, 11) * Math.PI * 2,
      vRot: (seeded(i, 12) - 0.5) * 1.4,
      tilt: seeded(i, 13) * Math.PI * 2,
      vTilt: 0.9 + seeded(i, 14) * 1.3,
      swayPhase: seeded(i, 15) * Math.PI * 2,
      swayAmp: 7 + seeded(i, 16) * 11,
      alpha: depth === 0 ? 0.34 + seeded(i, 17) * 0.14 : depth === 1 ? 0.54 + seeded(i, 18) * 0.2 : 0.42 + seeded(i, 19) * 0.18,
      depth,
    });
  }
  return out;
}

/**
 * Serene cherry blossom canopy + drifting petals for the dashboard Hero card (all user roles).
 * Pure ambient spring breeze — no mouse/cursor interaction, pauses when offscreen or tab is hidden.
 */
export function HeroSakura() {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saving) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let disposed = false;
    let visible = true;
    let raf = 0;
    let width = Math.max(1, host.clientWidth);
    let height = Math.max(1, host.clientHeight);
    let dpr = Math.min(2, window.devicePixelRatio || 1);
    let petals = makePetals(width, height);
    let lastTime = 0;

    const resize = () => {
      width = Math.max(1, host.clientWidth);
      height = Math.max(1, host.clientHeight);
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const img = new Image();
    img.decoding = "async";
    img.src = ATLAS_SRC;

    const tick = (now: number) => {
      if (disposed || !visible || document.hidden) {
        raf = 0;
        lastTime = 0;
        return;
      }
      if (!lastTime) lastTime = now;
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      ctx.clearRect(0, 0, width, height);

      if (img.complete && img.naturalWidth > 0) {
        const tileW = img.naturalWidth / COLS;
        const tileH = img.naturalHeight / ROWS;
        const t = now * 0.001;
        const gust = 1 + 0.22 * Math.sin(t * 0.55) + 0.1 * Math.sin(t * 1.35);

        for (let i = 0; i < petals.length; i++) {
          const p = petals[i]!;
          p.x += p.vx * gust * dt;
          p.y += (p.vy + Math.sin(t * 1.4 + p.swayPhase) * p.swayAmp) * dt;
          p.rot += p.vRot * dt;
          p.tilt += p.vTilt * dt;

          // Wrap smoothly back to upper-left breeze origin when drifting off the right or bottom edge.
          if (p.x > width + 36 || p.y > height + 36) {
            if (seeded(i, Math.floor(t * 10) + 1) < 0.65) {
              p.x = -24 - seeded(i, 21) * 40;
              p.y = seeded(i, Math.floor(now) % 97) * height * 0.72 - 12;
            } else {
              p.x = seeded(i, Math.floor(now) % 89) * width * 0.65 - 20;
              p.y = -24 - seeded(i, 22) * 20;
            }
          }

          const squashY = 0.34 + 0.66 * Math.abs(Math.cos(p.tilt));
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, squashY);
          ctx.drawImage(
            img,
            p.tileCol * tileW,
            p.tileRow * tileH,
            tileW,
            tileH,
            -p.size * 0.5,
            -p.size * 0.5,
            p.size,
            p.size,
          );
          ctx.restore();
        }
      }

      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (disposed || raf || !visible || document.hidden) return;
      lastTime = 0;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
      lastTime = 0;
    };

    img.onload = start;
    if (img.complete) start();

    const ro = new ResizeObserver(() => {
      const prevW = width;
      resize();
      if (Math.abs(width - prevW) > 120) petals = makePetals(width, height);
    });
    ro.observe(host);

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = Boolean(entry?.isIntersecting);
        if (visible) start();
        else stop();
      },
      { threshold: 0.05 },
    );
    io.observe(host);

    const onVisibility = () => {
      if (document.hidden) stop();
      else if (visible) start();
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      disposed = true;
      stop();
      ro.disconnect();
      io.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div ref={hostRef} aria-hidden className="pointer-events-none absolute inset-0 -z-[5] overflow-hidden">
      {/* Anchored lavender Sakura bough framing the upper-left corner, softly masked to keep headline text crisp */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sakura/branch-main.webp?v=2"
        alt=""
        decoding="async"
        className="absolute -top-3 -left-3 w-[64%] max-w-[24rem] origin-top-left select-none opacity-40 brightness-135 saturate-90 [mask-image:radial-gradient(ellipse_85%_82%_at_14%_10%,black_32%,transparent_84%)]"
      />
      {/* Subtle bottom-left blossom bokeh accent */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sakura/branch-fg-bokeh.webp?v=2"
        alt=""
        decoding="async"
        className="absolute -bottom-3 -left-3 hidden w-[30%] max-w-[13rem] origin-bottom-left select-none opacity-25 brightness-135 sm:block [mask-image:radial-gradient(ellipse_80%_80%_at_16%_88%,black_30%,transparent_82%)]"
      />
      {/* Gentle drifting Sakura petals (no cursor/mouse effect) */}
      <canvas ref={canvasRef} className="absolute inset-0 size-full brightness-125" />
    </div>
  );
}
