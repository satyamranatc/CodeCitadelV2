import {
  AdditiveBlending, BufferGeometry, Color, DoubleSide, DynamicDrawUsage, Float32BufferAttribute,
  InstancedBufferAttribute, InstancedMesh, MathUtils, Matrix4, Mesh, NormalBlending, Object3D,
  PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, type Texture, Vector2, Vector3,
  WebGLRenderer,
} from "three";
import {
  createPetalSeeds, createPetalWake, evaluateCamera, evaluatePetal, stepPetalWake,
  type PetalSeed, type PetalWake, type SakuraView, type WindNode,
} from "@/lib/sakura-physics";
import { fitSharp, keepPace, modest } from "@/lib/pace";
import { over, plantCherry, sheet } from "./cherry-tree";

const ASSET = {
  petals: "/sakura/petals-atlas.webp?v=2",
} as const;

/** Cache decoded HTMLImageElements in memory so each WebP is fetched only once across mounts/contexts. */
const imageCache = new Map<string, Promise<HTMLImageElement>>();

function loadImage(src: string): Promise<HTMLImageElement> {
  let cached = imageCache.get(src);
  if (!cached) {
    cached = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = src;
    });
    imageCache.set(src, cached);
  }
  return cached;
}

/**
 * True 3D cupped botanical sakura petal geometry (not a flat billboard).
 * Subdivided 5x4 mesh with natural organic cup, gentle lengthwise arch, and subtle botanical twist.
 */
function createCurvedPetalGeometry(): BufferGeometry {
  const segX = 5, segY = 4;
  const geo = new PlaneGeometry(1, 1, segX, segY);
  const pos = geo.attributes.position as Float32BufferAttribute;

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i); // -0.5 .. 0.5
    const y = pos.getY(i); // -0.5 .. 0.5
    // Gentle organic cup across width + soft arch along length + delicate twist
    const cup = (0.25 - x * x) * 0.28;
    const arch = Math.cos(y * Math.PI) * 0.14;
    const twist = x * y * 0.22;
    pos.setZ(i, cup + arch + twist);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  return geo;
}

/**
 * Custom GLSL shader for instanced 3D curved photorealistic Sakura petals:
 * - 4x2 botanical macro sprite atlas sampling
 * - True per-petal 9-tap optical Circle-of-Confusion bokeh blur (clamped inside tile UV!)
 * - Directional foreground motion-streak softness
 * - Subsurface sunlight translucency + double-sided botanical shading
 */
