import {
  AdditiveBlending, BufferGeometry, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, NormalBlending, Object3D,
  PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Vector2, Vector3,
  WebGLRenderer,
} from "three";
import {
  createPetalWake, evaluateCamera, stepPetalWake,
  type PetalWake, type SakuraView, type WindNode,
} from "@/lib/sakura-physics";

interface FlakeSeed {
  x0: number;
  y0: number;
  z: number;
  fallSpeed: number;
  driftX: number;
  size: number;
  kind: number; // 0 = 6-fold dendritic crystal, 1 = star plate, 2 = soft bokeh powder
  phase: number;
  swayAmp: number;
  swayFreq: number;
  spinSpeed: number;
  tint: number;
  alpha: number;
  layer: "far" | "mid" | "fore";
}

function hash(i: number, salt: number): number {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

function createFlakeSeeds(count: number): FlakeSeed[] {
  const out: FlakeSeed[] = [];
  const farEnd = Math.floor(count * 0.28);
  const midEnd = Math.floor(count * 0.84);

  for (let i = 0; i < count; i++) {
    const layer: FlakeSeed["layer"] = i < farEnd ? "far" : i < midEnd ? "mid" : "fore";
    const r = (s: number) => hash(i + 1, s);
    const kind = layer === "fore" ? (r(1) < 0.65 ? 2 : 0) : r(1) < 0.45 ? 0 : r(1) < 0.78 ? 1 : 2;
    const z =
      layer === "far"
        ? -2.8 - r(2) * 1.8
        : layer === "mid"
          ? -1.6 + r(2) * 3.0
          : 2.3 + r(2) * 1.9;
    const size =
      layer === "far"
        ? 0.14 + r(3) * 0.12
        : layer === "mid"
          ? 0.20 + r(3) * 0.19
          : 0.44 + r(3) * 0.42;

    out.push({
      x0: (r(4) - 0.48) * 17.5,
      y0: (r(5) - 0.45) * 11.5,
      z,
      fallSpeed: layer === "far" ? 0.32 + r(6) * 0.22 : layer === "mid" ? 0.48 + r(6) * 0.32 : 0.62 + r(6) * 0.34,
      driftX: (layer === "far" ? 0.28 : layer === "mid" ? 0.46 : 0.68) * (0.65 + r(7) * 0.7),
      size,
      kind,
      phase: r(8) * Math.PI * 2,
      swayAmp: 0.24 + r(9) * 0.42,
      swayFreq: 0.55 + r(10) * 0.75,
      spinSpeed: (r(11) - 0.5) * 1.35,
      tint: r(12),
      alpha: layer === "far" ? 0.42 + r(13) * 0.22 : layer === "mid" ? 0.68 + r(13) * 0.24 : 0.46 + r(13) * 0.26,
      layer,
    });
  }
  return out;
}

/**
 * Procedural GLSL instanced 3D Snowflake shader:
 * - Kind 0: 6-fold dendritic ice crystal with crisp side branches & specular ice core
 * - Kind 1: Faceted hexagonal star plate catching winter morning sunlight
 * - Kind 2: Creamy soft-focus foreground winter bokeh snowflake
 * Colored in crisp glacial sky-periwinkle & silver-ice on light white backgrounds so every crystal
 * reads cleanly against pure white, and luminous frosty crystal-white in dark mode.
 */
function createSnowflakeMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    uniforms: {
      uTime: { value: 0 },
      uDark: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute vec4 aMeta; // x=alpha, y=blur, z=kind, w=tint
      varying vec2 vUv;
      varying vec4 vMeta;

      void main() {
        vUv = uv;
        vMeta = aMeta;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDark;

      varying vec2 vUv;
      varying vec4 vMeta;

      float sdSeg(vec2 p, vec2 a, vec2 b) {
        vec2 pa = p - a, ba = b - a;
        float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
        return length(pa - ba * h);
      }

      void main() {
        float alphaIn = vMeta.x;
        if (alphaIn < 0.01) discard;

        float blur = vMeta.y;
        float kind = vMeta.z;
        float tint = vMeta.w;

        vec2 p = (vUv - 0.5) * 2.0;
        float r = length(p);
        if (r > 1.0) discard;

        float mask = 0.0;
        float sparkle = 0.0;

        if (kind > 1.5 || blur > 0.55) {
          // Soft optical foreground bokeh snow disc with gentle frost rim
          float core = smoothstep(1.0, 0.12, r);
          float rim = smoothstep(0.95, 0.58, r) * smoothstep(0.28, 0.65, r) * 0.25;
          mask = pow(core, 1.65) + rim;
          sparkle = smoothstep(0.45, 0.0, r) * 0.35;
        } else {
          // Fold into 6-way hexagonal crystal symmetry
          float a = atan(p.y, p.x);
          float sector = 3.14159265 / 3.0;
          a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
          vec2 q = vec2(cos(a), sin(a)) * r;

          float edge = mix(0.038, 0.14, blur);

          if (kind < 0.5) {
            // Dendritic crystal: central spoke + two angled ice barbs + tiny hexagonal core
            float mainArm = sdSeg(q, vec2(0.0), vec2(0.84, 0.0));
            float barb1 = sdSeg(q, vec2(0.36, 0.0), vec2(0.56, 0.22));
            float barb2 = sdSeg(q, vec2(0.60, 0.0), vec2(0.75, 0.16));
            float d = min(mainArm, min(barb1, barb2));
            float hexCore = smoothstep(0.20 + edge, 0.06, r) * 0.7;
            mask = max(smoothstep(0.042 + edge, 0.012, d), hexCore);
            mask *= smoothstep(0.98, 0.78, r);
          } else {
            // Hexagonal star-plate crystal with delicate inner facets
            float spoke = sdSeg(q, vec2(0.0), vec2(0.76, 0.0));
            float facet = sdSeg(q, vec2(0.28, 0.0), vec2(0.28, 0.16));
            float d = min(spoke, facet);
            float plate = smoothstep(0.44 + edge, 0.16, q.x + q.y * 0.58);
            mask = max(smoothstep(0.05 + edge, 0.014, d), plate * 0.55);
            mask *= smoothstep(0.95, 0.72, r);
          }
          sparkle = (0.55 + 0.45 * sin(uTime * 3.1 + tint * 28.0)) * smoothstep(0.55, 0.0, r);
        }

        if (mask < 0.015) discard;

        // Crisp glacial palette harmonizing with CodeCitadel's periwinkle-indigo architecture
        vec3 colLight = mix(vec3(0.49, 0.68, 0.98), vec3(0.63, 0.73, 0.99), tint);
        colLight = mix(colLight, vec3(0.90, 0.95, 1.0), sparkle * 0.55);

        vec3 colDark = mix(vec3(0.84, 0.92, 1.0), vec3(0.96, 0.98, 1.0), tint * 0.6 + sparkle * 0.4);
        vec3 col = mix(colLight, colDark, uDark);

        float outAlpha = mask * alphaIn * mix(0.88, 0.66, blur * 0.7);
        gl_FragColor = vec4(col, outAlpha);
      }
    `,
  });
}

/** Cool winter morning sunlight shafts & soft frosty glow under the floating CodeCitadel. */
function createWinterSkyMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uDark: { value: 0 },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy * 2.0, 0.999, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uProgress;
      uniform float uDark;
      varying vec2 vUv;

      void main() {
        vec2 origin = vec2(-0.06 + uProgress * 0.08, 1.08);
        vec2 d = vUv - origin;
        float dist = length(d);
        float angle = atan(d.y, d.x);

        float ray1 = 0.5 + 0.5 * sin(angle * 8.0 + uTime * 0.18 + uProgress * 1.2);
        float ray2 = 0.5 + 0.5 * sin(angle * 14.0 - uTime * 0.14 + 2.1);
        float shafts = pow(ray1 * 0.6 + ray2 * 0.4, 2.5);

        float cone = smoothstep(1.38, 0.05, dist) * smoothstep(-1.48, -0.52, angle) * smoothstep(0.18, -0.35, angle);
        float frostMist = smoothstep(1.18, 0.0, length((vUv - vec2(0.08, 0.94)) * vec2(0.95, 1.35)));
        float citadelAura = smoothstep(0.48, 0.0, length((vUv - vec2(0.71, 0.34)) * vec2(1.05, 1.5))) * (0.45 + 0.35 * uProgress);
        float floorFog = smoothstep(0.42, 0.0, vUv.y) * 0.55;

        if (uDark < 0.5) {
          vec3 tint = mix(vec3(0.75, 0.87, 1.0), vec3(0.84, 0.91, 1.0), shafts);
          float alpha = shafts * cone * 0.09 + frostMist * 0.12 + citadelAura * 0.13 + floorFog * 0.07;
          gl_FragColor = vec4(tint, alpha);
        } else {
          vec3 tint = mix(vec3(0.24, 0.46, 0.85), vec3(0.55, 0.78, 1.0), shafts);
          float alpha = shafts * cone * 0.11 + frostMist * 0.10 + citadelAura * 0.15 + floorFog * 0.08;
          gl_FragColor = vec4(tint, alpha);
        }
      }
    `,
  });
}

