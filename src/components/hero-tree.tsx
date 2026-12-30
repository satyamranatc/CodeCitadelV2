"use client";
import { useEffect, useRef } from "react";
import { cx } from "./ui";
import type { Season } from "@/lib/cherry-tree";

/* The picture is moved a little, never redrawn: the bough bends as a whole, its far end the most, and the blossoms tremble on top of that. */
const LOOK = `precision highp float; uniform sampler2D tree; uniform float t; varying vec2 v;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
void main() {
  float far = smoothstep(0.02, 1., length((v - vec2(0., .5)) * vec2(1., .48))), gust = n(vec2(t * .42 - v.x * 2.1, 3.)), slow = n(vec2(t * .16, 9.)), bend = ((gust - .4) * .03 + (slow - .5) * .016) * far;
  vec2 shake = (vec2(n(v * vec2(15., 8.) + t * .85), n(v * vec2(15., 8.) + 40. - t * .75)) - .5) * .0065 * (.35 + far) * (.5 + gust * 1.7), at = v - vec2(-bend * .22, bend * 1.6) - shake * vec2(1., 2.08);
  gl_FragColor = at.x < 0. || at.y < 0. || at.x > 1. || at.y > 1. ? vec4(0.) : texture2D(tree, at);
}`;

/** The cherry tree of the landing page, for the box on the dashboard: one small picture that moves in the wind. It rests while nobody can see it. */
export function HeroTree({ season, big, className }: { season: Season; /** For a whole window: a sharper picture, where the screen is wide enough to show it. */ big?: boolean; className?: string }) {
  const host = useRef<HTMLDivElement>(null), img = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const box = host.current, picture = img.current, saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!box || !picture || saving || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false, frame = 0, seen = true, last = 0, stop = () => {};
    const start = () => {
      if (gone) return; const canvas = document.createElement("canvas"), g = canvas.getContext("webgl", { alpha: true, antialias: false, powerPreference: "low-power" }); if (!g) return;
      const make = (type: number, text: string) => { const s = g.createShader(type)!; g.shaderSource(s, text); g.compileShader(s); return s; }, p = g.createProgram()!; g.attachShader(p, make(g.VERTEX_SHADER, "attribute vec2 a; varying vec2 v; void main() { v = vec2(a.x, 1. - a.y); gl_Position = vec4(a * 2. - 1., 0., 1.); }")); g.attachShader(p, make(g.FRAGMENT_SHADER, LOOK)); g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS)) return;
      g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, "a"); const a = g.getAttribLocation(p, "a"); g.enableVertexAttribArray(a); g.vertexAttribPointer(a, 2, g.FLOAT, false, 0, 0);
      g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, picture); for (const [k, x] of [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]] as const) g.texParameteri(g.TEXTURE_2D, k, x);
      const time = g.getUniformLocation(p, "t"), from = performance.now() - 20_000, size = () => { const d = Math.min(2, devicePixelRatio || 1); canvas.width = Math.max(1, Math.round(box.clientWidth * d)); canvas.height = Math.max(1, Math.round(box.clientHeight * d)); g.viewport(0, 0, canvas.width, canvas.height); };
      // Thirty pictures a second are plenty for a tree in a light wind.
      const draw = (now: number) => { frame = requestAnimationFrame(draw); if (now - last < 30) return; last = now; g.uniform1f(time, (now - from) / 1000); g.drawArrays(g.TRIANGLE_STRIP, 0, 4); if (picture.style.opacity !== "0") picture.style.opacity = "0"; }, run = () => { cancelAnimationFrame(frame); if (seen && !document.hidden) frame = requestAnimationFrame(draw); };
      const watch = new ResizeObserver(size), eye = new IntersectionObserver(([e]) => { seen = !!e?.isIntersecting; run(); }), lost = () => { cancelAnimationFrame(frame); picture.style.opacity = ""; canvas.remove(); };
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
