import {
  AdditiveBlending, BufferGeometry, Color, DataTexture, DepthTexture, DoubleSide, DynamicDrawUsage, Euler, Float32BufferAttribute, FloatType, InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LessEqualCompare, LinearFilter, LinearMipmapLinearFilter,
  MathUtils, Matrix3, Matrix4, Mesh, NearestFilter, NormalBlending, OrthographicCamera, Quaternion, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, UnsignedIntType, Vector2, Vector3, WebGLRenderer, WebGLRenderTarget, type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { growTree, random, type Season } from "@/lib/cherry-tree";
import { breathe, fitSharp, lastPace, modest } from "@/lib/pace";
import { createAir } from "@/lib/petal-flight";
import type { SakuraView } from "@/lib/sakura-physics";
import { mix, opening, soft } from "@/lib/story-path";
import { createThreads, KNOTS } from "@/lib/threads";
import { blurLook, budLook, castLook, coreLook, goldLook, LAMP, shootLook, wallLook } from "./opening-look";
import { prepare } from "./prepare";

/**
 * The opening of the landing page, drawn live: the small gold block of the citadel opens, young cherry shoots with gold buds grow
 * out of it, wind into a vine, and run along the boughs until the bark swells round them and they are the cherry tree. The block
 * closes again and lands on its stair. It ends on exactly the picture the page has always opened with. `story-path.ts` says what
 * happens when, `threads.ts` where every shoot is, and `opening-look.ts` what it all looks like.
 *
 * Every picture is drawn twice: first small, as the lamp sees it, and then as we see it. What the lamp can't see lies in shadow.
 */
export interface OpeningStage {
  /** How far the opening has been scrolled, 0 to 1. */ at: number;
  /** The drawn block that is there before this one, and the box the tree fills. */ seed: HTMLElement; tree: HTMLElement;
  /** What the rest of the page is doing: the living tree and the citadel. */ sakura: SakuraView;
}

// The same slanted view as the citadel, so the block lands in it without a step.
const TILT = Math.asin(12.5 / 22), CUT = 3, BLOCK = 0.62, SPAN = 580 / 31.11;
type Look = { vertexShader: string; fragmentShader: string };

export async function startOpening(canvas: HTMLCanvasElement, host: HTMLElement, stage: OpeningStage, season: Season, onReady: () => void, onLost: () => void) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true }); renderer.setClearColor(new Color(0), 0); renderer.autoClear = false;
  const scene = new Scene(), lampScene = new Scene(), flat = new Scene(), eye = new OrthographicCamera(), small = innerWidth < 768 || modest(), COUNT = small ? 84 : 150, SIDES = small ? 6 : 9, RINGS = small ? 48 : 78, SHADE = small ? 768 : 1536, trash: { dispose(): void }[] = [], r = random(31);
  const keep = <T extends { dispose(): void }>(x: T) => { trash.push(x); return x; };
  let threads = createThreads(growTree(season, 0.3), COUNT); const knots = keep(new DataTexture(threads.out, KNOTS, COUNT, RGBAFormat, FloatType)); knots.minFilter = knots.magFilter = NearestFilter;
  const noise = keep(new DataTexture(Uint8Array.from({ length: 65536 }, () => r() * 255), 256, 256, RedFormat)); noise.wrapS = noise.wrapT = RepeatWrapping; noise.minFilter = noise.magFilter = LinearFilter; noise.needsUpdate = true;
  await breathe();
  // What the lamp sees: how far away the nearest thing is, and beside it a plain shape of it all, blurred for the page behind.
  const depth = keep(new DepthTexture(SHADE, SHADE, UnsignedIntType)); depth.compareFunction = LessEqualCompare; depth.minFilter = depth.magFilter = LinearFilter;
  const shade = keep(new WebGLRenderTarget(SHADE, SHADE, { depthTexture: depth, generateMipmaps: true, minFilter: LinearMipmapLinearFilter })), blurs = [0, 1].map(() => keep(new WebGLRenderTarget(256, 256, { depthBuffer: false })));

  const lamp = new Vector3(...LAMP).normalize(), across = new Vector3(0, 1, 0).cross(lamp).normalize(), down = lamp.clone().cross(across);
  const U = {
    uSize: { value: new Vector2(1, 1) }, uKnots: { value: knots }, uNoise: { value: noise }, uShade: { value: depth as Texture }, uBlur: { value: blurs[1]!.texture }, uSoft: { value: 2.4 / SHADE }, uSun: { value: new Matrix3().set(across.x, across.y, across.z, down.x, down.y, down.z, lamp.x, lamp.y, lamp.z) }, uSunMid: { value: new Vector3() }, uSunBig: { value: new Vector3(1, 1, 1) },
    uCore: { value: new Vector3() }, uHand: { value: new Vector2() }, uBulk: { value: 100 }, uFar: { value: 600 }, uWarm: { value: 0 }, uDark: { value: 0 }, uWinter: { value: season === "winter" ? 1 : 0 }, uWood: { value: 0 }, uRope: { value: 0 }, uSeen: { value: 1 }, uSwell: { value: 0 }, uFlat: { value: 0 }, uAjar: { value: 0 }, uRound: { value: 0.03 }, uGold: { value: new Color() }, uWall: { value: 130 }, uThere: { value: 1 }, uGlow: { value: 0 }, uWide: { value: 1 },
  };
  const look = (l: Look, more = {}, own = {}) => keep(new ShaderMaterial({ ...l, side: DoubleSide, defines: { TAPS: small ? 4 : 7 }, ...more, uniforms: { ...U, ...own } })), cast = (l: Look) => look({ ...l, ...castLook }, { defines: { CAST: 1 } });
  const add = <T extends Mesh>(x: T, order: number, to = scene) => { x.frustumCulled = false; x.renderOrder = order; to.add(x); keep(x.geometry); return x; };
  const skin = (around: number, along: number, at: (i: number) => number) => {
    const g = new InstancedBufferGeometry(), all: number[] = [], index: number[] = []; for (let i = 0; i <= along; i++) for (let a = 0; a <= around; a++) all.push(at(i), a / around);
    for (let i = 0; i < along; i++) for (let a = 0; a < around; a++) { const o = i * (around + 1) + a; index.push(o, o + 1, o + around + 2, o, o + around + 2, o + around + 1); } g.setAttribute("skin", new Float32BufferAttribute(all, 2)); g.setAttribute("position", new Float32BufferAttribute(new Array<number>((all.length / 2) * 3).fill(0), 3)); g.setIndex(index); return g;
  };

  // The shoots: one thin tube, drawn once for each of them. The lamp gets a plainer one.
  const ids = new InstancedBufferAttribute(Float32Array.from({ length: COUNT }, (_, i) => i), 1), own = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4), tell = () => { threads.own.forEach((o, i) => own.setXYZW(i, o.ring, o.late, o.far, o.wide)); own.needsUpdate = true; }; tell();
  const tube = (around: number, along: number) => { const g = skin(around, along, (i) => (i / along) * (KNOTS - 1)); g.setAttribute("iThread", ids); g.setAttribute("iOwn", own); g.instanceCount = COUNT; return g; };
  const shoots = add(new Mesh(tube(SIDES, RINGS), look(shootLook, { transparent: true })), 2), shootShade = add(new Mesh(tube(4, small ? 26 : 40), cast(shootLook)), 0, lampScene);
  await breathe();
  // The buds: a gold one at each tip, and some small ones along the way.
  const SIDE = small ? 2 : 4, budAt = Array.from({ length: COUNT * (SIDE + 1) }, (_, n) => { const k = Math.floor(n / (SIDE + 1)), i = n % (SIDE + 1), tip = i === 0; return { k, v: tip ? [KNOTS - 1.02, 0, 4.1 + r() * 2.1, 1] : [KNOTS * (0.3 + (0.62 * (i - 1 + r() * 0.8)) / SIDE), r() * 6.283, 1.7 + r() * 1.3, 0] }; });
  const bud = skin(small ? 7 : 10, small ? 7 : 10, (i) => i / (small ? 7 : 10)); bud.setAttribute("iThread", new InstancedBufferAttribute(Float32Array.from(budAt, (b) => b.k), 1)); const budSize = new InstancedBufferAttribute(new Float32Array(budAt.length * 4), 4); bud.setAttribute("iBud", budSize); bud.instanceCount = budAt.length;
  const buds = add(new Mesh(bud, look(budLook, { transparent: true })), 3), budShade = add(new Mesh(bud, cast(budLook)), 0, lampScene);
  const square = new BufferGeometry(); square.setAttribute("position", new Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); square.setIndex([0, 1, 2, 0, 2, 3]);
  const wall = add(new Mesh(square, look(wallLook, { transparent: true, depthWrite: false, depthTest: false })), -1), coreMat = look(coreLook, { transparent: true, depthWrite: false }), core = add(new Mesh(square, coreMat), 0), blur = look(blurLook, { depthTest: false, depthWrite: false }, { uFrom: { value: shade.texture as Texture }, uStep: { value: new Vector2() }, uDeep: { value: 2 } }); add(new Mesh(square, blur), 0, flat);

  // The block is made of small ones, three each way. Their edges are really round, so each one catches the light of the lamp.
  const cells = Array.from({ length: CUT ** 3 }, (_, n) => new Vector3((n % CUT) - 1, (Math.floor(n / CUT) % CUT) - 1, Math.floor(n / CUT / CUT) - 1)), cube = new RoundedBoxGeometry(1, 1, 1, small ? 2 : 4, 0.1), place = cube.attributes.position!; cube.setAttribute("iCell", new InstancedBufferAttribute(Float32Array.from(cells.flatMap((c) => [c.x, c.y, c.z])), 3));
  cube.setAttribute("corner", new Float32BufferAttribute(Float32Array.from({ length: place.count * 3 }, (_, i) => Math.sign(place.array[i]!)), 3));
  const block = add(new InstancedMesh(cube, look(goldLook), cells.length), 1), blockShade = add(new InstancedMesh(cube, cast(goldLook), cells.length), 0, lampScene); block.instanceMatrix.setUsage(DynamicDrawUsage); blockShade.instanceMatrix = block.instanceMatrix; keep(block); keep(blockShade);

  const paint = () => { const dark = document.documentElement.classList.contains("dark"); U.uDark.value = dark ? 1 : 0; U.uGold.value.set(dark ? "#fbbf24" : "#f59e0b").convertLinearToSRGB(); coreMat.blending = dark ? AdditiveBlending : NormalBlending; coreMat.needsUpdate = true; };
  paint(); const themeWatch = new MutationObserver(paint); themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  const seed = { x: 0, y: 0, size: 100 }, home = { x: 0, y: 0, block: 30 }; let w = 1, h = 1, share = lastPace();
  const resize = () => {
    const box = host.getBoundingClientRect(); if (!box.width || !box.height) return; w = box.width; h = box.height; renderer.setPixelRatio(fitSharp(w, h)); renderer.setSize(w, h, false); U.uSize.value.set(w, h);
    const s = stage.seed.getBoundingClientRect(), t = stage.tree.getBoundingClientRect(), c = stage.sakura.citadel?.place.getBoundingClientRect(); seed.x = s.left - box.left + s.width / 2; seed.y = s.top - box.top + s.height / 2; seed.size = s.width / Math.SQRT2;
    if (c) { home.x = c.left - box.left + c.width / 2; home.y = c.top - box.top + c.height / 2; home.block = Math.min(c.width, c.height) / SPAN; } threads.lay({ w, h, wide: innerWidth >= 1024, tree: { x: t.left - box.left, y: t.top - box.top, k: t.width / 1000 } });
    budAt.forEach((b, i) => budSize.setXYZW(i, b.v[0]!, b.v[1]!, b.v[2]! * threads.unit, b.v[3]!)); budSize.needsUpdate = true;
    // The lamp's picture covers the whole page, and as far in front of it and behind it as anything ever goes.
    const reach = (v: Vector3) => (Math.abs(v.x) * w) / 2 + (Math.abs(v.y) * h) / 2 + Math.abs(v.z) * 300 * threads.unit; U.uSunMid.value.set(w / 2, h / 2, 0); U.uSunBig.value.set(reach(across), reach(down), reach(lamp) + 300); U.uWall.value = seed.size * 0.62;
  };
  let stale = false; const sizeWatch = new ResizeObserver(() => { stale = true; }); [host, stage.seed, stage.tree, stage.sakura.citadel?.place].forEach((x) => x && sizeWatch.observe(x)); resize();

  const aim = new Vector2(), hand = U.uHand.value, onMove = (e: PointerEvent) => { if (e.pointerType !== "touch") aim.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }; addEventListener("pointermove", onMove, { passive: true });
  const air = createAir(), view = new Matrix4(), spin = new Matrix4(), one = new Matrix4(), turn = new Quaternion(), tumble = new Euler(), spot = new Vector3(), big = new Vector3();
  // Everything is made ready on the side. Until then the drawn block stands there.
  await breathe(); await prepare(renderer, lampScene, eye, { target: shade }); await prepare(renderer, flat, eye, { target: blurs[0]! }); await prepare(renderer, scene, eye);
  let frame = 0, last = 0, time = 0, shown = false, visible = true, blank = false;
  const draw = (now: number) => {
    if (share !== lastPace()) { share = lastPace(); stale = true; if (!share) { onLost(); return; } }
    frame = requestAnimationFrame(draw); if (stale) { stale = false; resize(); blank = false; } const dt = Math.min(Math.max(now - last, 0) / 1000, 0.05); last = now; time += dt;
    // Once the hero stands there is nothing left to draw, and no work to do.
    const s = opening(stage.at); if (stage.at >= 0.97) { if (!blank) { blank = true; renderer.clear(); } air.step(dt, stage.at); return; } blank = false;
    air.step(dt, stage.at); hand.x = MathUtils.damp(hand.x, aim.x, 2.5, dt); hand.y = MathUtils.damp(hand.y, aim.y, 2.5, dt); const calm = Math.min(1, time / 2.5) * (1 - s.flight);
    const seat = stage.sakura.citadel?.view.seat, zoom = stage.sakura.citadel?.view.zoom ?? 1, endX = home.x + (seat?.x ?? -4.243 * home.block), endY = home.y + (seat?.y ?? 2.573 * home.block), f = s.flight, size = mix(seed.size, BLOCK * home.block * zoom, soft(0, 1, f));
    const x = mix(seed.x, endX, f) + hand.x * 10 * calm, y = mix(seed.y, endY, f) - Math.sin(f * Math.PI) * h * 0.13 + Math.sin(time * 0.9) * seed.size * 0.045 * calm + hand.y * 6 * calm;

    threads.step(s, x, y, { time, push: air.push, sway: stage.sakura.sway }); knots.needsUpdate = true; const breath = 0.5 + 0.5 * Math.sin(time * 1.1), there = s.threads > 0.002 && s.out > 0.001;
    U.uCore.value.set(x, y, 0); U.uBulk.value = size; U.uFar.value = size * 2.7; U.uWood.value = s.wood; U.uRope.value = soft(0.45, 1, s.rope); U.uSeen.value = s.threads; U.uSwell.value = s.bloom; U.uAjar.value = s.ajar; U.uWarm.value = s.ajar * (0.85 + breath * 0.15); U.uFlat.value = soft(0.6, 0.98, f); U.uRound.value = mix(0.032, 0.085, s.ajar);
    shoots.visible = buds.visible = shootShade.visible = budShade.visible = there; U.uThere.value = (1 - soft(0.35, 0.9, s.tree)) * (1 - U.uDark.value); wall.visible = U.uThere.value > 0.004; U.uGlow.value = s.ajar * 0.62; U.uWide.value = size * (1.3 + s.ajar * 1.3); core.visible = U.uGlow.value > 0.01;

    // From the block's own space to the page, seen as the citadel is seen.
    const c = Math.SQRT1_2, sn = Math.sin(TILT), cs = Math.cos(TILT); view.set(c, 0, -c, x, c * sn, -cs, c * sn, y, c * cs, sn, c * cs, 0, 0, 0, 0, 1);
    view.multiply(spin.makeRotationY((Math.sin(time * 0.45) * 0.22 + hand.x * 0.25) * calm + s.ajar * 0.5 + (seat?.turn ?? 0) * f + soft(0, 1, f) * Math.PI * 0.5));
    cells.forEach((cell, n) => {
      const wild = s.ajar * (0.85 + ((n * 7) % 5) * 0.14), part = size / CUT, gap = 1 + 0.003 * (1 - soft(0.5, 0.9, f)) + wild * 1.5; spot.copy(cell).multiplyScalar(part * gap); spot.y += Math.sin(time * 0.8 + n) * part * 0.14 * wild;
      turn.setFromEuler(tumble.set(wild * 0.7 * cell.z + Math.sin(time * 0.5 + n) * 0.12 * wild, wild * 0.5 * (cell.x - cell.z), wild * 0.7 * -cell.x)); one.compose(spot, turn, big.setScalar(part * (1 - wild * 0.3))).premultiply(view); block.setMatrixAt(n, one);
    }); block.instanceMatrix.needsUpdate = true;

    renderer.setRenderTarget(shade); renderer.clear(); renderer.render(lampScene, eye);
    if (wall.visible) [0, 1].forEach((i) => { blur.uniforms.uFrom!.value = i ? blurs[0]!.texture : shade.texture; blur.uniforms.uDeep!.value = i ? 0 : Math.log2(SHADE / 256); blur.uniforms.uStep!.value.set(i ? 0 : 1.5 / 256, i ? 1.5 / 256 : 0); renderer.setRenderTarget(blurs[i]!); renderer.render(flat, eye); });
    renderer.setRenderTarget(null); renderer.clear(); renderer.render(scene, eye); if (!shown) { shown = true; onReady(); }
  };
  const run = () => { cancelAnimationFrame(frame); if (visible && !document.hidden && share) { last = performance.now(); frame = requestAnimationFrame(draw); } };
  const seen = new IntersectionObserver(([e]) => { visible = e!.isIntersecting; run(); }); seen.observe(host); document.addEventListener("visibilitychange", run);
  const lost = (e: Event) => { e.preventDefault(); cancelAnimationFrame(frame); onLost(); }; canvas.addEventListener("webglcontextlost", lost);
  return {
    /** The other season has another tree. */
    season(to: Season) { threads = createThreads(growTree(to, 0.3), COUNT); knots.image.data = threads.out; tell(); U.uWinter.value = to === "winter" ? 1 : 0; stale = true; },
    stop() { cancelAnimationFrame(frame); removeEventListener("pointermove", onMove); document.removeEventListener("visibilitychange", run); canvas.removeEventListener("webglcontextlost", lost); seen.disconnect(); sizeWatch.disconnect(); themeWatch.disconnect(); trash.forEach((t) => t.dispose()); renderer.dispose(); },
  };
}