/** Microscopic glittering winter diamond-dust motes catching morning rays. */
function createFrostMotes(count: number) {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r1 = hash(i + 10, 1);
    const r2 = hash(i + 10, 2);
    const r3 = hash(i + 10, 3);
    pos[i * 3] = (r1 - 0.48) * 14.5;
    pos[i * 3 + 1] = (r2 - 0.44) * 8.5;
    pos[i * 3 + 2] = (r3 - 0.5) * 5.0;
    meta[i * 3] = r1 * Math.PI * 2;
    meta[i * 3 + 1] = 0.55 + r2 * 1.15;
    meta[i * 3 + 2] = 0.35 + r3 * 0.75;
  }
  geo.setAttribute("position", new Float32BufferAttribute(pos, 3));
  geo.setAttribute("aMeta", new Float32BufferAttribute(meta, 3));

  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uProgress: { value: 0 },
      uDark: { value: 0 },
      uPixelRatio: { value: 1 },
    },
    vertexShader: /* glsl */ `
      attribute vec3 aMeta;
      uniform float uTime;
      uniform float uProgress;
      uniform float uPixelRatio;
      varying float vTwinkle;

      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.24 * aMeta.z + aMeta.x) * 0.42 + uProgress * 0.9 * aMeta.z;
        p.y = mod(p.y - uTime * 0.14 * aMeta.z + 4.5, 9.0) - 4.5;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((15.0 * aMeta.y * uPixelRatio) / max(-mv.z, 1.5), 1.5, 8.5);
        vTwinkle = pow(0.5 + 0.5 * sin(uTime * 2.2 * aMeta.z + aMeta.x * 4.0), 2.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDark;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.5);
        vec3 col = mix(vec3(0.56, 0.76, 1.0), vec3(0.86, 0.95, 1.0), uDark);
        gl_FragColor = vec4(col, glow * vTwinkle * mix(0.28, 0.44, uDark));
      }
    `,
  });

  return { geo, mat };
}

