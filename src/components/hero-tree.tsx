"use client";
import { useEffect, useRef } from "react";
import { cx } from "./ui";
import type { Season } from "@/lib/cherry-tree";

/* The picture is moved a little, never redrawn. The bough bends as a whole, its far end the most, and the twigs nod on top of
   that, strongly in a gust and hardly at all in a lull. The wind is worked out at a net of points, not for every dot of the
   screen, so the smallest graphics chip can do it. */
const COLS = 48, ROWS = 24;
const BEND = `precision highp float; attribute vec2 a; uniform float t; varying vec2 v;
float h(float p) { p = fract(p * .1031); p *= p + 33.33; return fract(p * (p + p)); }
float w(float x) { float i = floor(x), f = x - i; return mix(h(i), h(i + 1.), f * f * (3. - 2. * f)); }
void main() {
  vec2 p = vec2(a.x, 1. - a.y); float rise = min(1., t / 3.), far = smoothstep(.02, 1., length((p - vec2(0., .5)) * vec2(1., .48))), front = w(t * .5 - p.x * 1.15 + p.y * .2 + 20.), gust = front * front * (.45 + .9 * w(t * .11 + 9.));
  float bend = ((gust - .22) * .05 + (w(t * .31 - p.x * .5 + 60.) - .5) * .014) * far, lively = (.25 + far) * (.12 + gust * 1.5);
  vec2 nod = vec2(sin(t * 1.9 + p.x * 19. + p.y * 8.) + .6 * sin(t * 3.1 - p.y * 17. + p.x * 7.), sin(t * 2.2 + p.x * 14. - p.y * 11.) + .6 * sin(t * 3.7 + p.x * 23.)) * .0024 * lively;
  v = p - (vec2(-bend * .22, bend * 1.6) + nod * vec2(1., 2.08)) * rise; gl_Position = vec4(a * 2. - 1., 0., 1.);
}`;
const LOOK = "precision mediump float; uniform sampler2D tree; varying highp vec2 v; void main() { gl_FragColor = v.x < 0. || v.y < 0. || v.x > 1. || v.y > 1. ? vec4(0.) : texture2D(tree, v); }";

/** The cherry tree of the landing page, for the box on the dashboard: one small picture that moves in the wind. It rests while nobody can see it. */
export function HeroTree({ season, big, className }: { season: Season; /** For a whole window: a sharper picture, where the screen is wide enough to show it. */ big?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const box = host.current, picture = img.current, saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!box || !picture || saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false, frame = 0, seen = true, last = 0, stop = () => {};
    const start = () => {
      if (gone) return; const canvas = document.createElement("canvas"), g = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); if (!g) return;
      const make = (type: number, text: string) => { const s = g.createShader(type)!; g.shaderSource(s, text); g.compileShader(s); return s; }, p = g.createProgram()!; g.attachShader(p, make(g.VERTEX_SHADER, BEND)); g.attachShader(p, make(g.FRAGMENT_SHADER, LOOK)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return;
      const net: number[] = [], order: number[] = []; for (let y = 0; y <= ROWS; y++) for (let x = 0; x <= COLS; x++) { net.push(x / COLS, y / ROWS); if (x < COLS && y < ROWS) { const o = y * (COLS + 1) + x; order.push(o, o + 1, o + COLS + 1, o + 1, o + COLS + 2, o + COLS + 1); } }
      g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(net), g.STATIC_DRAW); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, new Uint16Array(order), g.STATIC_DRAW); const a = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, picture); for (const [k, x] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, x);
      let stale = false, t = 0; const time = g.getUniformLocation(p, "t"), size = () => { const d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.max(1, Math.round(box.clientWidth * d)); canvas.height = Math.max(1, Math.round(box.clientHeight * d)); g.viewport(0, 0, canvas.width, canvas.height); };
      // Thirty pictures a second are plenty for a tree in a light wind.
      const draw = (now: number) => { frame = requestAnimationFrame(draw); if (now - last < 30) return; t += Math.min(0.1, (now - last) / 1000); last = now; if (stale) { stale = false; size(); } g.uniform1f(time, t); g.drawElements(g.TRIANGLES, order.length, g.UNSIGNED_SHORT, 0); if (picture.style.opacity !== "0") picture.style.opacity = "0"; }, run = () => { cancelAnimationFrame(frame); if (seen && !document.hidden) frame = requestAnimationFrame(draw); };
      // A canvas is empty from the moment it gets a new size, so that waits until the next picture is about to be drawn.
      const watch = new ResizeObserver(() => { stale = true; }), eye = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; run(); }), lost = () => { cancelAnimationFrame(frame); picture.style.opacity = ""; canvas.remove(); };
      canvas.className = "absolute inset-0 size-full"; canvas.addEventListener("webglcontextlost", lost); size(); box.append(canvas); watch.observe(box); eye.observe(box); document.addEventListener("visibilitychange", run);
      stop = () => { cancelAnimationFrame(frame); watch.disconnect(); eye.disconnect(); document.removeEventListener("visibilitychange", run); canvas.removeEventListener("webglcontextlost", lost); picture.style.opacity = ""; canvas.remove(); g.getExtension("WEBGL_lose_context")?.loseContext(); };
    };
    // The page comes first, then the wind.
    picture.decode().then(() => { if (gone) return; if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1500 }); else setTimeout(start, 300); }, () => {});
    return () => { gone = true; stop(); };
  }, [season]);
  return (
    <div ref={host} className={cx("hero-tree", className)}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={img} key={season} src={`/sakura/tree-${season}-1000.webp`} {...(big && { srcSet: `/sakura/tree-${season}-1000.webp 1000w, /sakura/tree-${season}-1600.webp 1600w`, sizes: "(max-width: 40rem) 20rem, min(112vw, 76rem)" })} alt="" decoding="async" className="size-full select-none" />
    </div>
  );
}