function createPetalMaterial(atlas: Texture): ShaderMaterial {
  return new ShaderMaterial({
    ...over,
    side: DoubleSide,
    uniforms: {
      uAtlas: { value: atlas },
      uTime: { value: 0 },
      uDark: { value: 0 },
      uSunDir: { value: new Vector3(-0.66, 0.72, 0.42).normalize() },
    },
    vertexShader: /* glsl */ `
      attribute vec2 aTile;
      attribute vec4 aState; // x=alpha, y=blur, z=streak, w=tintMix

      uniform float uTime;

      varying vec2 vLocalUv;
      varying vec2 vTile;
      varying vec4 vState;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      void main() {
        vLocalUv = uv;
        vTile = aTile;
        vState = aState;

        vec3 p = position;
        // Subtle aerodynamic petal flutter along its thin outer tip.
        float flutter = sin(uTime * 5.2 + aState.w * 24.0 + p.y * 4.0) * 0.045 * (0.5 + p.y);
        p.z += flutter;
        // Gentle motion-blur stretch along the diagonal wind stream for ultra-close foreground bokeh petals.
        p.x *= 1.0 + aState.z * 0.28;

        vec4 worldPos = modelMatrix * instanceMatrix * vec4(p, 1.0);
        mat3 normMat = mat3(modelMatrix * instanceMatrix);
        vWorldNormal = normalize(normMat * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);

        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas;
      uniform float uDark;
      uniform vec3 uSunDir;

      varying vec2 vLocalUv;
      varying vec2 vTile;
      varying vec4 vState;
      varying vec3 vWorldNormal;
      varying vec3 vViewDir;

      vec4 sampleTile(vec2 localUv) {
        // Clamp strictly inside this petal's 1/4 x 1/2 atlas tile so bokeh taps never bleed.
        vec2 c = clamp(localUv, vec2(0.02), vec2(0.98));
        vec2 uv = vec2((vTile.x + c.x) * 0.25, (vTile.y + c.y) * 0.5);
        return texture2D(uAtlas, uv);
      }

      void main() {
        float alphaIn = vState.x;
        if (alphaIn < 0.008) discard;

        float blur = vState.y;
        float streak = vState.z;
        float tintMix = vState.w;

        vec4 tex;
        if (blur > 0.04) {
          // 9-tap optical photographic bokeh kernel with subtle diagonal motion-blur anisotropy.
          float r = blur * 0.085;
          vec2 dir = normalize(vec2(0.86, -0.51));
          vec2 perp = vec2(-dir.y, dir.x);
          vec2 d1 = dir * r * (1.0 + streak * 0.85);
          vec2 d2 = perp * r;

          tex  = sampleTile(vLocalUv) * 0.24;
          tex += sampleTile(vLocalUv + d1) * 0.125;
          tex += sampleTile(vLocalUv - d1) * 0.125;
          tex += sampleTile(vLocalUv + d2) * 0.105;
          tex += sampleTile(vLocalUv - d2) * 0.105;
          tex += sampleTile(vLocalUv + (d1 + d2) * 0.72) * 0.075;
          tex += sampleTile(vLocalUv - (d1 + d2) * 0.72) * 0.075;
          tex += sampleTile(vLocalUv + (d1 - d2) * 0.72) * 0.075;
          tex += sampleTile(vLocalUv - (d1 - d2) * 0.72) * 0.075;
        } else {
          tex = sampleTile(vLocalUv);
        }

        if (tex.a < 0.015) discard;
        tex.rgb /= tex.a; // The picture is stored multiplied by its alpha, so its edges carry no grey.

        // Flip normal cleanly for back-facing side of the curved 3D petal.
        vec3 N = gl_FrontFacing ? normalize(vWorldNormal) : -normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uSunDir);

        // Soft studio diffuse + translucent subsurface scattering glow when backlit by morning sun.
        float ndl = max(dot(N, L), 0.0);
        float wrap = max(0.0, (dot(N, L) + 0.55) / 1.55);
        float backlit = pow(max(dot(-N, L), 0.0), 1.45) * 0.42 + pow(max(dot(V, -L), 0.0), 3.0) * 0.25;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.4) * 0.22;

        // Harmonize petal palette vividly with CodeCitadel's electric periwinkle, lavender & soft indigo.
        vec3 paleLilac = vec3(0.86, 0.88, 1.0);
        vec3 periwinkle = vec3(0.46, 0.50, 0.99);
        vec3 softViolet = vec3(0.58, 0.53, 0.99);
        vec3 accent = mix(mix(paleLilac, softViolet, tintMix), periwinkle, smoothstep(0.3, 0.92, tintMix));

        vec3 base = mix(tex.rgb, tex.rgb * accent * 1.14, 0.38);
        vec3 lit = base * (0.82 + 0.24 * wrap) + vec3(0.92, 0.93, 1.0) * (backlit * 0.24 + rim * 0.18 + ndl * 0.06);

        // Foreground bokeh petals keep creamy lavender color saturation like cinema optics on pure white.
        if (uDark < 0.5) {
          lit = mix(lit, mix(lit, vec3(0.82, 0.83, 1.0), 0.18), blur * 0.45);
        } else {
          lit = lit * vec3(0.92, 0.92, 1.16) + vec3(0.05, 0.05, 0.14) * (backlit + rim);
        }

        // Creamy optical alpha for heavily defocused foreground bokeh petals while keeping mid-plane petals vivid.
        float outAlpha = tex.a * alphaIn * mix(0.98, 0.78, blur * 0.85);
        gl_FragColor = vec4(lit * outAlpha, outAlpha);
      }
    `,
  });
}