/** Crisp translucent frost-air ribbon following the moving cursor. */
function createFrostWindRibbon(segments = 24) {
  const verts = (segments + 1) * 2;
  const positions = new Float32Array(verts * 3);
  const uvs = new Float32Array(verts * 2);
  const energies = new Float32Array(verts);
  const indices: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const u = i / segments;
    uvs[i * 4] = u;
    uvs[i * 4 + 1] = 0;
    uvs[i * 4 + 2] = u;
    uvs[i * 4 + 3] = 1;
    if (i < segments) {
      const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const geo = new BufferGeometry();
  const posAttr = new Float32BufferAttribute(positions, 3);
  posAttr.setUsage(DynamicDrawUsage);
  const energyAttr = new Float32BufferAttribute(energies, 1);
  energyAttr.setUsage(DynamicDrawUsage);

  geo.setAttribute("position", posAttr);
  geo.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geo.setAttribute("aEnergy", energyAttr);
  geo.setIndex(indices);

  const mat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    blending: NormalBlending,
    uniforms: {
      uTime: { value: 0 },
      uDark: { value: 0 },
    },
    vertexShader: /* glsl */ `
      attribute float aEnergy;
      varying vec2 vUv;
      varying float vEnergy;
      void main() {
        vUv = uv;
        vEnergy = aEnergy;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uDark;
      varying vec2 vUv;
      varying float vEnergy;

      void main() {
        if (vEnergy < 0.005) discard;
        float along = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.08, vUv.x);
        float across = sin(vUv.y * 3.14159265);
        float shimmer = 0.65 + 0.35 * sin(vUv.x * 16.0 - uTime * 4.5);
        vec3 col = mix(vec3(0.55, 0.78, 0.99), vec3(0.82, 0.93, 1.0), uDark);
        gl_FragColor = vec4(col, along * across * shimmer * vEnergy * mix(0.22, 0.3, uDark));
      }
    `,
  });

  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  return { mesh, geo, mat, posAttr, energyAttr, segments };
}

