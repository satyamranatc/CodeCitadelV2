/**
 * Pure, deterministic 3D choreography and wind physics for the landing page Sakura experience.
 *
 * Every petal state (position, 3D tumble rotation, scale, opacity, optical circle-of-confusion blur)
 * is evaluated analytically from `(scrollProgress, ambientTime)` so scrubbing forward and backward
 * at any speed is completely smooth with zero jumps or particle resets.
 */

export interface SakuraView {
  /** Scroll-driven progress across the landing Story section, clamped to [0, 1]. */
  progress: number;
  /** Gentle normalized wind boost [0, 1] driven by scroll velocity & stage. */
  breeze: number;
}

export const SAKURA_START: SakuraView = { progress: 0, breeze: 0 };

export type PetalLayer = "back" | "front";

export interface PetalSeed {
  id: number;
  /** Which render pass draws this petal: behind hero/castle ("back") or foreground bokeh / front orbit ("front"). */
  layer: PetalLayer;
  /** Which of the 8 macro petals (0..7) in the 4x2 texture atlas. */
  variant: number;
  /** Starting point on the upper-left sakura canopy in normalized world units. */
  originX: number;
  originY: number;
  originZ: number;
  /** Scroll progress at which this petal detaches (negative = already drifting gracefully at scroll = 0). */
  detachAt: number;
  /** How fast scroll advances this petal along its stream. */
  travelSpeed: number;
  /** Ambient time drift multiplier so the scene breathes gently when scroll is stationary. */
  ambientRate: number;
  /** Whether this petal belongs to the serene opening ambient stream (loops smoothly when idle). */
  ambientLoop: boolean;
  /** Curved diagonal wind-stream bend parameters. */
  archY: number;
  swirlAmp: number;
  swirlFreq: number;
  swirlPhase: number;
  /** Depth lane: foreground lens pass vs mid-stream vs deep background. */
  targetZ: number;
  /** Final orbital parameters around the right-side CodeCitadel voxel castle. */
  orbitRadius: number;
  orbitAngle: number;
  orbitY: number;
  orbitSpeed: number;
  /** Base visual size in world units. */
  size: number;
  /** Tumble rotation frequencies (rad per unit travel). */
  rotX: number;
  rotY: number;
  rotZ: number;
  rotPhase: number;
  /** Subtle tint variation between pale lilac-white, lavender, periwinkle, and soft indigo. */
  tintMix: number;
  /** Optional dedicated lane for opening edge-bokeh petals (lower-left, lower-center, far-right). */
  bokehLane: 0 | 1 | 2 | 3;
}

export interface PetalPose {
  x: number;
  y: number;
  z: number;
  rx: number;
  ry: number;
  rz: number;
  scale: number;
  alpha: number;
  /** Optical bokeh softness [0 = razor sharp, 1 = creamy lens blur]. */
  blur: number;
  /** Directional wind-streak elongation for ultra-close foreground bokeh petals. */
  streak: number;
}

export interface CameraPose {
  x: number;
  y: number;
  z: number;
  lookX: number;
  lookY: number;
  lookZ: number;
  /** Branch reveal & parallax push factor. */
  canopyShiftX: number;
  canopyShiftY: number;
  canopyShiftZ: number;
  canopyAlpha: number;
  /** Foreground bottom-left bokeh cluster shift & fade as camera pushes past it. */
  fgBokehX: number;
  fgBokehY: number;
  fgBokehAlpha: number;
  /** Spring breeze strength [0.24 .. 1.0]. */
  wind: number;
}

/** Deterministic PRNG (Mulberry32) so server, client, and tests share identical petal choreography. */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
export const smoothstep = (e0: number, e1: number, x: number) => {
  const t = clamp01((x - e0) / (e1 - e0));
  return t * t * (3 - 2 * t);
};
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/** World-space anchor of the floating CodeCitadel voxel castle on the right half of the 16:9 viewport. */
export const CITADEL_CENTER = { x: 2.95, y: -0.35, z: -0.55 } as const;

/**
 * Generates the curated petal population matching the serene opening composition & scroll journey:
 * - 52 opening petals already gracefully in flight at scroll = 0:
 *     - upper-center diagonal stream from the canopy
 *     - soft petals floating around the right-side CodeCitadel
 *     - larger creamy foreground bokeh petals at bottom-left, bottom-center & right edge
 * - 108 scroll-detaching waves lifting off the branches as scroll progresses 0 -> 1
 */