/**
 * Delicate volumetric spring morning sunlight radiating diagonally from the upper-left corner.
 * Ultra-restrained so the white landing canvas remains minimal, airy, and luminous.
 */
function createSunbeamMaterial(): ShaderMaterial {
  return new ShaderMaterial({
    ...over,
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
        // A grain finer than one step of colour: without it this faint light shows as rings.
        float grain = (fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))) - 0.5) / 255.0;
        // Origin just outside the upper-left corner behind the cherry blossom canopy.
        vec2 origin = vec2(-0.08 + uProgress * 0.08, 1.08);
        vec2 d = vUv - origin;
        float dist = length(d);
        float angle = atan(d.y, d.x);

        // Soft volumetric shafts streaming diagonally toward the right-side CodeCitadel.
        float ray1 = 0.5 + 0.5 * sin(angle * 9.0 + uTime * 0.22 + uProgress * 1.4);
        float ray2 = 0.5 + 0.5 * sin(angle * 15.0 - uTime * 0.16 + 1.8);
        float shafts = pow(ray1 * 0.65 + ray2 * 0.35, 2.4);

        // Restrict gently to diagonal cone from upper-left toward center-right.
        float cone = smoothstep(1.35, 0.05, dist) * smoothstep(-1.45, -0.55, angle) * smoothstep(0.15, -0.35, angle);
        float mist = smoothstep(1.15, 0.0, length((vUv - vec2(0.08, 0.92)) * vec2(1.0, 1.4)));

        // Soft lavender glow under the floating voxel Citadel & tucked behind the corner blossoms.
        float citadelHalo = smoothstep(0.46, 0.0, length((vUv - vec2(0.71, 0.34)) * vec2(1.05, 1.55))) * (0.45 + 0.35 * uProgress);
        float bottomLeftMist = smoothstep(0.48, 0.0, length((vUv - vec2(0.04, 0.04)) * vec2(1.1, 1.25))) * (1.0 - uProgress * 0.75);

        if (uDark < 0.5) {
          vec3 tint = mix(vec3(0.76, 0.79, 1.0), vec3(0.86, 0.87, 1.0), shafts);
          float alpha = shafts * cone * 0.095 + mist * 0.11 + citadelHalo * 0.14 + bottomLeftMist * 0.12;
          gl_FragColor = vec4(tint * alpha, alpha) + grain;
        } else {
          vec3 tint = mix(vec3(0.30, 0.32, 0.82), vec3(0.50, 0.48, 0.98), shafts);
          float alpha = shafts * cone * 0.12 + mist * 0.09 + citadelHalo * 0.16 + bottomLeftMist * 0.10;
          gl_FragColor = vec4(tint * alpha, alpha) + grain;
        }
      }
    `,
  });
}

/** Microscopic sunlit floating atmospheric pollen / light motes catching morning rays. */
function createLightMotes(count: number) {
  const geo = new BufferGeometry();
  const pos = new Float32Array(count * 3);
  const meta = new Float32Array(count * 3); // phase, size, speed
  for (let i = 0; i < count; i++) {
    const s = Math.sin(i * 127.1 + 31.7) * 43758.5453;
    const r1 = s - Math.floor(s);
    const s2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const r2 = s2 - Math.floor(s2);
    const s3 = Math.sin(i * 419.2 + 71.1) * 43758.5453;
    const r3 = s3 - Math.floor(s3);
    pos[i * 3] = (r1 - 0.46) * 14.0;
    pos[i * 3 + 1] = (r2 - 0.42) * 8.0;
    pos[i * 3 + 2] = (r3 - 0.5) * 5.0;
    meta[i * 3] = r1 * Math.PI * 2;
    meta[i * 3 + 1] = 0.5 + r2 * 1.1;
    meta[i * 3 + 2] = 0.4 + r3 * 0.8;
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
        p.x += sin(uTime * 0.25 * aMeta.z + aMeta.x) * 0.45 + uProgress * 1.1 * aMeta.z;
        p.y += cos(uTime * 0.22 * aMeta.z + aMeta.x * 1.3) * 0.32 - uProgress * 0.35;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 * aMeta.y * uPixelRatio) / max(-mv.z, 1.5), 1.5, 9.0);
        vTwinkle = 0.45 + 0.55 * sin(uTime * 1.4 * aMeta.z + aMeta.x * 3.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uDark;
      varying float vTwinkle;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float glow = pow(1.0 - d, 2.4);
        vec3 col = mix(vec3(0.68, 0.66, 0.99), vec3(0.84, 0.82, 1.0), uDark);
        gl_FragColor = vec4(col, glow * vTwinkle * mix(0.24, 0.36, uDark));
      }
    `,
  });

  return { geo, mat };
}

