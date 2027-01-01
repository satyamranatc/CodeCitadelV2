import {
  AdditiveBlending, BoxGeometry, BufferGeometry, Color, DataTexture, DoubleSide, DynamicDrawUsage, Euler, Float32BufferAttribute, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, MathUtils, Matrix4, Mesh,
  NearestFilter, NormalBlending, OrthographicCamera, Points, Quaternion, RGBAFormat, Scene, ShaderMaterial, Vector2, Vector3, WebGLRenderer,
} from "three";
import { growTree, type Season } from "@/lib/cherry-tree";
import { fitSharp, lastPace, modest } from "@/lib/pace";
import { createAir } from "@/lib/petal-flight";
import type { SakuraView } from "@/lib/sakura-physics";
import { mix, opening, soft } from "@/lib/story-path";
import { createThreads, KNOTS } from "@/lib/threads";

/**
 * The opening of the landing page, drawn live: the small gold block of the citadel opens, threads with gold tips grow out of it,
 * twist into a rope, and run along the boughs until they are the cherry tree. The block closes again and lands on its stair.
 * It ends on exactly the picture the page has always opened with. `story-path.ts` says what happens when.
 */
export interface OpeningStage {
  /** How far the opening has been scrolled, 0 to 1. */ at: number;
  /** The drawn block that is there before this one, and the box the tree fills. */ seed: HTMLElement; tree: HTMLElement;
  /** What the rest of the page is doing: the living tree and the citadel. */ sakura: SakuraView;
}

// The same slanted view as the citadel, so the block lands in it without a step.
const TILT = Math.asin(12.5 / 22), CUT = 3, BLOCK = 0.62, SPAN = 580 / 31.11;
const DOTS = /* glsl */ `uniform vec2 uSize; vec4 put(vec3 p) { return vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, clamp(-p.z / 2400.0, -0.99, 0.99), 1.0); }`;

const threadLook = { vertexShader: /* glsl */ `${DOTS}
  uniform sampler2D uKnots; attribute vec3 position3; attribute float iThread; attribute vec2 iOwn; varying vec3 vN; varying float vAlong, vRing, vDepth, vSeed;
  vec4 knot(float i) { return texelFetch(uKnots, ivec2(int(clamp(i, 0.0, ${(KNOTS - 1).toFixed(1)})), int(iThread)), 0); }
  void main() {
    float i = position3.x; vec4 p = knot(i); vec3 way = knot(i + 1.0).xyz - knot(i - 1.0).xyz; float d = length(way); way = d > 0.001 ? way / d : vec3(0.0, 1.0, 0.0);
    vec3 side = normalize(cross(way, abs(way.z) < 0.92 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0))), top = cross(way, side); float a = position3.y, cap = position3.z;
    vN = normalize((side * cos(a) + top * sin(a)) * cos(cap) + way * sin(cap)); vAlong = i / ${(KNOTS - 1).toFixed(1)}; vRing = iOwn.x; vSeed = iOwn.y; vDepth = p.z;
    float tip = smoothstep(0.955, 0.962, vAlong); gl_Position = put(p.xyz + vN * p.w * (1.0 + tip * 0.3));
  }`,
fragmentShader: /* glsl */ `uniform float uDark, uTree, uSeen, uGold, uWarm, uWinter; uniform vec3 uCore; varying vec3 vN; varying float vAlong, vRing, vDepth, vSeed;
  void main() {
    vec3 N = normalize(vN), L = normalize(vec3(-0.46, -0.72, 0.52)); float d = dot(N, L), wrap = clamp((d + 0.45) / 1.45, 0.0, 1.0), rim = pow(1.0 - clamp(N.z, 0.0, 1.0), 2.2);
    // Pearl, with the page's own violet in the shade.
    vec3 shade = mix(vec3(0.45, 0.42, 0.78), vec3(0.16, 0.14, 0.40), uDark), pearl = mix(vec3(0.985, 0.975, 1.0), vec3(0.86, 0.84, 1.0), uDark); vec3 c = mix(shade, pearl, smoothstep(0.05, 0.85, wrap)); c = mix(c, shade, rim * 0.42); c *= mix(0.86, 1.0, vRing) * (0.94 + vSeed * 0.08);
    c = mix(c, shade * 1.12, clamp(-vDepth / 620.0, 0.0, 0.42)); c += pow(max(dot(reflect(-L, N), vec3(0.0, 0.0, 1.0)), 0.0), 26.0) * 0.22;
    // Near the open block its light falls on them.
    c = mix(c, vec3(1.0, 0.70, 0.26) * (0.62 + 0.5 * wrap), uWarm * smoothstep(0.34, 0.0, vAlong) * 0.85);
    // The bark comes up along them, from the foot to the twig.
    vec3 bark = mix(mix(vec3(0.10, 0.08, 0.26), vec3(0.14, 0.18, 0.38), uWinter), mix(vec3(0.50, 0.47, 0.78), vec3(0.60, 0.68, 0.90), uWinter), wrap); c = mix(c, bark, smoothstep(0.0, 0.35, uTree * 1.35 - vAlong));
    float tip = smoothstep(0.955, 0.962, vAlong), near = smoothstep(0.84, 0.96, vAlong); vec3 gold = mix(vec3(0.80, 0.42, 0.03), vec3(1.0, 0.78, 0.28), wrap); gold += pow(max(d, 0.0), 8.0) * 0.25; c = mix(c, c * vec3(1.05, 0.86, 0.55), near * 0.55 * uGold); c = mix(c, gold, tip * uGold);
    gl_FragColor = vec4(c, uSeen);
  }` };