interface FlakeLayerRig {
  seeds: FlakeSeed[];
  wakes: PetalWake[];
  mesh: InstancedMesh;
  metaAttr: InstancedBufferAttribute;
  mat: ShaderMaterial;
}

function buildFlakeLayer(seeds: FlakeSeed[], geo: BufferGeometry): FlakeLayerRig {
  const mat = createSnowflakeMaterial();
  const mesh = new InstancedMesh(geo, mat, seeds.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);

  const meta = new Float32Array(seeds.length * 4);
  for (let i = 0; i < seeds.length; i++) {
    meta[i * 4 + 2] = seeds[i]!.kind;
    meta[i * 4 + 3] = seeds[i]!.tint;
  }
  const metaAttr = new InstancedBufferAttribute(meta, 4);
  metaAttr.setUsage(DynamicDrawUsage);
  geo.setAttribute("aMeta", metaAttr);

  return { seeds, wakes: seeds.map(() => createPetalWake()), mesh, metaAttr, mat };
}

/**
 * Starts the two-plane 3D WebGL Winter Snowfall experience for the CodeCitadel landing page:
 * - Back plane: cool winter sunlight shafts, frost halo, diamond-dust motes, far & mid dendritic snowflakes
 * - Front plane: soft bokeh foreground snow crystals + fluid icy cursor wind ribbon
 * Automatically pauses offscreen and on hidden tabs, and cleans up WebGL contexts on unmount.
 */