interface PetalLayerRig {
  seeds: PetalSeed[];
  wakes: PetalWake[];
  mesh: InstancedMesh;
  stateAttr: InstancedBufferAttribute;
  mat: ShaderMaterial;
}

function buildPetalLayer(seeds: PetalSeed[], geo: BufferGeometry, atlas: Texture): PetalLayerRig {
  const mat = createPetalMaterial(atlas);
  const mesh = new InstancedMesh(geo, mat, seeds.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);

  const tiles = new Float32Array(seeds.length * 2);
  const states = new Float32Array(seeds.length * 4);
  for (let i = 0; i < seeds.length; i++) {
    const v = seeds[i]!.variant;
    tiles[i * 2] = v % 4;
    tiles[i * 2 + 1] = 1 - Math.floor(v / 4); // WebGL UV y=0 is bottom row
    states[i * 4 + 3] = seeds[i]!.tintMix;
  }

  geo.setAttribute("aTile", new InstancedBufferAttribute(tiles, 2));
  const stateAttr = new InstancedBufferAttribute(states, 4);
  stateAttr.setUsage(DynamicDrawUsage);
  geo.setAttribute("aState", stateAttr);

  return { seeds, wakes: seeds.map(() => createPetalWake()), mesh, stateAttr, mat };
}

/**
 * Gossamer silk-like fluid wind ribbon that trails delicately behind the moving cursor
 * and dissolves seamlessly into air when idle.
 */
