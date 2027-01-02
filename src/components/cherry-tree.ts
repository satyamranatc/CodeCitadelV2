import {
  BufferGeometry, ClampToEdgeWrapping, CustomBlending, DataTexture, DoubleSide, DynamicDrawUsage, Float32BufferAttribute, FloatType, HalfFloatType, InstancedBufferAttribute, InstancedBufferGeometry,
  LinearFilter, LinearMipmapLinearFilter, Mesh, NearestFilter, OneFactor, OneMinusSrcAlphaFactor, OrthographicCamera, PlaneGeometry, RedFormat, RepeatWrapping, RGBAFormat, Scene, ShaderMaterial, Texture, Vector2, Vector4, WebGLRenderTarget, type WebGLRenderer,
} from "three";
import { along, createSway, createWind, FRONT, growTree, JOINTS, random, reaches, type Season, type Tree } from "@/lib/cherry-tree";
import { breathe } from "@/lib/pace";
import { prepare } from "./prepare";

/**
 * Draws the cherry tree of the landing page: bark, stems and blossoms, a bough out of focus behind them, and what the wind
 * carries off (petals in spring, powder snow in winter). It draws into a canvas that is already there, on top of what is in it.
 *
 * The blossoms are pictures (`public/sakura/blossoms*.webp`, 8 across and 4 down): the photographed petals of `petals-atlas.webp`,
 * folded into flowers in 3D and lit once by some two hundred soft lights. `tree-*.webp` are photos of this very tree at rest, so
 * the page can show it before (or without) this code; take them again when the tree changes.
 */

const SHEET: Record<Season, string> = { sakura: "/sakura/blossoms.webp", winter: "/sakura/blossoms-winter.webp" }, PETALS = "/sakura/petals-atlas.webp?v=2";

const pictures = new Map<string, Promise<HTMLImageElement>>();
export function picture(src: string) {
  let one = pictures.get(src);
  if (!one) { one = new Promise<HTMLImageElement>((ok, no) => { const img = new Image(); img.decoding = "async"; img.onload = () => ok(img); img.onerror = () => { pictures.delete(src); no(new Error(`Failed to load ${src}`)); }; img.src = src; }); pictures.set(src, one); }
  return one;
}
/** A picture with clear parts, kept so that its edges never pick up a dark or grey line. */
export function sheet(img: HTMLImageElement, sharp = 4) { const t = new Texture(img); t.premultiplyAlpha = true; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = sharp; t.needsUpdate = true; return t; }
/** For colours that are already multiplied by how solid they are. */
export const over = { transparent: true, depthWrite: false, depthTest: false, blending: CustomBlending, blendSrc: OneFactor, blendDst: OneMinusSrcAlphaFactor, blendSrcAlpha: OneFactor, blendDstAlpha: OneMinusSrcAlphaFactor } as const;

/* Every place is in the tree's own units; `spot` turns it into a place on the canvas. Nearer things slide a little more than far ones. */
const PLACE = /* glsl */ `
  uniform sampler2D uJoints; uniform vec4 uBox; uniform vec2 uSize, uLook; uniform float uTime, uStir;
  vec4 joint(float b, float t) { float f = t * ${(JOINTS - 1).toFixed(1)}, i = min(floor(f), ${(JOINTS - 2).toFixed(1)}); return mix(texelFetch(uJoints, ivec2(int(i), int(b)), 0), texelFetch(uJoints, ivec2(int(i) + 1, int(b)), 0), f - i); }
  vec2 turned(vec2 v, float a) { float c = cos(a), s = sin(a); return vec2(v.x * c - v.y * s, v.x * s + v.y * c); }
  vec4 spot(vec2 p, float z) { vec2 q = (uBox.xy + (p + uLook * (z + 0.35)) * uBox.z) / uSize; return vec4(q.x * 2.0 - 1.0, 1.0 - q.y * 2.0, -z * 0.5, 1.0); }`;
/* The name in the header stays easy to read: the tree is faint behind it. */
const CLEAR = /* glsl */ `
  uniform vec4 uLogo; uniform float uDark, uWinter;
  float clear() { return uLogo.z < 1.0 ? 1.0 : mix(0.13, 1.0, smoothstep(0.42, 1.0, length((gl_FragCoord.xy - uLogo.xy) / uLogo.zw))); }
  float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  uniform sampler2D uNoise; // Reading prepared noise is several times quicker than working it out for every dot.
  float noise(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }`;

