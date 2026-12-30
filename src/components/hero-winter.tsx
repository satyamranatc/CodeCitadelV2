"use client";

import { useEffect, useRef } from "react";

const ATLAS_SRC = "/sakura/petals-atlas.webp?v=2";
const COLS = 4;
const ROWS = 2;
const FLAKE_COUNT = 34;
const PETAL_COUNT = 16;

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

interface WinterPetal {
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
}

function seeded(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function makeFlakes(w: number, h: number): SnowFlake[] {
  const out: SnowFlake[] = [];
  for (let i = 0; i < FLAKE_COUNT; i++) {
    const depth: 0 | 1 | 2 = i < 14 ? 0 : i < 28 ? 1 : 2;
    const size =
      depth === 0
        ? 1.7 + seeded(i, 1) * 1.7
        : depth === 1
          ? 4.0 + seeded(i, 2) * 3.5
          : 9.0 + seeded(i, 3) * 7.0;
    const vy =
      depth === 0
        ? 12 + seeded(i, 4) * 9
        : depth === 1
          ? 18 + seeded(i, 5) * 13
          : 23 + seeded(i, 6) * 13;
    out.push({
      x: seeded(i, 7) * (w + 40) - 20,
      y: seeded(i, 8) * (h + 40) - 20,
      vx: 7 + seeded(i, 9) * 11,
      vy,
      size,
      rot: seeded(i, 10) * Math.PI * 2,
      vRot: (seeded(i, 11) - 0.5) * 0.75,
      swayPhase: seeded(i, 12) * Math.PI * 2,
      swayAmp: 6 + seeded(i, 13) * 10,
      alpha:
        depth === 0
          ? 0.34 + seeded(i, 14) * 0.24
          : depth === 1
            ? 0.58 + seeded(i, 15) * 0.28
            : 0.22 + seeded(i, 16) * 0.16,
      depth,
    });
  }
  return out;
}

function makeWinterPetals(w: number, h: number): WinterPetal[] {
  const out: WinterPetal[] = [];
  for (let i = 0; i < PETAL_COUNT; i++) {
    const depth = i < 5 ? 0 : i < 13 ? 1 : 2;
    const tile = i % (COLS * ROWS);
    const size = depth === 0 ? 11 + seeded(i, 31) * 5 : depth === 1 ? 15 + seeded(i, 32) * 7 : 22 + seeded(i, 33) * 7;
    const speed = depth === 0 ? 16 + seeded(i, 34) * 9 : depth === 1 ? 25 + seeded(i, 35) * 14 : 34 + seeded(i, 36) * 14;
    out.push({
      x: seeded(i, 37) * (w + 80) - 40,
      y: seeded(i, 38) * (h + 60) - 30,
      vx: speed * (0.8 + seeded(i, 39) * 0.35),
      vy: speed * (0.32 + seeded(i, 40) * 0.24),
      size,
      tileCol: tile % COLS,
      tileRow: Math.floor(tile / COLS),
      rot: seeded(i, 41) * Math.PI * 2,
      vRot: (seeded(i, 42) - 0.5) * 1.3,
      tilt: seeded(i, 43) * Math.PI * 2,
      vTilt: 0.85 + seeded(i, 44) * 1.2,
      swayPhase: seeded(i, 45) * Math.PI * 2,
      swayAmp: 7 + seeded(i, 46) * 10,
      alpha: depth === 0 ? 0.32 + seeded(i, 47) * 0.14 : depth === 1 ? 0.52 + seeded(i, 48) * 0.18 : 0.38 + seeded(i, 49) * 0.16,
    });
  }
  return out;
}

/** Creates an offscreen frost-white & glacial sky-blue winter blossom sprite sheet from the macro petal atlas. */
function tintWinterAtlas(img: HTMLImageElement): HTMLCanvasElement | null {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  if (!w || !h) return null;
  const off = document.createElement("canvas");
  off.width = w;
  off.height = h;
  const octx = off.getContext("2d");
  if (!octx) return null;
  octx.drawImage(img, 0, 0);
  try {
    const data = octx.getImageData(0, 0, w, h);
    const d = data.data;
    for (let i = 0; i < d.length; i += 4) {
      const a = d[i + 3]!;
      if (a === 0) continue;
      // Convert to luminous snowdrop-white & glacial frost-blue preserving organic petal shading
      const lum = (d[i]! * 0.299 + d[i + 1]! * 0.587 + d[i + 2]! * 0.114) / 255;
      const shade = Math.min(1, 0.58 + lum * 0.48);
      d[i] = Math.round(218 * shade);
      d[i + 1] = Math.round(238 * shade);
      d[i + 2] = Math.round(255 * shade);
    }
    octx.putImageData(data, 0, 0);
  } catch {
    return null;
  }
  return off;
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
 * Serene Indian-winter snowfall + frosted winter flower petals for the dashboard Hero card (all roles).
 * Pure ambient winter breeze — no cursor interaction, pauses offscreen and on hidden tabs.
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
    let petals = makeWinterPetals(width, height);
    let frostAtlas: HTMLCanvasElement | null = null;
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
    img.onload = () => {
      if (!disposed) frostAtlas = tintWinterAtlas(img);
    };
    img.src = ATLAS_SRC;
    if (img.complete && img.naturalWidth > 0) frostAtlas = tintWinterAtlas(img);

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
      const breeze = 1 + 0.24 * Math.sin(t * 0.5) + 0.08 * Math.sin(t * 1.25);

      // 1. Drifting frosted winter flower petals
      if (frostAtlas) {
        const tileW = frostAtlas.width / COLS;
        const tileH = frostAtlas.height / ROWS;
        for (let i = 0; i < petals.length; i++) {
          const p = petals[i]!;
          p.x += p.vx * breeze * dt;
          p.y += (p.vy + Math.sin(t * 1.35 + p.swayPhase) * p.swayAmp) * dt;
          p.rot += p.vRot * dt;
          p.tilt += p.vTilt * dt;

          if (p.x > width + 36 || p.y > height + 36) {
            if (seeded(i, Math.floor(t * 10) + 1) < 0.62) {
              p.x = -24 - seeded(i, 51) * 36;
              p.y = seeded(i, Math.floor(now) % 97) * height * 0.72 - 12;
            } else {
              p.x = seeded(i, Math.floor(now) % 89) * width * 0.65 - 20;
              p.y = -24 - seeded(i, 52) * 20;
            }
          }

          const squashY = 0.34 + 0.66 * Math.abs(Math.cos(p.tilt));
          ctx.save();
          ctx.globalAlpha = p.alpha;
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.scale(1, squashY);
          ctx.drawImage(
            frostAtlas,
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

      // 2. Drifting 3-layer snowflakes (fine snow dust, 6-branch dendritic crystals, foreground bokeh)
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
      if (Math.abs(width - prevW) > 120) {
        flakes = makeFlakes(width, height);
        petals = makeWinterPetals(width, height);
      }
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
      {/* Frost-kissed silver-ice winter blossom canopy framing the upper-left corner */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sakura/branch-main.webp?v=2"
        alt=""
        decoding="async"
        className="absolute -top-3 -left-3 w-[64%] max-w-[24rem] origin-top-left select-none opacity-44 brightness-165 contrast-95 hue-rotate-[-34deg] saturate-45 [mask-image:radial-gradient(ellipse_85%_82%_at_14%_10%,black_32%,transparent_84%)]"
      />
      {/* Subtle bottom-left frosted winter flower bokeh accent */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/sakura/branch-fg-bokeh.webp?v=2"
        alt=""
        decoding="async"
        className="absolute -bottom-3 -left-3 hidden w-[30%] max-w-[13rem] origin-bottom-left select-none opacity-26 brightness-165 hue-rotate-[-34deg] saturate-45 sm:block [mask-image:radial-gradient(ellipse_80%_80%_at_16%_88%,black_30%,transparent_82%)]"
      />
      {/* Gentle drifting snowfall & frosted winter flower petals (no cursor effect) */}
      <canvas ref={canvasRef} className="absolute inset-0 size-full" />
    </div>
  );
}