export async function startWinter(
  backCanvas: HTMLCanvasElement,
  frontCanvas: HTMLCanvasElement,
  stage: HTMLElement,
  view: SakuraView,
  onReady: () => void,
  onLost: () => void,
): Promise<() => void> {
  const isSmall = window.innerWidth < 768;
  const maxDpr = isSmall ? 1.5 : 2;
  const totalFlakes = isSmall ? 72 : 128;

  const backRenderer = new WebGLRenderer({ canvas: backCanvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  const frontRenderer = new WebGLRenderer({ canvas: frontCanvas, alpha: true, antialias: true, powerPreference: "high-performance" });
  backRenderer.setClearColor(0x000000, 0);
  frontRenderer.setClearColor(0x000000, 0);

  const backScene = new Scene();
  const frontScene = new Scene();
  const camera = new PerspectiveCamera(38, 16 / 9, 0.1, 40);

  // Atmospheric winter sky & frost motes
  const skyGeo = new PlaneGeometry(1, 1);
  const skyMat = createWinterSkyMaterial();
  const skyMesh = new Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;
  backScene.add(skyMesh);

  const motes = createFrostMotes(isSmall ? 34 : 64);
  const motesPoints = new Points(motes.geo, motes.mat);
  motesPoints.frustumCulled = false;
  backScene.add(motesPoints);

  // Split flakes across back (far + mid) and front (fore bokeh) planes
  const allSeeds = createFlakeSeeds(totalFlakes);
  const backSeeds = allSeeds.filter((s) => s.layer !== "fore");
  const frontSeeds = allSeeds.filter((s) => s.layer === "fore");

  const backGeo = new PlaneGeometry(1, 1);
  const frontGeo = new PlaneGeometry(1, 1);
  const backRig = buildFlakeLayer(backSeeds, backGeo);
  const frontRig = buildFlakeLayer(frontSeeds, frontGeo);
  backScene.add(backRig.mesh);
  frontScene.add(frontRig.mesh);

  const ribbon = createFrostWindRibbon(24);
  frontScene.add(ribbon.mesh);

  const resize = () => {
    const w = Math.max(1, stage.clientWidth);
    const h = Math.max(1, stage.clientHeight);
    const dpr = Math.min(maxDpr, window.devicePixelRatio || 1);
    backRenderer.setPixelRatio(dpr);
    frontRenderer.setPixelRatio(dpr);
    backRenderer.setSize(w, h, false);
    frontRenderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    motes.mat.uniforms.uPixelRatio!.value = dpr;
  };
  resize();

  const ro = new ResizeObserver(resize);
  ro.observe(stage);

  // Fluid cursor wind nodes
  const windTrail: WindNode[] = [];
  const trailPts: { x: number; y: number; energy: number }[] = [];
  let prevPtr: { x: number; y: number; t: number } | null = null;
  const ndc = new Vector2();
  const rayDir = new Vector3();

  const pointerToWorld = (clientX: number, clientY: number, targetZ = 1.6) => {
    const rect = stage.getBoundingClientRect();
    if (!rect.width || !rect.height) return null;
    ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1);
    rayDir.set(ndc.x, ndc.y, 0.5).unproject(camera).sub(camera.position).normalize();
    const tDist = (targetZ - camera.position.z) / (rayDir.z || -0.001);
    return { x: camera.position.x + rayDir.x * tDist, y: camera.position.y + rayDir.y * tDist };
  };

  const onPointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const pt = pointerToWorld(e.clientX, e.clientY, 1.5);
    if (!pt) return;
    const now = performance.now() * 0.001;
    if (prevPtr) {
      const dt = Math.max(0.008, now - prevPtr.t);
      const vx = MathUtils.clamp((pt.x - prevPtr.x) / dt, -22, 22);
      const vy = MathUtils.clamp((pt.y - prevPtr.y) / dt, -22, 22);
      const speed = Math.hypot(vx, vy);
      if (speed > 0.35) {
        windTrail.push({ x: pt.x, y: pt.y, vx, vy, strength: Math.min(1.6, speed / 9), age: 0 });
        if (windTrail.length > 26) windTrail.shift();
        trailPts.unshift({ x: pt.x, y: pt.y, energy: Math.min(1, speed / 10) });
        if (trailPts.length > ribbon.segments + 1) trailPts.pop();
      }
    }
    prevPtr = { x: pt.x, y: pt.y, t: now };
  };
  window.addEventListener("pointermove", onPointerMove, { passive: true });

  const onLostEvent = (e: Event) => {
    e.preventDefault();
    onLost();
  };
  backCanvas.addEventListener("webglcontextlost", onLostEvent);
  frontCanvas.addEventListener("webglcontextlost", onLostEvent);

  let dark = document.documentElement.classList.contains("dark") ? 1 : 0;
  const themeObs = new MutationObserver(() => {
    dark = document.documentElement.classList.contains("dark") ? 1 : 0;
  });
  themeObs.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });

  const dummy = new Object3D();
  const invMat = new Matrix4();
  let disposed = false;
  let visible = true;
  let raf = 0;
  let lastT = 0;
  let elapsed = 0;
  let smoothProgress = view.progress;
  let smoothBreeze = view.breeze;
  let signaledReady = false;

  const updateLayer = (rig: FlakeLayerRig, dt: number, t: number, p: number, breeze: number) => {
    const arr = rig.metaAttr.array as Float32Array;
    const isFore = rig === frontRig;

    for (let i = 0; i < rig.seeds.length; i++) {
      const s = rig.seeds[i]!;
      const wake = rig.wakes[i]!;

      const gust = 1 + breeze * 1.15 + p * 0.45;
      // Seamless vertical + gentle diagonal snowfall wrap
      const rawY = s.y0 - t * s.fallSpeed * (1 + p * 0.35) - p * 2.2;
      const y = ((((rawY + 6.0) % 12.0) + 12.0) % 12.0) - 6.0;
      const rawX = s.x0 + t * s.driftX * gust + Math.sin(t * s.swayFreq + s.phase) * s.swayAmp + p * 2.4;
      const x = ((((rawX + 9.2) % 18.4) + 18.4) % 18.4) - 9.2;

      stepPetalWake(wake, x, y, s.z, windTrail, dt);

      const fx = x + wake.ox;
      const fy = y + wake.oy;
      const fz = s.z + wake.oz;

      dummy.position.set(fx, fy, fz);
      // Keep snowflakes gracefully facing the camera while spinning lazily
      dummy.rotation.set(
        Math.sin(t * 0.6 + s.phase) * 0.35 + wake.spin * 0.35,
        Math.cos(t * 0.5 + s.phase) * 0.35 + wake.spin * 0.25,
        t * s.spinSpeed + s.phase + wake.spin,
      );
      dummy.scale.setScalar(s.size);
      dummy.updateMatrix();
      rig.mesh.setMatrixAt(i, dummy.matrix);

      // Soft focus blur for very near or very far crystals
      const blur = isFore ? MathUtils.clamp((fz - 2.0) / 2.2, 0.25, 0.92) : s.layer === "far" ? 0.22 : 0.04;
      // Subtle fade near top/bottom wrap seams
      const edgeFade = MathUtils.smoothstep(Math.abs(fy), 6.0, 4.7);
      arr[i * 4] = s.alpha * edgeFade;
      arr[i * 4 + 1] = blur;
    }

    rig.mesh.instanceMatrix.needsUpdate = true;
    rig.metaAttr.needsUpdate = true;
    rig.mat.uniforms.uTime!.value = t;
    rig.mat.uniforms.uDark!.value = dark;
  };

  const updateRibbon = (dt: number, t: number) => {
    for (let i = trailPts.length - 1; i >= 0; i--) {
      trailPts[i]!.energy = Math.max(0, trailPts[i]!.energy - dt * 1.45);
      trailPts[i]!.x += dt * 0.55;
      trailPts[i]!.y -= dt * 0.25;
      if (trailPts[i]!.energy <= 0.005) trailPts.splice(i, 1);
    }

    const pos = ribbon.posAttr.array as Float32Array;
    const en = ribbon.energyAttr.array as Float32Array;
    for (let i = 0; i <= ribbon.segments; i++) {
      const pt = trailPts[Math.min(i, Math.max(0, trailPts.length - 1))];
      const prev = trailPts[Math.min(Math.max(0, i - 1), Math.max(0, trailPts.length - 1))];
      if (!pt || trailPts.length < 2) {
        en[i * 2] = 0;
        en[i * 2 + 1] = 0;
        continue;
      }
      const dx = prev ? prev.x - pt.x : 0.1;
      const dy = prev ? prev.y - pt.y : 0;
      const len = Math.hypot(dx, dy) || 1;
      const nx = -dy / len;
      const ny = dx / len;
      const halfW = (0.06 + (i / ribbon.segments) * 0.22) * pt.energy;

      pos[i * 6] = pt.x + nx * halfW;
      pos[i * 6 + 1] = pt.y + ny * halfW;
      pos[i * 6 + 2] = 1.5;
      pos[i * 6 + 3] = pt.x - nx * halfW;
      pos[i * 6 + 4] = pt.y - ny * halfW;
      pos[i * 6 + 5] = 1.5;
      en[i * 2] = pt.energy;
      en[i * 2 + 1] = pt.energy;
    }
    ribbon.posAttr.needsUpdate = true;
    ribbon.energyAttr.needsUpdate = true;
    ribbon.mat.uniforms.uTime!.value = t;
    ribbon.mat.uniforms.uDark!.value = dark;
  };

  const tick = (now: number) => {
    if (disposed || !visible || document.hidden) {
      raf = 0;
      lastT = 0;
      return;
    }
    if (!lastT) lastT = now;
    const dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now;
    elapsed += dt;

    smoothProgress = MathUtils.lerp(smoothProgress, view.progress, Math.min(1, dt * 8));
    smoothBreeze = MathUtils.lerp(smoothBreeze, view.breeze, Math.min(1, dt * 5));

    // Age fluid cursor wind nodes
    for (let i = windTrail.length - 1; i >= 0; i--) {
      windTrail[i]!.age += dt;
      if (windTrail[i]!.age > 1.1) windTrail.splice(i, 1);
    }

    const cam = evaluateCamera(smoothProgress, elapsed);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.lookX, cam.lookY, cam.lookZ);
    camera.updateMatrixWorld();
    invMat.copy(camera.matrixWorldInverse);

    skyMat.uniforms.uTime!.value = elapsed;
    skyMat.uniforms.uProgress!.value = smoothProgress;
    skyMat.uniforms.uDark!.value = dark;

    motes.mat.uniforms.uTime!.value = elapsed;
    motes.mat.uniforms.uProgress!.value = smoothProgress;
    motes.mat.uniforms.uDark!.value = dark;

    updateLayer(backRig, dt, elapsed, smoothProgress, smoothBreeze);
    updateLayer(frontRig, dt, elapsed, smoothProgress, smoothBreeze);
    updateRibbon(dt, elapsed);

    backRenderer.render(backScene, camera);
    frontRenderer.render(frontScene, camera);

    if (!signaledReady) {
      signaledReady = true;
      onReady();
    }

    raf = requestAnimationFrame(tick);
  };

  const start = () => {
    if (disposed || raf || !visible || document.hidden) return;
    lastT = 0;
    raf = requestAnimationFrame(tick);
  };

  const stop = () => {
    if (raf) {
      cancelAnimationFrame(raf);
      raf = 0;
    }
    lastT = 0;
  };

  const io = new IntersectionObserver(
    ([entry]) => {
      visible = Boolean(entry?.isIntersecting);
      if (visible) start();
      else stop();
    },
    { threshold: 0.01 },
  );
  io.observe(stage);

  const onVis = () => {
    if (document.hidden) stop();
    else if (visible) start();
  };
  document.addEventListener("visibilitychange", onVis);

  start();

  return () => {
    disposed = true;
    stop();
    ro.disconnect();
    io.disconnect();
    themeObs.disconnect();
    window.removeEventListener("pointermove", onPointerMove);
    document.removeEventListener("visibilitychange", onVis);
    backCanvas.removeEventListener("webglcontextlost", onLostEvent);
    frontCanvas.removeEventListener("webglcontextlost", onLostEvent);
    skyGeo.dispose();
    skyMat.dispose();
    motes.geo.dispose();
    motes.mat.dispose();
    backGeo.dispose();
    backRig.mat.dispose();
    frontGeo.dispose();
    frontRig.mat.dispose();
    ribbon.geo.dispose();
    ribbon.mat.dispose();
    backRenderer.dispose();
    frontRenderer.dispose();
  };
}