export function createPetalSeeds(count = 160): PetalSeed[] {
  const rand = mulberry32(20260429);
  const seeds: PetalSeed[] = [];
  const OPENING = 52;

  for (let i = 0; i < count; i++) {
    const isOpening = i < OPENING;
    // Among opening petals: 0..21 mid/stream, 22..37 around-castle, 38..51 foreground lens bokeh
    const isOpeningCastle = isOpening && i >= 22 && i < 38;
    const isOpeningBokeh = isOpening && i >= 38;
    const isScrollFg = !isOpening && i >= count - 30;
    const layer: PetalLayer = isOpeningBokeh || isScrollFg || (isOpeningCastle && i % 3 === 0) ? "front" : "back";

    // Sample petal origin along the arching upper-left Sakura canopy silhouette
    // (sweeping from top-left (-6.5, 3.6) across top-center (-0.2, 2.5)).
    const along = Math.pow(rand(), 0.85);
    const branchArcY = 3.55 - along * 1.15 + Math.sin(along * Math.PI) * 0.35;
    const originX = lerp(-6.6, -0.15, along) + (rand() - 0.5) * 0.85;
    const originY = branchArcY + (rand() - 0.5) * 0.65;
    const originZ = lerp(-0.7, -2.0, rand());

    // Distribute opening petals cleanly across the whole 16:9 canvas at scroll = 0:
    // - Stream petals sit at u = 0.08..0.68
    // - Castle petals sit at u = 0.65..1.18 (already gracefully surrounding the floating Citadel!)
    // - Foreground bokeh petals sweep across lower-left, lower-center, and right lens edges
    let detachAt: number;
    if (isOpeningCastle) {
      detachAt = -0.68 - rand() * 0.55;
    } else if (isOpeningBokeh) {
      detachAt = -0.18 - rand() * 0.88;
    } else if (isOpening) {
      detachAt = -0.08 - rand() * 0.62;
    } else {
      detachAt = 0.015 + Math.pow((i - OPENING) / Math.max(1, count - OPENING - 1), 0.9) * 0.74 + (rand() - 0.5) * 0.035;
    }

    const bokehLane: 0 | 1 | 2 | 3 = isOpeningBokeh
      ? ((i % 3) + 1) as 1 | 2 | 3 // 1=lower-left, 2=lower-center, 3=far-right
      : isScrollFg && i % 2 === 0
        ? ((i % 3) + 1) as 1 | 2 | 3
        : 0;

    // Depth lane: foreground bokeh petals glide very close to camera (z = 3.0..4.8) for lush blur;
    // mid/far petals drift crisply across z = -2.4..+0.6.
    const targetZ = bokehLane > 0
      ? lerp(3.0, 4.7, rand())
      : layer === "front"
        ? lerp(0.85, 2.4, rand())
        : lerp(-2.5, 0.45, rand());

    // Orbit around the right-side CodeCitadel voxel castle.
    const orbitRadius = layer === "front" ? lerp(2.0, 3.65, rand()) : lerp(2.2, 4.35, rand());
    const orbitAngle = layer === "front"
      ? lerp(0.12, Math.PI - 0.12, rand())
      : lerp(Math.PI + 0.1, Math.PI * 2 - 0.1, rand());

    const size = bokehLane > 0
      ? lerp(0.32, 0.54, rand())
      : layer === "front"
        ? lerp(0.20, 0.34, rand())
        : lerp(0.15, 0.27, rand());

    seeds.push({
      id: i,
      layer,
      variant: i % 8,
      originX,
      originY,
      originZ,
      detachAt,
      travelSpeed: isOpening ? lerp(0.75, 1.08, rand()) : lerp(1.05, 1.62, rand()),
      ambientRate: isOpening ? lerp(0.018, 0.032, rand()) : lerp(0.008, 0.016, rand()),
      ambientLoop: isOpening,
      archY: lerp(-0.35, 0.95, rand()),
      swirlAmp: lerp(0.22, 0.68, rand()),
      swirlFreq: lerp(2.4, 5.0, rand()),
      swirlPhase: rand() * Math.PI * 2,
      targetZ,
      orbitRadius,
      orbitAngle,
      orbitY: CITADEL_CENTER.y + lerp(-2.35, 2.55, rand()),
      orbitSpeed: (rand() > 0.25 ? 1 : -0.65) * lerp(0.55, 1.2, rand()),
      size,
      rotX: lerp(2.0, 5.2, rand()) * (rand() > 0.5 ? 1 : -1),
      rotY: lerp(2.4, 5.8, rand()) * (rand() > 0.5 ? 1 : -1),
      rotZ: lerp(1.6, 4.4, rand()) * (rand() > 0.5 ? 1 : -1),
      rotPhase: rand() * Math.PI * 2,
      tintMix: rand(),
      bokehLane,
    });
  }

  return seeds;
}