function createWindRibbon(segments = 28) {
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
        // Soft tapered head & tail along ribbon length (vUv.x: 0 = cursor head, 1 = dissolving tail)
        float along = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.08, vUv.x);
        // Two ultra-delicate silky braided air filaments across ribbon width
        float y = vUv.y;
        float waveA = 0.5 + 0.16 * sin(vUv.x * 9.0 - uTime * 5.0);
        float waveB = 0.5 - 0.14 * cos(vUv.x * 7.5 - uTime * 4.2 + 1.2);
        float strandA = exp(-pow((y - waveA) * 5.4, 2.0));
        float strandB = exp(-pow((y - waveB) * 6.2, 2.0)) * 0.65;
        float mist = exp(-pow((y - 0.5) * 2.5, 2.0)) * 0.28;

        float shape = (strandA + strandB + mist) * along;
        float alpha = clamp(shape * vEnergy * mix(0.28, 0.36, uDark), 0.0, 0.42);
        if (alpha < 0.003) discard;

        vec3 colLight = mix(vec3(0.56, 0.60, 0.99), vec3(0.84, 0.86, 1.0), strandA * 0.65);
        vec3 colDark = mix(vec3(0.58, 0.62, 1.0), vec3(0.92, 0.93, 1.0), strandA * 0.75);
        gl_FragColor = vec4(mix(colLight, colDark, uDark), alpha);
      }
    `,
  });

  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;

  return { mesh, geo, mat, posAttr, energyAttr, segments };
}

/**
 * Starts the dual-layer scroll-driven 3D WebGL Sakura petal & atmosphere scene
 * (the cherry tree in front of them is `plantCherry` in `cherry-tree.ts`):
 * - `backCanvas`: volumetric morning sunlight + subtle Citadel halo + sunlit motes + mid/far 3D curved petals.
 * - `frontCanvas`: ultra-close blurred foreground bokeh petals + front-orbiting Citadel petals.
 */
export async function startSakura(
  backCanvas: HTMLCanvasElement,
  frontCanvas: HTMLCanvasElement,
  host: HTMLElement,
  view: SakuraView,
  treeBox: HTMLElement,
  onReady: () => void,
  onLost: () => void,
): Promise<() => void> {
  const imgAtlas = await loadImage(ASSET.petals);

  const backRenderer = new WebGLRenderer({ canvas: backCanvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  const frontRenderer = new WebGLRenderer({ canvas: frontCanvas, alpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  backRenderer.setClearColor(new Color(0x000000), 0);
  frontRenderer.setClearColor(new Color(0x000000), 0);

  const backScene = new Scene();
  const frontScene = new Scene();
  const camera = new PerspectiveCamera(38, 16 / 9, 0.2, 60);


  const texAtlasBack = sheet(imgAtlas);
  const texAtlasFront = sheet(imgAtlas);

  // 1. Volumetric spring morning sunlight backdrop (back scene).
  const sunGeo = new PlaneGeometry(1, 1);
  const sunMat = createSunbeamMaterial();
  const sunMesh = new Mesh(sunGeo, sunMat);
  sunMesh.frustumCulled = false;
  sunMesh.renderOrder = -10;
  backScene.add(sunMesh);

  // 2. Subtle atmospheric sunlit dust/pollen motes (back scene).
  const { geo: moteGeo, mat: moteMat } = createLightMotes(34);
  const motes = new Points(moteGeo, moteMat);
  motes.frustumCulled = false;
  backScene.add(motes);

  // 3. True 3D curved photorealistic Sakura petals (split cleanly between back & foreground bokeh passes).
  const allSeeds = createPetalSeeds(160);
  const backSeeds = allSeeds.filter((s) => s.layer === "back");
  const frontSeeds = allSeeds.filter((s) => s.layer === "front");

  const backPetalGeo = createCurvedPetalGeometry();
  const frontPetalGeo = createCurvedPetalGeometry();
  const backPetals = buildPetalLayer(backSeeds, backPetalGeo, texAtlasBack);
  const frontPetals = buildPetalLayer(frontSeeds, frontPetalGeo, texAtlasFront);
  backScene.add(backPetals.mesh);
  frontScene.add(frontPetals.mesh);

  // 4. Delicate gossamer fluid wind ribbon following the cursor wake in the foreground pass.
  const windRibbon = createWindRibbon(28);
  frontScene.add(windRibbon.mesh);

  let halfW = 5.7, halfH = 3.2;
  const resize = () => {
    const r = host.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const aspect = Math.max(0.65, r.width / Math.max(1, r.height));
    halfH = Math.tan(MathUtils.degToRad(camera.fov) / 2) * 9.4;
    halfW = halfH * aspect;
    camera.aspect = r.width / r.height;
    camera.updateProjectionMatrix();
    const sharp = fitSharp(r.width, r.height);
    backRenderer.setPixelRatio(sharp);
    backRenderer.setSize(r.width, r.height, false);
    // What floats right in front of us is out of focus anyway: a quarter of the dots shows the same.
    frontRenderer.setPixelRatio(Math.min(1, sharp));
    frontRenderer.setSize(r.width, r.height, false);
    moteMat.uniforms.uPixelRatio!.value = sharp;
    tree?.place();
  };
  // The cherry tree stands in front of all this, in the same canvas.
  const tree = await plantCherry(backRenderer, host, treeBox, "sakura", { small: window.innerWidth < 768 || modest() });
  // A canvas is empty from the moment it gets a new size, so that waits until the next picture is about to be drawn.
  let stale = false;
  const sizeWatch = new ResizeObserver(() => { stale = true; });
  sizeWatch.observe(host);
  resize();

  // Dark/light mode watcher (seamless pure white vs moonlit obsidian).
  let isDark = 0;
  const syncTheme = () => {
    isDark = document.documentElement.classList.contains("dark") ? 1 : 0;
    sunMat.uniforms.uDark!.value = isDark;
    moteMat.uniforms.uDark!.value = isDark;
    backPetals.mat.uniforms.uDark!.value = isDark;
    frontPetals.mat.uniforms.uDark!.value = isDark;
    windRibbon.mat.uniforms.uDark!.value = isDark;
    tree.dark(isDark === 1);
  };
  syncTheme();
  const themeWatch = new MutationObserver(syncTheme);
  themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  // Fluid cursor wind trail: converts pointer movement into smooth world-space wind impulses + gossamer air ribbon!
  const pointer = new Vector2(0, 0);
  const smoothPtr = new Vector2(0, 0);
  const windNodes: WindNode[] = [];
  const TRAIL_LEN = windRibbon.segments + 1;
  const trail: { x: number; y: number; energy: number }[] = Array.from({ length: TRAIL_LEN }, () => ({ x: 0, y: 0, energy: 0 }));
  let cursorActive = false;
  let lastWorldX = 0, lastWorldY = 0, lastMoveAt = 0;

  const clientToWorld = (clientX: number, clientY: number) => {
    const r = host.getBoundingClientRect();
    const nx = ((clientX - r.left) / Math.max(1, r.width)) * 2 - 1;
    const ny = 1 - ((clientY - r.top) / Math.max(1, r.height)) * 2;
    const zScale = camera.position.z / 9.4;
    return {
      nx,
      ny,
      wx: camera.position.x + nx * halfW * zScale,
      wy: camera.position.y + ny * halfH * zScale,
    };
  };

  const onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    const now = performance.now();
    const { nx, ny, wx, wy } = clientToWorld(e.clientX, e.clientY);
    pointer.set(nx, ny);

    if (!cursorActive) {
      cursorActive = true;
      lastWorldX = wx;
      lastWorldY = wy;
      lastMoveAt = now;
      for (const pt of trail) { pt.x = wx; pt.y = wy; pt.energy = 0; }
      return;
    }

    const dtMove = Math.max(0.008, Math.min(0.08, (now - lastMoveAt) / 1000));
    const dx = wx - lastWorldX;
    const dy = wy - lastWorldY;
    const dist = Math.hypot(dx, dy);
    if (dist > 0.015) {
      const vx = MathUtils.clamp(dx / dtMove, -22, 22);
      const vy = MathUtils.clamp(dy / dtMove, -22, 22);
      const strength = MathUtils.clamp(Math.hypot(vx, vy) / 9, 0.12, 1.0);
      windNodes.push({ x: wx, y: wy, vx, vy, age: 0, strength });
      if (windNodes.length > 22) windNodes.shift();
    }
    lastWorldX = wx;
    lastWorldY = wy;
    lastMoveAt = now;
  };
  addEventListener("pointermove", onMove, { passive: true });

  const updateWindRibbon = (dt: number, time: number) => {
    // Advance & decay active fluid wind impulses
    for (let i = windNodes.length - 1; i >= 0; i--) {
      const n = windNodes[i]!;
      n.age += dt;
      n.x += n.vx * dt * 0.16;
      n.y += n.vy * dt * 0.16;
      n.vx *= Math.exp(-3.2 * dt);
      n.vy *= Math.exp(-3.2 * dt);
      n.strength *= Math.exp(-2.8 * dt);
      if (n.age > 0.75 || n.strength < 0.008) windNodes.splice(i, 1);
    }

    // Smoothly follow cursor head with fluid chain relaxation
    const headSpeed = windNodes.length ? Math.hypot(windNodes[windNodes.length - 1]!.vx, windNodes[windNodes.length - 1]!.vy) : 0;
    const targetEnergy = cursorActive ? MathUtils.clamp(headSpeed / 8.5, 0, 1) : 0;

    const head = trail[0]!;
    head.x = MathUtils.damp(head.x, lastWorldX, 18, dt);
    head.y = MathUtils.damp(head.y, lastWorldY, 18, dt);
    head.energy = MathUtils.damp(head.energy, targetEnergy, targetEnergy > head.energy ? 14 : 4.5, dt);

    for (let i = 1; i < TRAIL_LEN; i++) {
      const prev = trail[i - 1]!;
      const cur = trail[i]!;
      cur.x = MathUtils.damp(cur.x, prev.x, 22, dt);
      cur.y = MathUtils.damp(cur.y, prev.y, 22, dt);
      // Slight gentle wind drift on the dissolving ribbon tail
      cur.x += 0.25 * dt * (i / TRAIL_LEN);
      cur.y += Math.sin(time * 3.0 + i * 0.35) * 0.08 * dt;
      cur.energy = MathUtils.damp(cur.energy, prev.energy * 0.95, 14, dt);
    }

    const pos = windRibbon.posAttr.array as Float32Array;
    const eng = windRibbon.energyAttr.array as Float32Array;
    const ribbonZ = 1.65;

    for (let i = 0; i < TRAIL_LEN; i++) {
      const cur = trail[i]!;
      const prev = trail[Math.max(0, i - 1)]!;
      const next = trail[Math.min(TRAIL_LEN - 1, i + 1)]!;
      let tx = next.x - prev.x;
      let ty = next.y - prev.y;
      const len = Math.hypot(tx, ty);
      if (len > 0.0001) { tx /= len; ty /= len; } else { tx = 1; ty = 0; }
      const nx = -ty, ny = tx;
      const u = i / (TRAIL_LEN - 1);
      const halfWidth = (0.04 + Math.sin(u * Math.PI) * 0.24) * (0.45 + cur.energy * 0.85);

      const vi = i * 6;
      pos[vi] = cur.x - nx * halfWidth;
      pos[vi + 1] = cur.y - ny * halfWidth;
      pos[vi + 2] = ribbonZ;
      pos[vi + 3] = cur.x + nx * halfWidth;
      pos[vi + 4] = cur.y + ny * halfWidth;
      pos[vi + 5] = ribbonZ;

      eng[i * 2] = cur.energy;
      eng[i * 2 + 1] = cur.energy;
    }

    windRibbon.posAttr.needsUpdate = true;
    windRibbon.energyAttr.needsUpdate = true;
    windRibbon.mat.uniforms.uTime!.value = time;
  };

  const dummy = new Object3D();
  const zeroMatrix = new Matrix4().makeScale(0, 0, 0);
  const updatePetalLayer = (rig: PetalLayerRig, p: number, time: number, dt: number, camZ: number, aspectScaleX: number) => {
    const arr = rig.stateAttr.array as Float32Array;
    for (let i = 0; i < rig.seeds.length; i++) {
      const pose = evaluatePetal(rig.seeds[i]!, p, time, camZ);
      const wake = rig.wakes[i]!;
      if (pose.alpha <= 0.004 || pose.scale <= 0.001) {
        rig.mesh.setMatrixAt(i, zeroMatrix);
        arr[i * 4] = 0;
        continue;
      }
      const bx = pose.x * aspectScaleX;
      stepPetalWake(wake, bx, pose.y, pose.z, windNodes, dt);

      dummy.position.set(bx + wake.ox, pose.y + wake.oy, pose.z + wake.oz);
      dummy.rotation.set(pose.rx + wake.spin * 0.7, pose.ry + wake.spin * 1.1, pose.rz + wake.spin * 0.5);
      dummy.scale.setScalar(pose.scale);
      dummy.updateMatrix();
      rig.mesh.setMatrixAt(i, dummy.matrix);
      arr[i * 4] = pose.alpha;
      arr[i * 4 + 1] = Math.min(1, pose.blur + Math.min(0.25, wake.spin * 0.08));
      arr[i * 4 + 2] = Math.min(1, pose.streak + Math.min(0.45, Math.hypot(wake.vx, wake.vy) * 0.09));
    }
    rig.mesh.instanceMatrix.needsUpdate = true;
    rig.stateAttr.needsUpdate = true;
    rig.mat.uniforms.uTime!.value = time;
  };

  let resting = false;
  const pace = keepPace({
    share: () => { stale = true; },
    plain: tree.plain,
    rest: () => { resting = true; cancelAnimationFrame(frame); onLost(); },
  });
  let frame = 0, last = 0, time = 0, smoothP = view.progress, shown = false, visible = true;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (stale) { stale = false; resize(); }
    const took = Math.max(now - last, 0) / 1000; // The first picture can carry a time from just before `last`.
    const dt = Math.min(took, 0.05);
    last = now;
    time += dt;

    smoothP = MathUtils.damp(smoothP, MathUtils.clamp(view.progress, 0, 1), 10, dt);
    smoothPtr.x = MathUtils.damp(smoothPtr.x, pointer.x, 3.5, dt);
    smoothPtr.y = MathUtils.damp(smoothPtr.y, pointer.y, 3.5, dt);

    const cam = evaluateCamera(smoothP, time, smoothPtr.x, smoothPtr.y);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.lookX, cam.lookY, cam.lookZ);

    const aspectScaleX = MathUtils.clamp(halfW / 5.7, 0.62, 1.28);

    sunMat.uniforms.uTime!.value = time;
    sunMat.uniforms.uProgress!.value = smoothP;
    moteMat.uniforms.uTime!.value = time;
    moteMat.uniforms.uProgress!.value = smoothP;

    updateWindRibbon(dt, time);
    updatePetalLayer(backPetals, smoothP, time, dt, cam.z, aspectScaleX);
    updatePetalLayer(frontPetals, smoothP, time, dt, cam.z, aspectScaleX);

    backRenderer.render(backScene, camera);
    tree.draw(Math.min(took, 0.12), view.breeze);
    frontRenderer.render(frontScene, camera);
    pace(took);
    if (!shown) {
      shown = true;
      onReady();
    }
  };

  const run = () => {
    cancelAnimationFrame(frame);
    if (visible && !document.hidden && !resting) {
      last = performance.now();
      frame = requestAnimationFrame(draw);
    }
  };
  const seen = new IntersectionObserver(([e]) => {
    visible = e!.isIntersecting;
    run();
  }, { rootMargin: "120px" });
  seen.observe(host);
  document.addEventListener("visibilitychange", run);

  const lost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(frame);
    onLost();
  };
  backCanvas.addEventListener("webglcontextlost", lost);
  frontCanvas.addEventListener("webglcontextlost", lost);
  run();

  return () => {
    cancelAnimationFrame(frame);
    removeEventListener("pointermove", onMove);
    document.removeEventListener("visibilitychange", run);
    backCanvas.removeEventListener("webglcontextlost", lost);
    frontCanvas.removeEventListener("webglcontextlost", lost);
    seen.disconnect();
    sizeWatch.disconnect();
    themeWatch.disconnect();
    tree.dispose();
    [sunGeo, moteGeo, backPetalGeo, frontPetalGeo, windRibbon.geo].forEach((g) => g.dispose());
    [sunMat, moteMat, backPetals.mat, frontPetals.mat, windRibbon.mat].forEach((m) => m.dispose());
    [texAtlasBack, texAtlasFront].forEach((t) => t.dispose());
    backPetals.mesh.dispose();
    frontPetals.mesh.dispose();
    backRenderer.dispose();
    frontRenderer.dispose();
  };
}