const barkLook = { vertexShader: /* glsl */ `${PLACE}
  attribute vec2 rest, aBranch; attribute vec3 ring, aNormal, skin; attribute float deep, far; uniform float uWood, uBloom, uSnow; varying vec3 vN, vSkin; varying vec2 vAt; varying float vDeep;
  void main() { vec4 j = joint(aBranch.x, aBranch.y); vec2 n = turned(aNormal.xy, j.z); vN = vec3(n, aNormal.z); vSkin = skin; vDeep = deep; vAt = rest + ring.xy;
    // In the opening of the page it swells from the root to the twigs (the same sum as grownAt in lib/cherry-tree.ts). The snow settles after that.
    float t = clamp(uSnow > 0.5 ? uBloom * 1.9 - far * 0.9 : (uWood * ${(1 + FRONT).toFixed(2)} - far) / ${FRONT.toFixed(2)}, 0.0, 1.0); t *= t * (3.0 - 2.0 * t); gl_Position = spot(rest + j.xy + turned(ring.xy, j.z) * t, deep + ring.z * t * 0.004); }`,
fragmentShader: /* glsl */ `${CLEAR}
  varying vec3 vN, vSkin; varying vec2 vAt; varying float vDeep; uniform float uSnow, uShade;
  // Old cherry bark: long ridges that part and join, fine cracks, and pale short lines across it.
  // What is finer than a dot of the screen is left out: it would only glitter while the branch moves.
  float seen(float cells, float zoom) { return 1.0 - smoothstep(0.35, 0.95, cells * zoom); }
  float ridges(vec2 p, float zoom) {
    vec2 q = vec2(p.x * 0.062, p.y * 0.3); q += (vec2(noise(q * 1.1 + 7.0), noise(q * 1.1 + 19.0)) - 0.5) * vec2(1.6, 1.9);
    float a = noise(q) * 2.0 - 1.0, b = noise(q * vec2(2.6, 2.3) + 11.0) * 2.0 - 1.0; a = sqrt(a * a + 0.008) - 0.05; b = sqrt(b * b + 0.02) - 0.08; float s1 = seen(1.1, zoom), s2 = seen(2.6, zoom), rough = 0.5; if (s1 > 0.0) rough += (noise(p * vec2(0.7, 1.1)) - 0.5) * 0.6 * s1; if (s2 > 0.0) rough += (noise(p * vec2(1.9, 2.6)) - 0.5) * 0.4 * s2;
    return smoothstep(0.0, 0.34, a) * 0.52 + mix(0.17, smoothstep(0.0, 0.42, b) * 0.26, seen(0.7, zoom)) + rough * 0.3; // Dark where two ridges meet: a crack.
  }
  void main() {
    vec3 N = normalize(vN); vec2 dx = dFdx(vSkin.xy), dy = dFdy(vSkin.xy); float thick = smoothstep(1.5, 9.0, vSkin.z), h = 0.0, zoom = max(length(dx) + length(dy), 0.001);
    if (uSnow < 0.5) { h = ridges(vSkin.xy, zoom); vec2 g = vec2(0.0); if (uShade > 0.01) { float e = clamp(zoom * 1.1, 0.4, 1.8); vec2 k = (vec2(ridges(vSkin.xy + vec2(e, 0.0), zoom), ridges(vSkin.xy + vec2(0.0, e), zoom)) - h) / e; g = vec2(dot(k, dx), dot(k, dy)) * uShade; } N = normalize(N + vec3(-g.x, g.y, 0.0) / zoom * mix(0.35, 2.0, thick)); } vec3 L = normalize(vec3(-0.42, -0.78, 0.52)); float d = dot(N, L), wrap = clamp((d + 0.35) / 1.35, 0.0, 1.0);
    vec3 c;
    if (uSnow > 0.5) { // The snow that lies along the top of it.
      float grain = 0.5 + (noise(vSkin.xy * 1.2) - 0.5) * 0.7 * seen(1.2, zoom) + (noise(vSkin.xy * 3.1) - 0.5) * 0.4 * seen(3.1, zoom); vec3 M = normalize(N + vec3(noise(vSkin.xy * 0.45) - 0.5, noise(vSkin.xy * 0.45 + 9.0) - 0.5, 0.0) * 0.7); float w = clamp((dot(M, L) + 0.5) / 1.5, 0.0, 1.0);
      c = mix(vec3(0.50, 0.61, 0.96), vec3(0.955, 0.972, 1.0), smoothstep(0.12, 0.8, w + (grain - 0.5) * 0.2)); c = mix(c, vec3(0.70, 0.79, 1.0), pow(1.0 - clamp(abs(N.z), 0.0, 1.0), 2.5) * 0.6); c += step(0.985, hash(floor(vSkin.xy))) * 0.12 * seen(1.0, zoom); c *= mix(1.0, 0.82, uDark);
    } else {
      float lines = smoothstep(0.7, 0.86, noise(vSkin.xy * vec2(0.8, 0.34) + 31.0)) * smoothstep(0.45, 0.7, noise(vSkin.xy * vec2(0.09, 0.2))) * thick, pale = smoothstep(0.5, 0.78, noise(vSkin.xy * vec2(0.05, 0.12) + 60.0) * 0.7 + noise(vSkin.xy * vec2(0.4, 0.6)) * 0.3);
      vec3 deep = mix(vec3(0.055, 0.04, 0.17), vec3(0.075, 0.10, 0.25), uWinter), mid = mix(vec3(0.225, 0.20, 0.47), vec3(0.27, 0.33, 0.58), uWinter), top = mix(vec3(0.66, 0.65, 0.93), vec3(0.70, 0.79, 0.98), uWinter);
      c = mix(deep, mid, smoothstep(0.12, 0.9, h) * (0.35 + wrap * 0.75)); c = mix(c, top, smoothstep(0.42, 1.0, wrap) * (0.10 + h * 0.62)); c = mix(c, mix(mid, top, 0.55) * (0.45 + 0.75 * wrap), pale * 0.42 * h); c = mix(c, top * 0.72, lines * 0.38 * (0.25 + wrap)); c *= 0.66 + 0.46 * noise(vAt * 0.04 + 3.0);
      c += mix(vec3(0.16, 0.12, 0.42), vec3(0.2, 0.3, 0.5), uWinter) * pow(1.0 - abs(N.z), 3.0) * 0.5 * smoothstep(-0.1, -0.7, d);
      c = mix(c, mix(vec3(0.60, 0.585, 0.90), vec3(0.74, 0.80, 0.96), uWinter), clamp(-vDeep * 0.42, 0.0, 0.8) * (vDeep < -1.5 ? 1.0 : 0.72)); // Air between us and what is further off.
      if (uWinter > 0.5) { float frost = smoothstep(0.45, 1.05, noise(vSkin.xy * vec2(0.09, 0.3)) * 0.35 + noise(vSkin.xy * 1.3) * 0.22 + wrap * 0.62); c = mix(c, vec3(0.80, 0.87, 1.0), frost * 0.7); }
      c *= mix(1.0, 0.92, uDark); c += uDark * vec3(0.05, 0.05, 0.11);
    }
    float a = clear(); gl_FragColor = vec4(c * a, a);
  }` };