const glowLook = { vertexShader: /* glsl */ `${DOTS} uniform sampler2D uKnots; uniform float uDots, uWide, uTime; attribute float iThread; varying float vOn;
  void main() { vec4 p = texelFetch(uKnots, ivec2(${KNOTS - 1}, int(iThread)), 0), q = texelFetch(uKnots, ivec2(${KNOTS - 4}, int(iThread)), 0); gl_Position = put(p.xyz + vec3(0.0, 0.0, 4.0)); vOn = smoothstep(1.0, 14.0, distance(p.xyz, q.xyz)) * (0.72 + 0.28 * sin(uTime * 1.3 + iThread * 1.7)); gl_PointSize = uWide * uDots * (0.8 + 0.2 * vOn); }`,
fragmentShader: /* glsl */ `uniform float uGlow, uDark; varying float vOn; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = pow(1.0 - d, 2.4) * uGlow * vOn; gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.12), vec3(1.0, 0.72, 0.28), uDark), a * mix(0.5, 0.7, uDark)); }` };

const coreLook = { vertexShader: /* glsl */ `${DOTS} uniform vec3 uAt; uniform float uWide; varying vec2 vUv; void main() { vUv = position.xy; gl_Position = put(uAt + vec3(position.xy * uWide, 0.0)); }`,
fragmentShader: /* glsl */ `uniform float uGlow, uDark; varying vec2 vUv; void main() { float d = length(vUv); if (d > 1.0) discard; float a = pow(1.0 - d, 2.6) * 0.55 + pow(max(0.0, 1.0 - d * 3.4), 2.0) * 0.9; gl_FragColor = vec4(mix(vec3(1.0, 0.70, 0.20), vec3(1.0, 0.95, 0.80), pow(max(0.0, 1.0 - d * 3.0), 1.5)), clamp(a * uGlow, 0.0, 1.0)); }` };