/**
 * Evaluates the camera & canopy rig at scroll progress `p` (0..1) and ambient clock `time`.
 * Forward dolly pushes gently through the drifting petals toward the right-side CodeCitadel.
 */
export function evaluateCamera(pRaw: number, time: number, pointerX = 0, pointerY = 0): CameraPose {
  const p = clamp01(pRaw);
  const dolly = smoothstep(0.0, 0.95, p);
  const reveal = smoothstep(0.0, 0.22, p);
  const destination = smoothstep(0.55, 1.0, p);

  const breatheX = Math.sin(time * 0.27) * 0.05;
  const breatheY = Math.cos(time * 0.21) * 0.035;

  const x = lerp(-0.22, 0.56, dolly) + pointerX * 0.2 + breatheX;
  const y = lerp(0.14, -0.1, dolly) + pointerY * 0.13 + breatheY;
  const z = lerp(9.4, 7.1, dolly);

  const lookX = lerp(0.0, 0.88, destination) + pointerX * 0.07;
  const lookY = lerp(0.0, -0.14, destination) + pointerY * 0.04;
  const lookZ = lerp(0.0, -0.45, dolly);

  const canopyShiftX = 0;
  const canopyShiftY = 0;
  const canopyShiftZ = 0;
  const canopyAlpha = 1;

  const fgBokehX = 0;
  const fgBokehY = 0;
  const fgBokehAlpha = 1;

  const wind = 0.26 + 0.56 * Math.sin(clamp01(reveal * 0.35 + p * 0.85) * Math.PI * 0.82) + 0.16 * destination;

  return {
    x,
    y,
    z,
    lookX,
    lookY,
    lookZ,
    canopyShiftX,
    canopyShiftY,
    canopyShiftZ,
    canopyAlpha,
    fgBokehX,
    fgBokehY,
    fgBokehAlpha,
    wind,
  };
}

/**
 * Computes a single petal's exact 3D pose at `(scrollProgress, ambientTime)`.
 * Fully continuous & reversible for smooth forward/backward scroll scrubbing.
 */