const FORM = /* glsl */ `${PLACE}
  attribute vec4 iSpot, iForm, iAt; attribute float iDense, iFar; uniform float uWinter, uBloom;
  // How far this one has opened. In the opening of the page they open one after another, from the root to the twigs, each in its own time.
  float open() { return uBloom > 0.999 ? 1.0 : clamp((uBloom * 2.0 - iAt.w * 0.55 - iFar * 0.65) / 0.8, 0.0, 1.0); }
  float stalk() { float t = min(open() * 2.4, 1.0); return t * (2.0 - t); }
  // It leans with the wind, nods together with its neighbours on the twig, and shivers by itself, but only in a gust.
  float swing(vec4 j) { float s = iAt.w * 6.283, near = iAt.x * 1.9 + iAt.y * 5.0, w = abs(j.w), lively = w / (1.0 + w * 0.45); return 0.2 * j.w / (1.0 + w * 0.7) * (0.65 + iAt.w * 0.7) + sin(uTime * (1.5 + iAt.w * 0.8) + near + s * 0.35) * 0.05 * lively + sin(uTime * (4.1 + iAt.w * 1.9) + s * 3.0) * 0.022 * lively * lively; }`;
const stemLook = { vertexShader: /* glsl */ `${FORM}
  varying float vT, vLight;
  void main() { vec4 j = joint(iAt.x, iAt.y); float a = j.z + swing(j) * 0.6, L = length(iSpot.zw), t = position.y; vec2 to = iSpot.zw * stalk(), side = vec2(-to.y, to.x) / max(L, 0.01); bool none = uWinter > 0.5 && iForm.z > 15.5;
    vec2 p = to * t + side * (sin(t * 3.14) * (iAt.w - 0.5) * L * 0.22 + position.x * mix(1.25, 0.85, t)); vT = t; vLight = iAt.z; gl_Position = none ? vec4(2.0, 2.0, 0.0, 1.0) : spot(iSpot.xy + j.xy + turned(p, a), iForm.w); }`,
fragmentShader: /* glsl */ `${CLEAR} varying float vT, vLight; void main() { vec3 c = mix(mix(vec3(0.24, 0.19, 0.50), vec3(0.47, 0.30, 0.68), vT), vec3(0.45, 0.52, 0.80), uWinter * 0.75) * (0.62 + 0.5 * vLight); float a = clear(); gl_FragColor = vec4(c * a, a); }` };
const bloomLook = { vertexShader: /* glsl */ `${FORM}
  varying vec2 vUv, vTile, vYoung; varying float vLight, vDense, vSeed, vDeep, vTurn, vOpen;
  void main() {
    vec4 j = joint(iAt.x, iAt.y); float s = swing(j), t = j.z + s; bool hung = uWinter > 0.5 ? iForm.z > 7.5 && iForm.z < 15.5 : iForm.z > 15.5, still = uWinter > 0.5 && iForm.z > 15.5; if (still) { t = j.z; s = 0.0; }
    // First a closed bud that swells on its stem, then petals that come apart, then the open flower.
    float way = open(), wide = way < 0.999 ? smoothstep(0.0, 0.34, way) * mix(0.62, 1.0, smoothstep(0.3, 1.0, way)) * (1.0 + 0.07 * sin(smoothstep(0.55, 1.0, way) * 3.14)) : 1.0, turn = iForm.y, hang = hung ? 1.0 : 0.0; vOpen = still || (uWinter > 0.5 && iForm.z > 11.5) ? 1.0 : way;
    if (vOpen < 0.999) { float k = smoothstep(0.42, 0.95, way), down = atan(iSpot.w, iSpot.z) - 1.5708; down = clamp(down < -3.1416 ? down + 6.2832 : down, -1.5, 1.5) * 0.8; turn = mix(down, turn, k); hang = mix(1.0, hang, k); }
    float young = uWinter > 0.5 ? 12.0 + floor(iAt.w * 3.99) : 27.0 + floor(iAt.w * 4.99); vYoung = vec2(mod(young, 8.0), 3.0 - floor(young / 8.0));
    vec2 at = turned(iSpot.zw * stalk(), j.z + s * 0.6), q = position.xy * wide * vec2(1.0 - 0.045 * (1.0 + sin(uTime * (1.7 + iAt.w * 0.9) + iAt.w * 40.0)) * min(abs(j.w), 1.5), 1.0); q.y += 0.2 * hang * min(1.0, wide * 1.2); vTurn = turn + t;
    vUv = uv; vTile = vec2(mod(iForm.z, 8.0), 3.0 - floor(iForm.z / 8.0)); vLight = iAt.z; vDense = iDense; vSeed = iAt.w; vDeep = iForm.w; gl_Position = spot(iSpot.xy + j.xy + at + turned(q * iForm.x * 1.14, vTurn), iForm.w);
  }`,
fragmentShader: /* glsl */ `${CLEAR}
  uniform sampler2D uSheet; uniform float uShade, uCrisp; varying vec2 vUv, vTile, vYoung; varying float vLight, vDense, vSeed, vDeep, vTurn, vOpen;
  vec4 one(vec2 tile, vec2 p, float soft) { return texture2D(uSheet, (tile + clamp(p, 0.012, 0.988)) / vec2(8.0, 4.0), soft); }
  // While it opens the bud gives way to the half-open flower, and that to the open one: its petals come out from the middle.
  vec4 look(vec2 p, float soft) {
    if (vOpen > 0.999) return one(vTile, p, soft);
    float a = smoothstep(0.34, 0.56, vOpen), b = smoothstep(0.58, 0.86, vOpen); vec2 half1 = uWinter > 0.5 ? vec2(3.0, 2.0) : vec2(floor(vSeed * 2.99), 0.0);
    vec4 c = mix(one(vYoung, p, soft), one(half1, (p - 0.5) / mix(0.72, 1.0, a) + 0.5, soft), a); return b > 0.0 ? mix(c, one(vTile, (p - 0.5) / mix(0.66, 1.0, b) + 0.5, soft), b) : c;
  }
  void main() {
    vec4 t = look(vUv, uCrisp); vec3 c = t.rgb; float grey = dot(c, vec3(0.3, 0.5, 0.2)); c = max(mix(vec3(grey), c, uWinter > 0.5 ? 1.35 : 1.3), 0.0);
    // Inside the tree less light arrives, and what does has come through other petals: deeper and more violet, never grey.
    vec3 shade = uWinter > 0.5 ? mix(vec3(0.60, 0.70, 1.02), vec3(1.03, 1.06, 1.10), vLight) : mix(vec3(0.50, 0.425, 0.90), vec3(1.05, 1.02, 1.04), vLight); c *= shade;
    if (uWinter < 0.5) { c = mix(c, c * mix(vec3(0.91, 0.95, 1.06), vec3(1.03, 0.94, 1.04), vSeed), 0.85); vec3 air = vec3(0.80, 0.78, 0.99); c = mix(c, air * t.a, clamp(-vDeep * 0.34, 0.0, 0.26)); }
    float a = t.a;
    if (uShade > 0.01 && vDense > 0.55 && a < 0.99) { float cs = cos(vTurn), sn = sin(vTurn); vec2 o = vec2(0.055, 0.085); o = vec2(o.x * cs + o.y * sn, o.x * sn - o.y * cs); float under = look(vUv + o * vec2(-1.0, 1.0), 1.5).a * 0.32 * smoothstep(0.55, 1.0, vDense) * (1.0 - a) * uShade; c += (uWinter > 0.5 ? vec3(0.36, 0.44, 0.86) : vec3(0.36, 0.27, 0.86)) * under; a += under; }
    c *= mix(1.0, 0.86, uDark); float k = clear(); gl_FragColor = vec4(c, a) * k;
  }` };