const blockLook = { vertexShader: /* glsl */ `${DOTS} attribute vec3 iOut; varying vec3 vN, vFace, vIn; varying vec2 vUv; void main() { vUv = uv; vFace = normal; vIn = iOut; mat3 turn = mat3(instanceMatrix); vN = normalize(turn * normal); gl_Position = put((instanceMatrix * vec4(position, 1.0)).xyz); }`,
fragmentShader: /* glsl */ `uniform float uFlat, uAjar, uDark; uniform vec3 uGold; varying vec3 vN, vFace, vIn; varying vec2 vUv;
  void main() {
    // Shaded like the drawing: light on top, a little less on the left, darkest on the right.
    vec3 N = normalize(vN); float light = clamp(-N.y, 0.0, 1.0) * 1.1 + clamp(-N.x, 0.0, 1.0) * 0.36 + clamp(N.z, 0.0, 1.0) * 0.5; vec3 c = mix(vec3(0.70, 0.36, 0.02), vec3(1.0, 0.80, 0.34), smoothstep(0.15, 1.05, light));
    vec2 e = min(vUv, 1.0 - vUv); float edge = 1.0 - smoothstep(0.0, 0.07, min(e.x, e.y)); c = mix(c, vec3(1.0, 0.91, 0.62), edge * (0.07 + 0.38 * smoothstep(0.0, 0.25, uAjar)) * (1.0 - uFlat)); c *= 1.0 - 0.1 * (vUv.x - 0.5) * (1.0 - uFlat);
    // The faces that look inwards are lit by what is inside.
    float inner = clamp(-dot(vFace, vIn), 0.0, 1.0); c = mix(c, vec3(1.0, 0.86, 0.50), inner * uAjar * 0.85); gl_FragColor = vec4(mix(c, uGold, uFlat), 1.0);
  }` };

