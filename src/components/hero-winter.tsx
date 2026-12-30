"use client";

import { useEffect, useRef } from "react";

const FLAKE_COUNT = 38;

interface SnowFlake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  rot: number;
  vRot: number;
  swayPhase: number;
  swayAmp: number;
  alpha: number;
  depth: 0 | 1 | 2; // 0 = fine snow dust, 1 = crisp 6-point crystal, 2 = soft foreground bokeh
}

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeFlakes(w: number, h: number): SnowFlake[] {
  const out: SnowFlake[] = [];
  for (let i = 0; i < FLAKE_COUNT; i++) {
    const depth: 0 | 1 | 2 = i < 16 ? 0 : i < 31 ? 1 : 2;
    const size =
      depth === 0
        ? 1.8 + seeded(i, 1) * 1.8
        : depth === 1
          ? 4.2 + seeded(i, 2) * 3.6
          : 9.5 + seeded(i, 3) * 7.5;
    const vy =
      depth === 0
        ? 12 + seeded(i, 4) * 9
        : depth === 1
          ? 18 + seeded(i, 5) * 13
          : 24 + seeded(i, 6) * 14;
    out.push({
      x: seeded(i, 7) * (w + 40) - 20,
      y: seeded(i, 8) * (h + 40) - 20,
      vx: 6 + seeded(i, 9) * 10,
      vy,
      size,
      rot: seeded(i, 10) * Math.PI * 2,
      vRot: (seeded(i, 11) - 0.5) * 0.75,
      swayPhase: seeded(i, 12) * Math.PI * 2,
      swayAmp: 6 + seeded(i, 13) * 10,
      alpha:
        depth === 0
          ? 0.34 + seeded(i, 14) * 0.25
          : depth === 1
            ? 0.58 + seeded(i, 15) * 0.28
            : 0.22 + seeded(i, 16) * 0.16,
      depth,
    });
  }
  return out;
}

function drawCrystal(ctx: CanvasRenderingContext2D, r: number) {
  ctx.lineCap = "round";
  ctx.lineWidth = Math.max(0.85, r * 0.16);
  ctx.strokeStyle = "rgba(232, 244, 255, 0.96)";
  ctx.beginPath();
  for (let k = 0; k < 6; k++) {
    const a = (k * Math.PI) / 3;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    ctx.moveTo(0, 0);
    ctx.lineTo(ca * r, sa * r);
    // Tiny ice barb near tip
    const bx = ca * r * 0.62;
    const by = sa * r * 0.62;
    const bLen = r * 0.32;
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a + 0.65) * bLen, by + Math.sin(a + 0.65) * bLen);
    ctx.moveTo(bx, by);
    ctx.lineTo(bx + Math.cos(a - 0.65) * bLen, by + Math.sin(a - 0.65) * bLen);
  }
  ctx.stroke();
}

/**
 * Serene Indian-winter snowfall + frosted canopy silhouette for the dashboard Hero card (all roles).
 * Pure ambient snowfall — no cursor interaction, pauses offscreen and on hidden tabs.
 */
export function HeroWinter() {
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
    let flakes = makeFlakes(width, height);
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
      const t = now * 0.001;
      const breeze = 1 + 0.28 * Math.sin(t * 0.45);

      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]!;
        f.x += (f.vx * breeze + Math.sin(t * 1.15 + f.swayPhase) * f.swayAmp) * dt;
        f.y += f.vy * dt;
        f.rot += f.vRot * dt;

        if (f.y > height + 24 || f.x > width + 24) {
          if (seeded(i, Math.floor(t * 7) + 3) < 0.78) {
            f.x = seeded(i, Math.floor(now) % 97) * (width + 40) - 20;
            f.y = -14 - seeded(i, 21) * 18;
          } else {
            f.x = -14 - seeded(i, 22) * 16;
            f.y = seeded(i, Math.floor(now) % 83) * height * 0.65;
          }
        }

        ctx.save();
        ctx.globalAlpha = f.alpha;
        ctx.translate(f.x, f.y);

        if (f.depth === 0) {
          ctx.fillStyle = "#e8f4ff";
          ctx.beginPath();
          ctx.arc(0, 0, f.size, 0, Math.PI * 2);
          ctx.fill();
        } else if (f.depth === 1) {
          ctx.rotate(f.rot);
          drawCrystal(ctx, f.size);
        } else {
          const g = ctx.createRadialGradient(0, 0, 0, 0, 0, f.size);
          g.addColorStop(0, "rgba(255, 255, 255, 0.92)");
          g.addColorStop(0.55, "rgba(210, 234, 255, 0.45)");
          g.addColorStop(1, "rgba(186, 220, 255, 0)");
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, f.size, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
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

    start();

    const ro = new ResizeObserver(() => {
      const prevW = width;
      resize();
      if (Math.abs(width - prevW) > 120) flakes = makeFlakes(width, height);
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
      {/* Subtle cool winter frost sheen along the upper edge */}
      <div
        className="absolute inset-0"
        style={{
          background:
            "radial-gradient(ellipse 72% 48% at 18% 0%, rgba(186, 230, 253, 0.24), transparent 72%), radial-gradient(ellipse 55% 42% at 88% 100%, rgba(224, 242, 254, 0.14), transparent 70%)",
        }}
      />
      {/* Frost-kissed silver-ice upper-left canopy silhouette */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sakura/branch-main.webp?v=2"
        alt=""
        decoding="async"
        className="absolute -top-3 -left-3 w-[64%] max-w-[24rem] origin-top-left select-none opacity-42 brightness-175 contrast-95 saturate-30 [mask-image:radial-gradient(ellipse_85%_82%_at_14%_10%,black_32%,transparent_84%)]"
      />
      {/* Gentle drifting snowfall & dendritic ice crystals (no cursor effect) */}
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