const flat = (v: string, f: string) => ({ vertexShader: `varying vec2 vUv; ${v}`, fragmentShader: `varying vec2 vUv; ${f}` });

export interface Cherry { draw(dt: number, scroll: number): void; /** How far the bark has grown from the root to the twigs, and how far the blossoms are open, 0 to 1. With neither, nothing is drawn. */ grow(wood: number, bloom: number): void; /** How far the wind has moved each joint, and how the eye has shifted. */ sway: { out: Float32Array; look: { x: number; y: number } }; place(): void; dark(on: boolean): void; plain(on: boolean): void; gust(x: number, y: number, vx: number, vy: number): void; dispose(): void }

/** `box` is the element the tree fills, `host` the one the canvas covers. `small` grows a lighter tree for phones. */
export async function plantCherry(renderer: WebGLRenderer, host: HTMLElement, box: HTMLElement, season: Season, { small = false, logo = true } = {}): Promise<Cherry> {
  const [img, petals] = await Promise.all([picture(SHEET[season]), picture(PETALS)]), winter = season === "winter", tree = growTree(season, small ? 0.8 : 1), wind = createWind(), sway = createSway(tree), r = random(5);
  const joints = new DataTexture(sway.out, JOINTS, tree.branches.length, RGBAFormat, FloatType); joints.minFilter = joints.magFilter = NearestFilter; joints.needsUpdate = true;
  const blossoms = sheet(img, 8), loose = sheet(petals), grain = new DataTexture(Uint8Array.from({ length: 65536 }, () => r() * 255), 256, 256, RedFormat), trash: { dispose(): void }[] = [joints, blossoms, loose, grain]; grain.wrapS = grain.wrapT = RepeatWrapping; grain.minFilter = grain.magFilter = LinearFilter; grain.needsUpdate = true;
  const U = { uJoints: { value: joints as Texture }, uNoise: { value: grain }, uBox: { value: new Vector4() }, uSize: { value: new Vector2(1, 1) }, uLook: { value: new Vector2() }, uTime: { value: 0 }, uStir: { value: 0 }, uLogo: { value: new Vector4() }, uDark: { value: 0 }, uWinter: { value: winter ? 1 : 0 }, uSheet: { value: blossoms }, uShade: { value: 1 }, uCrisp: { value: 0 }, uWood: { value: 1 }, uBloom: { value: 1 } }; let shade = 1;
  const make = (look: { vertexShader: string; fragmentShader: string }, more = {}, own = {}) => { const m = new ShaderMaterial({ ...look, ...more, uniforms: { ...U, ...own } }); trash.push(m); return m; };
  const eye = new OrthographicCamera(-1, 1, 1, -1, 0, 1), scene = new Scene(), add = (g: BufferGeometry, m: ShaderMaterial, order: number, to = scene) => { const x = new Mesh(g, m); x.frustumCulled = false; x.renderOrder = order; to.add(x); trash.push(g); return x; };

  /** How far a place on a branch is from the root, 0 to 1. */
  const far = (() => { const way = reaches(tree); return (of: Tree, i: number, t: number) => of === tree ? (way.foot[i]! + of.branches[i]!.length * t) / way.far : 0; })();
  /** The branches as half tubes (only the side we see), or the snow that lies on them. */
  const wood = (of: Tree, snow: boolean) => {
    const rest: number[] = [], ring: number[] = [], nor: number[] = [], at: number[] = [], skin: number[] = [], deep: number[] = [], away0: number[] = [], ix: number[] = [], q = random(snow ? 8 : 3);
    of.branches.forEach((b, i) => {
      const n = Math.max(7, Math.ceil(b.length / (snow ? 3.2 : b.r[0]! > 6 ? 5 : 8))), sides = b.r[0]! > 6 ? 14 : 7, off = q() * 900, first = rest.length / 2, lumps = Array.from({ length: 40 }, () => q());
      for (let k = 0; k <= n; k++) {
        const t = k / n, p = along(b, t), s = t * b.length, foot = b.parent >= 0 ? 1 + (b.r[0]! > 3 ? 0.7 : 0.3) * Math.exp(-s / Math.max(3, b.r[0]! * 0.9)) : 1, knots = 1 + (b.r[0]! > 3 ? 0.09 : 0.14) * Math.sin(s * (b.r[0]! > 6 ? 0.075 : 0.42) + off) + 0.05 * Math.sin(s * 0.21 + off * 2);
        const R = p.r * foot * knots * Math.min(1, 0.25 + (1 - t) * b.length / 9), level = Math.abs(Math.cos(p.way)), l = (s / 19) % 38, li = Math.floor(l), lf = l - li, lump = lumps[li]! * (1 - lf) + lumps[li + 1]! * lf, much = Math.max(0, level * 1.25 - 0.35) * (0.35 + lump * 1.05) * Math.min(1, t * 14, (1 - t) * 9 + 0.15), cap = (1.8 + R * 0.4) * much, up = Math.cos(p.way) >= 0 ? -1 : 1;
        for (let a = 0; a <= sides; a++) {
          const w = (a / sides) * Math.PI, c = Math.cos(w), z = Math.sin(w); let acr: number, out: number, na = c, nz = z;
          if (snow) { const wide = c * up, k = Math.min(1, much * 3), full = k * k * (3 - 2 * k), base = R * (0.99 - 0.57 * full); acr = up * (base + (wide > 0 ? wide * (cap * full + (R - base)) : wide * R * 0.28 * full)); out = (R * 0.9 * z + 2) * full; na = c * (wide > 0 ? 1 : 0.7); nz = z; } else { acr = c * R; out = z * R; }
          const nx = -Math.sin(p.way), ny = Math.cos(p.way); rest.push(p.x, p.y); ring.push(nx * acr, ny * acr, out); nor.push(nx * na, ny * na, nz); at.push(i, t); skin.push(s + off, (a / sides) * Math.PI * Math.max(R, 1.4) + off, R); deep.push(b.z + (snow ? 0.02 : 0)); away0.push(far(of, i, t));
        }
      }
      for (let k = 0; k < n; k++) for (let a = 0; a < sides; a++) { const o = first + k * (sides + 1) + a; ix.push(o, o + 1, o + sides + 2, o, o + sides + 2, o + sides + 1); }
    });
    const g = new BufferGeometry(), set = (name: string, v: number[], size: number) => g.setAttribute(name, new Float32BufferAttribute(v, size)); set("position", new Array<number>((rest.length / 2) * 3).fill(0), 3); set("rest", rest, 2); set("ring", ring, 3); set("aNormal", nor, 3); set("aBranch", at, 2); set("skin", skin, 3); set("deep", deep, 1); set("far", away0, 1); g.setIndex(ix); return g;
  };
  /** Blossoms and their stems: one small shape, drawn many times. */
  const flowers = (of: Tree, from: number, to: number, order: number, target = scene) => {
    const some = of.blooms.slice(from, to), n = some.length; if (!n) return;
    const spot = new Float32Array(n * 4), form = new Float32Array(n * 4), at = new Float32Array(n * 4), dense = new Float32Array(n), away = new Float32Array(n); some.forEach((o, i) => { const c = along(of.branches[o.branch]!, o.at); spot.set([c.x, c.y, o.dx, o.dy], i * 4); form.set([o.size, o.turn, o.tile, o.z], i * 4); at.set([o.branch, o.at, o.light, o.seed], i * 4); dense[i] = o.dense; away[i] = far(of, o.branch, o.at); });
    const all = { iSpot: new InstancedBufferAttribute(spot, 4), iForm: new InstancedBufferAttribute(form, 4), iAt: new InstancedBufferAttribute(at, 4), iDense: new InstancedBufferAttribute(dense, 1), iFar: new InstancedBufferAttribute(away, 1) };
    const shape = (base: BufferGeometry) => { const g = new InstancedBufferGeometry(); g.index = base.index; Object.entries(base.attributes).forEach(([k, v]) => g.setAttribute(k, v)); Object.entries(all).forEach(([k, v]) => g.setAttribute(k, v)); g.instanceCount = n; return g; };
    const strip = new PlaneGeometry(1, 1, 1, 5); strip.translate(0, 0.5, 0); const face = new PlaneGeometry(1, 1); const y = face.attributes.position!; for (let i = 0; i < 4; i++) y.setY(i, -y.getY(i));
    add(shape(strip), stems, order, target); add(shape(face), blooms, order + 1, target);
  };
  const bark = make(barkLook, { side: DoubleSide, ...over, depthTest: true, depthWrite: true }, { uSnow: { value: 0 } }), stems = make(stemLook, { side: DoubleSide, ...over }), blooms = make(bloomLook, { side: DoubleSide, ...over });

  // What stands far behind is drawn once and blurred, like a lens does; afterwards only that picture moves.
  const haze = new WebGLRenderTarget(640, 320, { depthBuffer: true, type: HalfFloatType }), half = new WebGLRenderTarget(640, 320, { depthBuffer: false, type: HalfFloatType }); [haze, half].forEach((x) => { x.texture.wrapS = x.texture.wrapT = ClampToEdgeWrapping; trash.push(x); });
  const blurFar = async () => {
    const back = growTree(season, 0.75, true), still = new DataTexture(new Float32Array(back.branches.length * JOINTS * 4), JOINTS, back.branches.length, RGBAFormat, FloatType), far = new Scene(), was = renderer.getRenderTarget(); still.needsUpdate = true;
    add(wood(back, false), bark, 0, far); flowers(back, 0, back.blooms.length, 1, far); await breathe();
    const pass = new ShaderMaterial({ ...over, blending: CustomBlending, blendDst: OneMinusSrcAlphaFactor, uniforms: { t: { value: haze.texture }, d: { value: new Vector2() } }, ...flat("void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", "uniform sampler2D t; uniform vec2 d; void main() { vec4 s = vec4(0.0); float w = 0.0; for (int i = -7; i <= 7; i++) { float x = float(i), k = exp(-x * x / 18.0); s += texture2D(t, vUv + d * x) * k; w += k; } gl_FragColor = s / w; }") }), quad = new Scene(), whole = new Mesh(new PlaneGeometry(2, 2), pass); whole.frustumCulled = false; quad.add(whole);
    await prepare(renderer, far, eye, { pictures: [grain, blossoms], target: haze }); await prepare(renderer, quad, eye, { target: half });
    const keep = [U.uBox.value.clone(), U.uSize.value.clone(), U.uLogo.value.clone()] as const; U.uJoints.value = still; U.uBox.value.set(40, 40, 0.56, 0); U.uSize.value.set(640, 320); U.uLogo.value.set(0, 0, 0, 0); U.uLook.value.set(0, 0);
    const auto = renderer.autoClear; renderer.autoClear = true; renderer.setRenderTarget(haze); renderer.render(far, eye);
    for (let i = 0; i < 2; i++) { pass.uniforms.t!.value = haze.texture; pass.uniforms.d!.value.set(1.15 / 640, 0); renderer.setRenderTarget(half); renderer.render(quad, eye); pass.uniforms.t!.value = half.texture; pass.uniforms.d!.value.set(0, 1.15 / 320); renderer.setRenderTarget(haze); renderer.render(quad, eye); }
    renderer.setRenderTarget(was); renderer.autoClear = auto; still.dispose(); pass.dispose(); whole.geometry.dispose(); half.dispose(); U.uJoints.value = joints; U.uBox.value.copy(keep[0]); U.uSize.value.copy(keep[1]); U.uLogo.value.copy(keep[2]);
  };
  const drift = make({ vertexShader: `${PLACE} varying vec2 vUv; void main() { vUv = uv; vec2 p = vec2(uv.x * 640.0 - 40.0, (1.0 - uv.y) * 320.0 - 40.0) / 0.56; float free = smoothstep(0.0, 900.0, p.x + p.y * 1.2); p += vec2(sin(uTime * 0.55 + p.x * 0.006), cos(uTime * 0.7 + p.x * 0.008 + p.y * 0.01)) * (3.0 + 9.0 * uStir) * (0.3 + free); gl_Position = spot(p, -1.6); }`, fragmentShader: `${CLEAR} uniform sampler2D uFar; uniform float uBloom; varying vec2 vUv; void main() { gl_FragColor = texture2D(uFar, vUv) * clear() * smoothstep(0.1, 1.0, uBloom) * mix(0.62, 0.5, uDark); }` }, { ...over }, { uFar: { value: haze.texture } });

  const middle = tree.blooms.findIndex((o) => o.z > -0.08), split = middle < 0 ? tree.blooms.length : middle;
  add(new PlaneGeometry(1, 1, 24, 12), drift, 0); await breathe(); flowers(tree, 0, split, 1); await breathe(); add(wood(tree, false), bark, 3); await breathe(); if (winter) add(wood(tree, true), make(barkLook, { side: DoubleSide, ...over, depthTest: true, depthWrite: true }, { uSnow: { value: 1 } }), 4); flowers(tree, split, tree.blooms.length, 5);

  // Petals the wind takes off the tree (in winter: puffs of powder snow). Each one starts where a blossom really is.
  const COUNT = winter ? (small ? 40 : 90) : small ? 16 : 38, fly = Array.from({ length: COUNT }, () => ({ x: 0, y: 0, vx: 0, vy: 0, z: 0, age: 9, life: 0, size: 0, a: 0, b: 0, c: 0, sa: 0, sb: 0, sc: 0 })), spots = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4).setUsage(DynamicDrawUsage), spins = new InstancedBufferAttribute(new Float32Array(COUNT * 4), 4).setUsage(DynamicDrawUsage);
  { const g = new InstancedBufferGeometry(), base = new PlaneGeometry(1, 1, 6, 6), p = base.attributes.position!; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, (0.25 - x * x) * -0.5 + Math.cos(y * Math.PI) * 0.12 + x * y * 0.3); } base.computeVertexNormals(); g.index = base.index; Object.entries(base.attributes).forEach(([k, v]) => g.setAttribute(k, v)); g.setAttribute("iPos", spots); g.setAttribute("iSpin", spins); g.setAttribute("iTile", new InstancedBufferAttribute(Float32Array.from({ length: COUNT }, () => Math.floor(r() * 8)), 1)); g.instanceCount = COUNT;
    add(g, make({ vertexShader: `${PLACE} attribute vec4 iPos, iSpin; attribute float iTile; uniform float uWinter; varying vec2 vUv, vTile; varying vec3 vN; varying float vA; void main() { vec3 p = position, n = normal; if (uWinter < 0.5) { float c = cos(iSpin.x), s = sin(iSpin.x); p.yz = vec2(p.y * c - p.z * s, p.y * s + p.z * c); n.yz = vec2(n.y * c - n.z * s, n.y * s + n.z * c); c = cos(iSpin.y); s = sin(iSpin.y); p.xz = vec2(p.x * c + p.z * s, p.z * c - p.x * s); n.xz = vec2(n.x * c + n.z * s, n.z * c - n.x * s); p.xy = turned(p.xy, iSpin.z); n.xy = turned(n.xy, iSpin.z); } vUv = uv; vTile = vec2(mod(iTile, 4.0), 1.0 - floor(iTile / 4.0)); vN = n; vA = iPos.w; gl_Position = spot(iPos.xy + p.xy * iPos.z, iSpin.w); }`,
      fragmentShader: `${CLEAR} uniform sampler2D uLoose; varying vec2 vUv, vTile; varying vec3 vN; varying float vA; void main() { if (uWinter > 0.5) { float d = length(vUv - 0.5) * 2.0, a = pow(max(0.0, 1.0 - d), 1.7) * vA; vec3 c = mix(vec3(0.72, 0.80, 1.0), vec3(1.0), uDark); gl_FragColor = vec4(c, 1.0) * a; return; } vec4 t = texture2D(uLoose, (vTile + clamp(vUv, 0.015, 0.985)) / vec2(4.0, 2.0)); vec3 N = normalize(vN), L = normalize(vec3(-0.42, -0.78, 0.52)); float d = dot(N, L); vec3 c = t.rgb * vec3(1.05, 0.95, 1.04); c = mix(c, vec3(0.82, 0.80, 1.0) * t.a, 0.18); c *= mix(vec3(0.74, 0.70, 0.98), vec3(1.05), 0.35 + 0.65 * abs(d)); gl_FragColor = vec4(c * mix(1.0, 0.86, uDark), t.a) * vA * clear(); }` }, { side: DoubleSide, ...over }, { uLoose: { value: loose } }), 7); }
  let due = 0.4, shine = 0; const w = { x: 0, y: 0 };
  const release = () => {
    const f = fly.find((o) => o.age >= o.life); if (!f) return; const o = tree.blooms[Math.floor(r() * tree.blooms.length)]!, c = along(tree.branches[o.branch]!, o.at), q = (o.branch * JOINTS + Math.min(JOINTS - 1, Math.round(o.at * (JOINTS - 1)))) * 4; if (c.y < 6 && r() < 0.8) return;
    Object.assign(f, { x: c.x + o.dx + sway.out[q]!, y: c.y + o.dy + sway.out[q + 1]!, vx: 0, vy: 0, z: r() * 1.2 - 0.2, age: 0, life: winter ? 1.6 + r() * 2.2 : 7 + r() * 6, size: winter ? 2 + r() * r() * 11 : 15 + r() * 9, a: r() * 6, b: r() * 6, c: r() * 6, sa: (r() - 0.5) * 3.4, sb: (r() - 0.5) * 3, sc: (r() - 0.5) * 1.6 });
  };
  const carry = (dt: number) => {
    if (U.uBloom.value < 0.9) due = Math.max(due, 0.3); due -= dt * (winter ? 5 + wind.stir * 60 : 1 + wind.stir * 8); while (due < 0) { due += winter ? 0.5 + r() * 0.5 : 0.7 + r() * 1.3; release(); }
    fly.forEach((f, i) => { f.age += dt; const on = f.age < f.life; if (on) { wind.at(f.x, f.y, w); const lift = Math.sin(f.age * 2.3 + f.a) * 0.5; f.vx += ((winter ? 20 : 46) + w.x * (winter ? 60 : 88) + lift * 26 - f.vx) * Math.min(1, dt * 1.5); f.vy += ((winter ? 26 : 34) + w.y * 80 + Math.cos(f.age * 1.9 + f.b) * 22 - f.vy) * Math.min(1, dt * 1.7); f.x += f.vx * dt; f.y += f.vy * dt; const go = 0.5 + Math.min(2.4, Math.hypot(w.x, w.y)) * 0.6; f.a += f.sa * go * dt; f.b += f.sb * go * dt; f.c += f.sc * go * dt; }
      const show = on ? Math.min(1, f.age * 5, (f.life - f.age) * (winter ? 1 : 0.9)) * (winter ? 0.75 : 1) : 0; spots.setXYZW(i, f.x, f.y, show > 0 ? f.size : 0, show); spins.setXYZW(i, f.a, f.b, f.c, f.z); }); spots.needsUpdate = spins.needsUpdate = true;
  };

  const place = () => {
    const h = host.getBoundingClientRect(), b = box.getBoundingClientRect(); U.uSize.value.set(Math.max(1, h.width), Math.max(1, h.height)); U.uBox.value.set(b.left - h.left, b.top - h.top, b.width / 1000, 0);
    const k = renderer.getPixelRatio(); U.uCrisp.value = k > 1.4 ? -0.3 : 0; const wide = logo && innerWidth >= 1024; U.uLogo.value.set(Math.max(120, h.width / 2 - 520) * k + 81 * k, (h.height - 38) * k, wide ? 150 * k : 0, 62 * k);
  };
  let ox = 0, oy = 0, seen = 0, aimX = 0, aimY = 0;
  const units = (e: PointerEvent) => { const h = host.getBoundingClientRect(); return [(e.clientX - h.left - U.uBox.value.x) / U.uBox.value.z, (e.clientY - h.top - U.uBox.value.y) / U.uBox.value.z] as const; };
  const move = (e: PointerEvent) => { const [x, y] = units(e), dt = (e.timeStamp - seen) / 1000; if (dt > 0.004) { if (seen && dt < 0.15) wind.push(x, y, (x - ox) / dt, (y - oy) / dt); ox = x; oy = y; seen = e.timeStamp; } if (e.pointerType !== "touch") { aimX = (e.clientX / innerWidth - 0.5) * -9; aimY = (e.clientY / innerHeight - 0.5) * -6; } };
  place(); await blurFar(); await prepare(renderer, scene, eye, { pictures: [loose] }); addEventListener("pointermove", move, { passive: true });
  return {
    draw(dt, scroll) {
      wind.step(dt, scroll); sway.step(dt, wind); joints.needsUpdate = true; carry(dt); shine += (wind.stir - shine) * Math.min(1, dt * 2); U.uShade.value += Math.max(-dt, Math.min(dt, shade - U.uShade.value)); U.uTime.value = wind.time; U.uStir.value = shine; U.uLook.value.x += (aimX - U.uLook.value.x) * Math.min(1, dt * 2.2); U.uLook.value.y += (aimY - U.uLook.value.y) * Math.min(1, dt * 2.2);
      if (U.uWood.value + U.uBloom.value <= 0) return; const auto = renderer.autoClear; renderer.autoClear = false; renderer.clearDepth(); renderer.render(scene, eye); renderer.autoClear = auto;
    },
    grow(wood, bloom) { U.uWood.value = wood; U.uBloom.value = bloom; }, sway: { out: sway.out, look: U.uLook.value },
    place, dark(on) { U.uDark.value = on ? 1 : 0; }, plain(on) { shade = on ? 0 : 1; }, gust: wind.push,
    dispose() { removeEventListener("pointermove", move); trash.forEach((x) => x.dispose()); },
  };
}