export function startOpening(canvas: HTMLCanvasElement, host: HTMLElement, stage: OpeningStage, season: Season, onReady: () => void, onLost: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); renderer.setClearColor(new Color(0), 0);
  const scene = new Scene(), eye = new OrthographicCamera(), small = innerWidth < 768 || modest(), COUNT = small ? 84 : 150, SIDES = small ? 5 : 7, trash: { dispose(): void }[] = [];
  let threads = createThreads(growTree(season, 0.3), COUNT); const knots = new DataTexture(threads.out, KNOTS, COUNT, RGBAFormat, FloatType); knots.minFilter = knots.magFilter = NearestFilter; trash.push(knots);
  const U = { uSize: { value: new Vector2(1, 1) }, uKnots: { value: knots }, uDark: { value: 0 }, uTree: { value: 0 }, uSeen: { value: 1 }, uGold: { value: 1 }, uWarm: { value: 0 }, uWinter: { value: season === "winter" ? 1 : 0 }, uGlow: { value: 0 }, uTime: { value: 0 }, uDots: { value: 1 }, uFlat: { value: 0 }, uAjar: { value: 0 } };
  const look = (l: { vertexShader: string; fragmentShader: string }, more = {}, own = {}) => { const m = new ShaderMaterial({ ...l, ...more, uniforms: { ...U, ...own } }); trash.push(m); return m; };
  const add = <T extends Mesh | Points>(x: T, order: number) => { x.frustumCulled = false; x.renderOrder = order; scene.add(x); trash.push(x.geometry); return x; };

  // One thin tube with a round end, drawn once for every thread.
  const tube = new InstancedBufferGeometry(), at: number[] = [], index: number[] = [], rings = [...Array.from({ length: KNOTS }, (_, i) => [i, 0] as const), ...[0.5, 1, 1.5].map((a) => [KNOTS - 1, a] as const)];
  rings.forEach(([i, cap]) => { for (let a = 0; a <= SIDES; a++) at.push(i, (a / SIDES) * Math.PI * 2, cap); }); for (let i = 0; i < rings.length - 1; i++) for (let a = 0; a < SIDES; a++) { const o = i * (SIDES + 1) + a; index.push(o, o + 1, o + SIDES + 2, o, o + SIDES + 2, o + SIDES + 1); }
  const ids = new InstancedBufferAttribute(Float32Array.from({ length: COUNT }, (_, i) => i), 1); tube.setAttribute("position", new Float32BufferAttribute(new Array<number>(at.length).fill(0), 3)); tube.setAttribute("position3", new Float32BufferAttribute(at, 3)); tube.setAttribute("iThread", ids); tube.setAttribute("iOwn", new InstancedBufferAttribute(Float32Array.from(threads.own.flatMap((o) => [o.ring, o.late])), 2)); tube.setIndex(index); tube.instanceCount = COUNT;
  const ropes = add(new Mesh(tube, look(threadLook, { transparent: true, side: DoubleSide })), 2);
  const points = new BufferGeometry(); points.setAttribute("position", new Float32BufferAttribute(new Array<number>(COUNT * 3).fill(0), 3)); points.setAttribute("iThread", new Float32BufferAttribute(ids.array as Float32Array, 1)); const glow = look(glowLook, { transparent: true, depthWrite: false }, { uWide: { value: 30 } }), tips = add(new Points(points, glow), 4);
  const square = new BufferGeometry(); square.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); square.setIndex([0, 1, 2, 0, 2, 3]); const coreMat = look(coreLook, { transparent: true, depthWrite: false, side: DoubleSide }, { uAt: { value: new Vector3() }, uWide: { value: 1 }, uGlow: { value: 0 } }), core = add(new Mesh(square, coreMat), 0);
  // The block is made of small ones, three each way.
  const cells = Array.from({ length: CUT ** 3 }, (_, n) => new Vector3((n % CUT) - 1, (Math.floor(n / CUT) % CUT) - 1, Math.floor(n / CUT / CUT) - 1)), cube = new BoxGeometry(1, 1, 1); cube.setAttribute("iOut", new InstancedBufferAttribute(Float32Array.from(cells.flatMap((c) => { const d = c.clone().normalize(); return [d.x, d.y, d.z]; })), 3));
  const block = add(new InstancedMesh(cube, look(blockLook, { side: DoubleSide }, { uGold: { value: new Color() } }), cells.length), 1); block.instanceMatrix.setUsage(DynamicDrawUsage); trash.push(block);

  const paint = () => { const dark = document.documentElement.classList.contains("dark"); U.uDark.value = dark ? 1 : 0; (block.material as ShaderMaterial).uniforms.uGold!.value.set(dark ? "#fbbf24" : "#f59e0b").convertLinearToSRGB(); glow.blending = coreMat.blending = dark ? AdditiveBlending : NormalBlending; glow.needsUpdate = coreMat.needsUpdate = true; };
  paint(); const themeWatch = new MutationObserver(paint); themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  const seed = { x: 0, y: 0, size: 100 }, home = { x: 0, y: 0, block: 30 }; let w = 1, h = 1, share = lastPace();
  const resize = () => {
    const r = host.getBoundingClientRect(); if (!r.width || !r.height) return; w = r.width; h = r.height; const sharp = fitSharp(w, h); renderer.setPixelRatio(sharp); renderer.setSize(w, h, false); U.uDots.value = sharp; U.uSize.value.set(w, h);
    const s = stage.seed.getBoundingClientRect(), t = stage.tree.getBoundingClientRect(), c = stage.sakura.citadel?.place.getBoundingClientRect(); seed.x = s.left - r.left + s.width / 2; seed.y = s.top - r.top + s.height / 2; seed.size = s.width / Math.SQRT2;
    if (c) { home.x = c.left - r.left + c.width / 2; home.y = c.top - r.top + c.height / 2; home.block = Math.min(c.width, c.height) / SPAN; } threads.lay({ w, h, wide: innerWidth >= 1024, tree: { x: t.left - r.left, y: t.top - r.top, k: t.width / 1000 } }); glow.uniforms.uWide!.value = 30 * threads.unit;
  };
  let stale = false; const sizeWatch = new ResizeObserver(() => { stale = true; }); [host, stage.seed, stage.tree, stage.sakura.citadel?.place].forEach((x) => x && sizeWatch.observe(x)); resize();

  const aim = new Vector2(), hand = new Vector2(), onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") aim.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }; addEventListener("pointermove", onMove, { passive: true });
  const air = createAir(), view = new Matrix4(), spin = new Matrix4(), one = new Matrix4(), turn = new Quaternion(), tumble = new Euler(), spot = new Vector3(), big = new Vector3();
  let frame = 0, last = 0, time = 0, shown = false, visible = true, blank = false;
  const draw = (now: number) => {
    if (share !== lastPace()) { share = lastPace(); stale = true; if (!share) { onLost(); return; } }
    frame = requestAnimationFrame(draw); if (stale) { stale = false; resize(); blank = false; } const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now; time += dt;
    // Once the hero stands there is nothing left to draw, and no work to do.
    const s = opening(stage.at); if (stage.at >= 0.97) { if (!blank) { blank = true; renderer.clear(); } air.step(dt, stage.at); return; } blank = false;
    air.step(dt, stage.at); hand.x = MathUtils.damp(hand.x, aim.x, 2.5, dt); hand.y = MathUtils.damp(hand.y, aim.y, 2.5, dt); const calm = Math.min(1, time / 2.5) * (1 - s.flight);
    const seat = stage.sakura.citadel?.view.seat, zoom = stage.sakura.citadel?.view.zoom ?? 1, endX = home.x + (seat?.x ?? -4.243 * home.block), endY = home.y + (seat?.y ?? 2.573 * home.block), f = s.flight, size = mix(seed.size, BLOCK * home.block * zoom, soft(0, 1, f));
    const x = mix(seed.x, endX, f) + hand.x * 10 * calm, y = mix(seed.y, endY, f) - Math.sin(f * Math.PI) * h * 0.13 + Math.sin(time * 0.9) * seed.size * 0.045 * calm + hand.y * 6 * calm;

    threads.step(s, x, y, { time, push: air.push, sway: stage.sakura.sway }); knots.needsUpdate = true;
    U.uTime.value = time; U.uTree.value = s.tree; U.uSeen.value = s.threads; U.uGold.value = 1 - soft(0.1, 0.7, s.bloom); U.uWarm.value = s.ajar * (1 - soft(0, 0.4, s.rope)); U.uGlow.value = U.uGold.value * s.threads; U.uAjar.value = s.ajar; U.uFlat.value = soft(0.6, 0.98, f); ropes.visible = tips.visible = s.threads > 0.002 && s.out > 0.001;
    const breath = 0.5 + 0.5 * Math.sin(time * 1.1); coreMat.uniforms.uAt!.value.set(x, y, -40); coreMat.uniforms.uWide!.value = size * (1.5 + s.ajar * 1.5); coreMat.uniforms.uGlow!.value = (0.22 + breath * 0.1 + s.ajar * 0.8) * (1 - soft(0.55, 0.95, f)); core.visible = coreMat.uniforms.uGlow!.value > 0.01;

    // From the block's own space to the page, seen as the citadel is seen.
    const c = Math.SQRT1_2, sn = Math.sin(TILT), cs = Math.cos(TILT); view.set(c, 0, -c, x, c * sn, -cs, c * sn, y, c * cs, sn, c * cs, 0, 0, 0, 0, 1);
    view.multiply(spin.makeRotationY((Math.sin(time * 0.45) * 0.22 + hand.x * 0.25) * calm + s.ajar * 0.5 + (seat?.turn ?? 0) * f + soft(0, 1, f) * Math.PI * 0.5));
    cells.forEach((cell, n) => {
      const wild = s.ajar * (0.85 + ((n * 7) % 5) * 0.14), part = size / CUT, gap = 1 + 0.003 * (1 - soft(0.5, 0.9, f)) + wild * 1.5; spot.copy(cell).multiplyScalar(part * gap); spot.y += Math.sin(time * 0.8 + n) * part * 0.14 * wild;
      turn.setFromEuler(tumble.set(wild * 0.7 * cell.z + Math.sin(time * 0.5 + n) * 0.12 * wild, wild * 0.5 * (cell.x - cell.z), wild * 0.7 * -cell.x)); one.compose(spot, turn, big.setScalar(part * (1 - wild * 0.3))).premultiply(view); block.setMatrixAt(n, one);
    });
    block.instanceMatrix.needsUpdate = true; renderer.render(scene, eye); if (!shown) { shown = true; onReady(); }
  };
  const run = () => { cancelAnimationFrame(frame); if (visible && !document.hidden && share) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const seen = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; run(); }); seen.observe(host); document.addEventListener("visibilitychange", run);
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); onLost(); }; canvas.addEventListener("webglcontextlost", lost);
  return {
    /** The other season has another tree. */
    season(to: Season) { threads = createThreads(growTree(to, 0.3), COUNT); knots.image.data = threads.out; U.uWinter.value = to === "winter" ? 1 : 0; stale = true; },
    stop() { cancelAnimationFrame(frame); removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", run); canvas.removeEventListener("webglcontextlost", lost); seen.disconnect(); sizeWatch.disconnect(); themeWatch.disconnect(); trash.forEach((t) => t.dispose()); renderer.dispose(); },
  };
}