export function evaluatePetal(seed: PetalSeed, pRaw: number, time: number, camZ = 8.5): PetalPose {
  const p = clamp01(pRaw);

  let u: number;
  if (seed.ambientLoop) {
    const raw = (p - seed.detachAt) * seed.travelSpeed + time * seed.ambientRate;
    const loopBlend = 1 - smoothstep(0.22, 0.5, p);
    const wrapped = ((raw % 1.32) + 1.32) % 1.32;
    u = lerp(Math.max(0, raw), wrapped, loopBlend);
  } else {
    const scrollPhase = p - seed.detachAt;
    if (scrollPhase <= 0) {
      return { x: seed.originX, y: seed.originY, z: seed.originZ, rx: 0, ry: 0, rz: 0, scale: 0, alpha: 0, blur: 0, streak: 0 };
    }
    const released = smoothstep(0.0, 0.07, scrollPhase);
    u = scrollPhase * seed.travelSpeed + time * seed.ambientRate * released;
  }

  const s = clamp01(u);
  const easeOut = 1 - Math.pow(1 - s, 2.0);

  // Diagonal Bezier stream from upper-left canopy across upper-center toward the right-side CodeCitadel.
  const ctrlX = lerp(seed.originX + 2.7, CITADEL_CENTER.x - 1.0, 0.55) + seed.archY * 0.65;
  const ctrlY = lerp(seed.originY - 0.1, CITADEL_CENTER.y + 2.4, 0.52) + seed.archY * 0.85;
  const ctrlZ = lerp(seed.originZ, seed.targetZ, 0.55);

  const endX = CITADEL_CENTER.x + Math.cos(seed.orbitAngle) * seed.orbitRadius;
  const endY = seed.orbitY;
  const endZ = CITADEL_CENTER.z + Math.sin(seed.orbitAngle) * (seed.orbitRadius * 0.62);

  const inv = 1 - easeOut;
  let x = inv * inv * seed.originX + 2 * inv * easeOut * ctrlX + easeOut * easeOut * endX;
  let y = inv * inv * seed.originY + 2 * inv * easeOut * ctrlY + easeOut * easeOut * endY;
  let z = inv * inv * seed.originZ + 2 * inv * easeOut * ctrlZ + easeOut * easeOut * endZ;

  // Dedicated foreground cinema bokeh lanes matching the reference image (lower-left, lower-center, far-right edge!)
  if (seed.bokehLane > 0) {
    const laneBlend = 1 - smoothstep(0.62, 0.98, p);
    let bx = x, by = y;
    const bz = seed.targetZ;
    if (seed.bokehLane === 1) {
      // Lower-left drifting diagonally down-right below the CTA buttons
      bx = lerp(-5.9, -1.2, s);
      by = lerp(-0.6, -3.1, s) + Math.sin(s * Math.PI + seed.swirlPhase) * 0.45;
    } else if (seed.bokehLane === 2) {
      // Lower-center sweeping cleanly under the headline toward the Citadel base
      bx = lerp(-2.4, 2.2, s);
      by = lerp(-1.55, -2.95, s) + Math.cos(s * Math.PI * 1.4 + seed.swirlPhase) * 0.35;
    } else {
      // Far-right edge creamy foreground lens petals framing the right side of the Citadel
      bx = lerp(4.2, 6.15, s) + Math.sin(s * Math.PI + seed.swirlPhase) * 0.35;
      by = lerp(2.6, -2.5, s);
    }
    x = lerp(x, bx, laneBlend);
    y = lerp(y, by, laneBlend);
    z = lerp(z, bz, laneBlend * 0.9);
  }

  // Natural swirling wind eddies & subtle direction turns.
  const eddyTime = u * seed.swirlFreq + time * 0.68 + seed.swirlPhase;
  const flutterMask = Math.sin(s * Math.PI);
  x += Math.cos(eddyTime * 0.72) * seed.swirlAmp * 0.52 * flutterMask;
  y += (Math.sin(eddyTime) * 0.62 + Math.cos(eddyTime * 1.7 + seed.id) * 0.22) * seed.swirlAmp * flutterMask;
  z += Math.sin(eddyTime * 0.58 + 1.2) * seed.swirlAmp * 0.42 * flutterMask;

  // Smooth orbital convergence around the CodeCitadel as petals reach its airspace.
  const orbitWeight = smoothstep(0.56, 1.02, u);
  if (orbitWeight > 0) {
    const theta = seed.orbitAngle + (u - 0.56) * seed.orbitSpeed * 2.0 + time * 0.18 * seed.orbitSpeed;
    const ox = CITADEL_CENTER.x + Math.cos(theta) * seed.orbitRadius;
    const oy = seed.orbitY + Math.sin(theta * 1.4 + seed.swirlPhase) * 0.48;
    const oz = CITADEL_CENTER.z + Math.sin(theta) * (seed.orbitRadius * 0.68);
    x = lerp(x, ox, orbitWeight);
    y = lerp(y, oy, orbitWeight);
    z = lerp(z, oz, orbitWeight);
  }

  // Keep left-middle typography zone (`Learn to code at The Prime Step` + paragraph + CTA buttons) spotless!
  const inTextZoneX = smoothstep(-5.8, -4.4, x) * (1 - smoothstep(-0.75, 0.35, x));
  const inTextZoneY = smoothstep(-1.7, -0.95, y) * (1 - smoothstep(0.85, 1.65, y));
  const textZone = inTextZoneX * inTextZoneY;
  if (textZone > 0.001) {
    y += textZone * (0.25 + Math.tanh((y + 0.15) * 1.6) * 0.9);
  }

  const fadeIn = smoothstep(0.0, 0.08, u);
  const loopFadeOut = seed.ambientLoop && p < 0.35 ? 1 - smoothstep(1.14, 1.31, u) : 1;
  const alpha = fadeIn * loopFadeOut * (1 - textZone * 0.65);

  const tumble = u * 1.35 + time * 0.22;
  const rx = seed.rotPhase + tumble * seed.rotX + Math.sin(eddyTime) * 0.45;
  const ry = seed.rotPhase * 1.3 + tumble * seed.rotY + Math.cos(eddyTime * 0.85) * 0.55;
  const rz = seed.rotPhase * 0.7 + tumble * seed.rotZ;

  // Optical Depth-of-Field (Circle of Confusion):
  const distFromCamera = Math.max(0.8, camZ - z);
  const focalDist = camZ - (-0.3);
  const cocRaw = Math.abs(distFromCamera - focalDist) / focalDist;
  const isNearCamera = z > 1.45;
  const blur = clamp01(isNearCamera ? smoothstep(1.2, 4.3, z) * 0.98 : cocRaw * 0.48);
  const streak = isNearCamera ? smoothstep(1.9, 4.4, z) * 0.72 : 0;

  const scale = seed.size * lerp(0.58, 1.0, smoothstep(0.0, 0.14, u));

  return { x, y, z, rx, ry, rz, scale, alpha, blur, streak };
}

/** A decaying fluid-wind impulse node deposited along the pointer's path in world space. */
export interface WindNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  strength: number;
}

/** Per-petal spring-damped fluid wake offset layered additively on top of scroll choreography. */
export interface PetalWake {
  ox: number;
  oy: number;
  oz: number;
  vx: number;
  vy: number;
  vz: number;
  spin: number;
}

export const createPetalWake = (): PetalWake => ({ ox: 0, oy: 0, oz: 0, vx: 0, vy: 0, vz: 0, spin: 0 });

/**
 * Steps one petal's fluid-wind wake state given the active cursor wake nodes.
 * Combines directional air push + soft perpendicular aerodynamic vortex curl + velvety spring return.
 */
export function stepPetalWake(
  wake: PetalWake,
  baseX: number,
  baseY: number,
  baseZ: number,
  nodes: readonly WindNode[],
  dt: number,
): void {
  const px = baseX + wake.ox;
  const py = baseY + wake.oy;

  let fx = 0, fy = 0, fz = 0, spinPush = 0;

  // Depth coupling: petals closer to the main plane & foreground feel the cursor breeze strongest.
  const depthFactor = 0.55 + 0.55 * smoothstep(-3.2, 2.5, baseZ);

  for (let i = 0; i < nodes.length; i++) {
    const n = nodes[i]!;
    if (n.strength <= 0.004) continue;
    const dx = px - n.x;
    const dy = py - n.y;
    const d2 = dx * dx + dy * dy;
    const radius = 2.45;
    if (d2 >= radius * radius) continue;

    const d = Math.sqrt(d2);
    const falloff = Math.pow(1 - d / radius, 2.0) * n.strength * depthFactor;
    const speed = Math.hypot(n.vx, n.vy);

    // 1. Directional laminar drag along cursor velocity
    fx += n.vx * falloff * 1.45;
    fy += n.vy * falloff * 1.45;

    // 2. Soft fluid vortex swirl (cross product creates realistic swirling eddies around the wake!)
    const invD = 1 / (d + 0.35);
    const cross = (dx * n.vy - dy * n.vx) * invD;
    const swirlSign = cross >= 0 ? 1 : -1;
    const curlMag = Math.min(speed, 14) * falloff * 0.52;
    fx += (-dy * invD) * swirlSign * curlMag + (dx * invD) * falloff * 0.65;
    fy += (dx * invD) * swirlSign * curlMag + (dy * invD) * falloff * 0.65;

    // 3. Subtle 3D Z-billow so petals lift slightly toward/away from camera as wind sweeps through
    fz += swirlSign * falloff * Math.min(speed, 10) * 0.24;
    spinPush += falloff * Math.min(speed, 12) * 0.65;
  }

  // Integrate velocity with silky aerodynamic damping + soft restoring spring to scroll trajectory
  const springK = 3.2;
  const drag = Math.exp(-3.4 * dt);

  wake.vx = (wake.vx + (fx - wake.ox * springK) * dt) * drag;
  wake.vy = (wake.vy + (fy - wake.oy * springK) * dt) * drag;
  wake.vz = (wake.vz + (fz - wake.oz * springK * 1.2) * dt) * drag;

  wake.ox += wake.vx * dt;
  wake.oy += wake.vy * dt;
  wake.oz += wake.vz * dt;

  // Soft clamp so even frantic cursor shakes keep petals gracefully framed
  const maxDisp = 2.8;
  const disp = Math.hypot(wake.ox, wake.oy);
  if (disp > maxDisp) {
    const s = maxDisp / disp;
    wake.ox *= s;
    wake.oy *= s;
  }
  wake.oz = Math.max(-1.6, Math.min(1.6, wake.oz));

  // Extra aerodynamic tumble spin decays smoothly back to 0
  wake.spin = (wake.spin + spinPush * dt) * Math.exp(-2.6 * dt);
}

