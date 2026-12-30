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

const PETALS_ATLAS = "/sakura/petals-atlas.webp?v=2";

/** Cache decoded macro petal atlas so switching between Sakura & Winter never re-fetches. */
let cachedAtlas: Promise<HTMLImageElement> | null = null;
function loadPetalAtlas(): Promise<HTMLImageElement> {
  if (!cachedAtlas) {
    cachedAtlas = new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.decoding = "async";
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${PETALS_ATLAS}`));
      img.src = PETALS_ATLAS;
    });
  }
  return cachedAtlas;
}

/**
 * True 3D cupped botanical winter flower petal geometry (matches Sakura's 5x4 organic curved mesh).
 */
function createCurvedPetalGeometry(): BufferGeometry {
  const geo = new PlaneGeometry(1, 1, 5, 4);
  const pos = geo.attributes.position as Float32BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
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
 * Custom GLSL shader for instanced 3D curved Winter Flower Petals (snowdrop white, glacial sky-blue,
 * and frosted silver-periwinkle) with 9-tap optical bokeh blur, directional motion-blur streak,
 * and icy winter morning subsurface translucency.
 */
function createWinterPetalMaterial(atlas: Texture): ShaderMaterial {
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
        float flutter = sin(uTime * 5.0 + aState.w * 24.0 + p.y * 4.0) * 0.045 * (0.5 + p.y);
        p.z += flutter;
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

        vec3 N = gl_FrontFacing ? normalize(vWorldNormal) : -normalize(vWorldNormal);
        vec3 V = normalize(vViewDir);
        vec3 L = normalize(uSunDir);

        float ndl = max(dot(N, L), 0.0);
        float wrap = max(0.0, (dot(N, L) + 0.58) / 1.58);
        float backlit = pow(max(dot(-N, L), 0.0), 1.45) * 0.45 + pow(max(dot(V, -L), 0.0), 3.0) * 0.28;
        float rim = pow(1.0 - max(dot(N, V), 0.0), 2.3) * 0.28;

        // Re-grade botanical macro petal luminance into frosted winter blossoms:
        // snowdrop ice-white, glacial sky-blue, and crisp cool periwinkle-silver.
        float lum = dot(tex.rgb, vec3(0.299, 0.587, 0.114));
        float detail = clamp((lum - 0.35) * 1.15 + 0.55, 0.35, 1.08);
        vec3 snowdrop = vec3(0.87, 0.91, 1.0);
        vec3 frostSky = vec3(0.62, 0.71, 1.0);
        vec3 icePeriwinkle = vec3(0.72, 0.78, 1.0);
        vec3 petalPalette = mix(mix(snowdrop, icePeriwinkle, tintMix), frostSky, smoothstep(0.32, 0.92, tintMix));

        vec3 base = petalPalette * detail;
        vec3 lit = base * (0.82 + 0.24 * wrap) + vec3(0.92, 0.97, 1.0) * (backlit * 0.28 + rim * 0.22 + ndl * 0.08);

        if (uDark < 0.5) {
          lit = mix(lit, mix(lit, vec3(0.76, 0.88, 1.0), 0.22), blur * 0.45);
        } else {
          lit = mix(vec3(0.74, 0.88, 1.0), vec3(0.95, 0.98, 1.0), detail * 0.7) * (0.85 + 0.2 * wrap) + vec3(0.08, 0.14, 0.22) * (backlit + rim);
        }

        float outAlpha = tex.a * alphaIn * mix(0.96, 0.74, blur * 0.85);
        gl_FragColor = vec4(lit * outAlpha, outAlpha);
      }
    `,
  });
}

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
    const kind = layer === "fore" ? 2 : r(1) < 0.13 ? 0 : r(1) < 0.2 ? 1 : 2; // Falling snow is mostly soft little clumps; a whole crystal is a rare find.
    const z =
      layer === "far"
        ? -2.8 - r(2) * 1.8
        : layer === "mid"
          ? -1.6 + r(2) * 3.0
          : 2.3 + r(2) * 1.9;
    const size =
      layer === "far"
        ? 0.05 + r(3) * 0.05
        : layer === "mid"
          ? (kind === 2 ? 0.07 + r(3) * r(14) * 0.13 : 0.15 + r(3) * 0.12)
          : 0.2 + r(3) * 0.26;

    out.push({
      x0: (r(4) - 0.48) * 17.5,
      y0: (r(5) - 0.45) * 11.5,
      z,
      fallSpeed: layer === "far" ? 0.30 + r(6) * 0.20 : layer === "mid" ? 0.45 + r(6) * 0.30 : 0.58 + r(6) * 0.32,
      driftX: (layer === "far" ? 0.26 : layer === "mid" ? 0.44 : 0.64) * (0.65 + r(7) * 0.7),
      size,
      kind,
      phase: r(8) * Math.PI * 2,
      swayAmp: 0.22 + r(9) * 0.40,
      swayFreq: 0.55 + r(10) * 0.75,
      spinSpeed: (r(11) - 0.5) * 1.35,
      tint: r(12),
      alpha: layer === "far" ? 0.42 + r(13) * 0.22 : layer === "mid" ? 0.68 + r(13) * 0.24 : 0.44 + r(13) * 0.26,
      layer,
    });
  }
  return out;
}

/** Procedural GLSL instanced 3D Snowflake shader (6-fold dendritic crystals, star plates & soft bokeh snow). */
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
          // No two clumps are alike: the edge bulges in and out, and the lower side lies in blue shade.
          float way = atan(p.y, p.x), bulge = 0.10 * sin(way * 3.0 + tint * 40.0) + 0.07 * sin(way * 5.0 + tint * 90.0);
          mask = smoothstep(0.86 + bulge, mix(0.42, 0.05, blur) + bulge, r);
          sparkle = smoothstep(-0.5, 0.75, p.y + p.x * -0.4) * mask;
        } else {
          float a = atan(p.y, p.x);
          float sector = 3.14159265 / 3.0;
          a = abs(mod(a + sector * 0.5, sector) - sector * 0.5);
          vec2 q = vec2(cos(a), sin(a)) * r;

          float edge = mix(0.038, 0.14, blur);

          if (kind < 0.5) {
            float mainArm = sdSeg(q, vec2(0.0), vec2(0.84, 0.0));
            float barb1 = sdSeg(q, vec2(0.36, 0.0), vec2(0.56, 0.22));
            float barb2 = sdSeg(q, vec2(0.60, 0.0), vec2(0.75, 0.16));
            float d = min(mainArm, min(barb1, barb2));
            float hexCore = smoothstep(0.20 + edge, 0.06, r) * 0.7;
            mask = max(smoothstep(0.042 + edge, 0.012, d), hexCore);
            mask *= smoothstep(0.98, 0.78, r);
          } else {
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

        vec3 colLight = mix(vec3(0.58, 0.68, 0.98), vec3(0.68, 0.75, 1.0), tint);
        colLight = mix(colLight, vec3(0.90, 0.935, 1.0), sparkle * 0.8);

        vec3 colDark = mix(vec3(0.84, 0.93, 1.0), vec3(0.97, 0.99, 1.0), tint * 0.6 + sparkle * 0.4);
        vec3 col = mix(colLight, colDark, uDark);

        float outAlpha = mask * alphaIn * mix(0.88, 0.66, blur * 0.7);
        gl_FragColor = vec4(col, outAlpha);
      }
    `,
  });
}

/** Cool winter morning volumetric sunlight shafts & frosty glow under the floating CodeCitadel. */
function createWinterSkyMaterial(): ShaderMaterial {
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
        vec2 origin = vec2(-0.08 + uProgress * 0.08, 1.08);
        vec2 d = vUv - origin;
        float dist = length(d);
        float angle = atan(d.y, d.x);

        float ray1 = 0.5 + 0.5 * sin(angle * 9.0 + uTime * 0.22 + uProgress * 1.4);
        float ray2 = 0.5 + 0.5 * sin(angle * 15.0 - uTime * 0.16 + 1.8);
        float shafts = pow(ray1 * 0.65 + ray2 * 0.35, 2.4);

        float cone = smoothstep(1.35, 0.05, dist) * smoothstep(-1.45, -0.55, angle) * smoothstep(0.15, -0.35, angle);
        float frostMist = smoothstep(1.15, 0.0, length((vUv - vec2(0.08, 0.92)) * vec2(1.0, 1.4)));
        float citadelAura = smoothstep(0.46, 0.0, length((vUv - vec2(0.71, 0.34)) * vec2(1.05, 1.55))) * (0.45 + 0.35 * uProgress);
        float bottomLeftMist = smoothstep(0.48, 0.0, length((vUv - vec2(0.04, 0.04)) * vec2(1.1, 1.25))) * (1.0 - uProgress * 0.75);

        if (uDark < 0.5) {
          vec3 tint = mix(vec3(0.73, 0.86, 1.0), vec3(0.84, 0.92, 1.0), shafts);
          float alpha = shafts * cone * 0.095 + frostMist * 0.115 + citadelAura * 0.14 + bottomLeftMist * 0.11;
          gl_FragColor = vec4(tint * alpha, alpha) + grain;
        } else {
          vec3 tint = mix(vec3(0.24, 0.46, 0.88), vec3(0.54, 0.78, 1.0), shafts);
          float alpha = shafts * cone * 0.12 + frostMist * 0.10 + citadelAura * 0.16 + bottomLeftMist * 0.10;
          gl_FragColor = vec4(tint * alpha, alpha) + grain;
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
    pos[i * 3] = (r1 - 0.46) * 14.0;
    pos[i * 3 + 1] = (r2 - 0.42) * 8.0;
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
        p.x += sin(uTime * 0.25 * aMeta.z + aMeta.x) * 0.45 + uProgress * 1.1 * aMeta.z;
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
        vec3 col = mix(vec3(0.56, 0.78, 1.0), vec3(0.86, 0.96, 1.0), uDark);
        gl_FragColor = vec4(col, glow * vTwinkle * mix(0.28, 0.44, uDark));
      }
    `,
  });

  return { geo, mat };
}

/**
 * Exact Sakura-style gossamer braided fluid wind ribbon (28 segments), shaded in frosty ice-blue
 * and crystal-white air filaments trailing smoothly behind the cursor.
 */
function createFrostWindRibbon(segments = 28) {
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
        // Two ultra-delicate silky braided frost-air filaments across ribbon width
        float y = vUv.y;
        float waveA = 0.5 + 0.16 * sin(vUv.x * 9.0 - uTime * 5.0);
        float waveB = 0.5 - 0.14 * cos(vUv.x * 7.5 - uTime * 4.2 + 1.2);
        float strandA = exp(-pow((y - waveA) * 5.4, 2.0));
        float strandB = exp(-pow((y - waveB) * 6.2, 2.0)) * 0.65;
        float mist = exp(-pow((y - 0.5) * 2.5, 2.0)) * 0.28;

        float shape = (strandA + strandB + mist) * along;
        float alpha = clamp(shape * vEnergy * mix(0.28, 0.38, uDark), 0.0, 0.44);
        if (alpha < 0.003) discard;

        vec3 colLight = mix(vec3(0.45, 0.72, 0.99), vec3(0.86, 0.94, 1.0), strandA * 0.65);
        vec3 colDark = mix(vec3(0.55, 0.80, 1.0), vec3(0.95, 0.98, 1.0), strandA * 0.75);
        gl_FragColor = vec4(mix(colLight, colDark, uDark), alpha);
      }
    `,
  });

  const mesh = new Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  return { mesh, geo, mat, posAttr, energyAttr, segments };
}

interface PetalLayerRig {
  seeds: PetalSeed[];
  wakes: PetalWake[];
  mesh: InstancedMesh;
  stateAttr: InstancedBufferAttribute;
  mat: ShaderMaterial;
}

function buildWinterPetalLayer(seeds: PetalSeed[], geo: BufferGeometry, atlas: Texture): PetalLayerRig {
  const mat = createWinterPetalMaterial(atlas);
  const mesh = new InstancedMesh(geo, mat, seeds.length);
  mesh.frustumCulled = false;
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);

  const tiles = new Float32Array(seeds.length * 2);
  const states = new Float32Array(seeds.length * 4);
  for (let i = 0; i < seeds.length; i++) {
    const v = seeds[i]!.variant;
    tiles[i * 2] = v % 4;
    tiles[i * 2 + 1] = 1 - Math.floor(v / 4);
    states[i * 4 + 3] = seeds[i]!.tintMix;
  }

  geo.setAttribute("aTile", new InstancedBufferAttribute(tiles, 2));
  const stateAttr = new InstancedBufferAttribute(states, 4);
  stateAttr.setUsage(DynamicDrawUsage);
  geo.setAttribute("aState", stateAttr);

  return { seeds, wakes: seeds.map(() => createPetalWake()), mesh, stateAttr, mat };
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
 * Starts the dual-plane scroll-driven 3D WebGL Winter Snow & Winter Flower Blossom scene
 * with the exact same fluid cursor wind physics, braided air-current ribbon, camera parallax,
 * and 3D curved petal choreography as Sakura:
 * - `backCanvas`: winter morning sunlight shafts, Citadel frost halo, diamond-dust motes,
 *   mid/far 3D curved winter flower petals, and far/mid dendritic snowflakes.
 * - `frontCanvas`: foreground optical-bokeh winter flower petals & snow crystals + silky braided frost wind ribbon.
 */
export async function startWinter(
  backCanvas: HTMLCanvasElement,
  frontCanvas: HTMLCanvasElement,
  host: HTMLElement,
  view: SakuraView,
  treeBox: HTMLElement,
  onReady: () => void,
  onLost: () => void,
): Promise<() => void> {
  const imgAtlas = await loadPetalAtlas();

  const isSmall = window.innerWidth < 768;
  const backRenderer = new WebGLRenderer({ canvas: backCanvas, alpha: true, antialias: true, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  const frontRenderer = new WebGLRenderer({ canvas: frontCanvas, alpha: true, antialias: false, powerPreference: "low-power", failIfMajorPerformanceCaveat: true });
  backRenderer.setClearColor(new Color(0x000000), 0);
  frontRenderer.setClearColor(new Color(0x000000), 0);

  const backScene = new Scene();
  const frontScene = new Scene();
  const camera = new PerspectiveCamera(38, 16 / 9, 0.2, 60);

  const texAtlasBack = sheet(imgAtlas);
  const texAtlasFront = sheet(imgAtlas);

  // 1. Cool winter morning volumetric sunlight & Citadel frost halo (back scene)
  const skyGeo = new PlaneGeometry(1, 1);
  const skyMat = createWinterSkyMaterial();
  const skyMesh = new Mesh(skyGeo, skyMat);
  skyMesh.frustumCulled = false;
  skyMesh.renderOrder = -10;
  backScene.add(skyMesh);

  // 2. Twinkling winter diamond-dust motes (back scene)
  const motes = createFrostMotes(isSmall ? 28 : 48);
  const motesPoints = new Points(motes.geo, motes.mat);
  motesPoints.frustumCulled = false;
  backScene.add(motesPoints);

  // 3. True 3D curved Winter Flower Petals (same scroll & orbital choreography as Sakura)
  const allPetalSeeds = createPetalSeeds(isSmall ? 24 : 40);
  const backPetalSeeds = allPetalSeeds.filter((s) => s.layer === "back");
  const frontPetalSeeds = allPetalSeeds.filter((s) => s.layer === "front");

  const backPetalGeo = createCurvedPetalGeometry();
  const frontPetalGeo = createCurvedPetalGeometry();
  const backPetals = buildWinterPetalLayer(backPetalSeeds, backPetalGeo, texAtlasBack);
  const frontPetals = buildWinterPetalLayer(frontPetalSeeds, frontPetalGeo, texAtlasFront);
  backScene.add(backPetals.mesh);
  frontScene.add(frontPetals.mesh);

  // 4. 3D Crystalline Snowflakes (6-fold dendritic crystals, star plates & soft bokeh snow)
  const allFlakeSeeds = createFlakeSeeds(isSmall ? 130 : 280);
  const backFlakeSeeds = allFlakeSeeds.filter((s) => s.layer !== "fore");
  const frontFlakeSeeds = allFlakeSeeds.filter((s) => s.layer === "fore");

  const backFlakeGeo = new PlaneGeometry(1, 1);
  const frontFlakeGeo = new PlaneGeometry(1, 1);
  const backFlakes = buildFlakeLayer(backFlakeSeeds, backFlakeGeo);
  const frontFlakes = buildFlakeLayer(frontFlakeSeeds, frontFlakeGeo);
  backScene.add(backFlakes.mesh);
  frontScene.add(frontFlakes.mesh);

  // 5. Braided gossamer frost wind ribbon trailing the cursor (exact Sakura fluid feel)
  const windRibbon = createFrostWindRibbon(28);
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
    const sharp = fitSharp(r.width, r.height, { most: isSmall ? 1.5 : 2 });
    backRenderer.setPixelRatio(sharp);
    backRenderer.setSize(r.width, r.height, false);
    // What floats right in front of us is out of focus anyway: a quarter of the dots shows the same.
    frontRenderer.setPixelRatio(Math.min(1, sharp));
    frontRenderer.setSize(r.width, r.height, false);
    motes.mat.uniforms.uPixelRatio!.value = sharp;
    tree?.place();
  };
  // The cherry tree stands in front of all this, in the same canvas.
  const tree = await plantCherry(backRenderer, host, treeBox, "winter", { small: window.innerWidth < 768 || modest() });
  // A canvas is empty from the moment it gets a new size, so that waits until the next picture is about to be drawn.
  let stale = false;
  const sizeWatch = new ResizeObserver(() => { stale = true; });
  sizeWatch.observe(host);
  resize();

  let isDark = 0;
  const syncTheme = () => {
    isDark = document.documentElement.classList.contains("dark") ? 1 : 0;
    skyMat.uniforms.uDark!.value = isDark;
    motes.mat.uniforms.uDark!.value = isDark;
    backPetals.mat.uniforms.uDark!.value = isDark;
    frontPetals.mat.uniforms.uDark!.value = isDark;
    backFlakes.mat.uniforms.uDark!.value = isDark;
    frontFlakes.mat.uniforms.uDark!.value = isDark;
    windRibbon.mat.uniforms.uDark!.value = isDark;
    tree.dark(isDark === 1);
  };
  syncTheme();
  const themeWatch = new MutationObserver(syncTheme);
  themeWatch.observe(document.documentElement, { attributeFilter: ["class"] });

  // Exact Sakura fluid cursor wind system: smooth world-space wind impulses + damped 28-segment ribbon + camera parallax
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
      dummy.scale.setScalar(pose.scale * 0.94);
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

  const updateFlakeLayer = (rig: FlakeLayerRig, dt: number, t: number, p: number, breeze: number, aspectScaleX: number) => {
    const arr = rig.metaAttr.array as Float32Array;
    const isFore = rig === frontFlakes;

    for (let i = 0; i < rig.seeds.length; i++) {
      const s = rig.seeds[i]!;
      const wake = rig.wakes[i]!;

      const gust = 1 + breeze * 1.15 + p * 0.45;
      const rawY = s.y0 - t * s.fallSpeed * (1 + p * 0.35) - p * 2.2;
      const y = ((((rawY + 6.0) % 12.0) + 12.0) % 12.0) - 6.0;
      const rawX = s.x0 + t * s.driftX * gust + Math.sin(t * s.swayFreq + s.phase) * s.swayAmp + p * 2.4;
      const x = (((((rawX + 9.2) % 18.4) + 18.4) % 18.4) - 9.2) * aspectScaleX;

      stepPetalWake(wake, x, y, s.z, windNodes, dt);

      dummy.position.set(x + wake.ox, y + wake.oy, s.z + wake.oz);
      dummy.rotation.set(
        Math.sin(t * 0.6 + s.phase) * 0.35 + wake.spin * 0.45,
        Math.cos(t * 0.5 + s.phase) * 0.35 + wake.spin * 0.35,
        t * s.spinSpeed + s.phase + wake.spin * 0.9,
      );
      dummy.scale.setScalar(s.size);
      dummy.updateMatrix();
      rig.mesh.setMatrixAt(i, dummy.matrix);

      const blur = isFore ? MathUtils.clamp((s.z + wake.oz - 2.0) / 2.2, 0.25, 0.92) : s.layer === "far" ? 0.22 : 0.04;
      const edgeFade = 1 - MathUtils.smoothstep(Math.abs(y), 4.7, 6);
      arr[i * 4] = s.alpha * edgeFade;
      arr[i * 4 + 1] = blur;
    }

    rig.mesh.instanceMatrix.needsUpdate = true;
    rig.metaAttr.needsUpdate = true;
    rig.mat.uniforms.uTime!.value = t;
  };

  let resting = false;
  const pace = keepPace({
    share: () => { stale = true; },
    plain: tree.plain,
    rest: () => { resting = true; cancelAnimationFrame(frame); onLost(); },
  });
  let frame = 0, last = 0, time = 0, smoothP = view.progress, smoothBreeze = view.breeze, shown = false, visible = true;

  const draw = (now: number) => {
    frame = requestAnimationFrame(draw);
    if (stale) { stale = false; resize(); }
    const took = Math.max(now - last, 0) / 1000; // The first picture can carry a time from just before `last`.
    const dt = Math.min(took, 0.05);
    last = now;
    time += dt;

    smoothP = MathUtils.damp(smoothP, MathUtils.clamp(view.progress, 0, 1), 10, dt);
    smoothBreeze = MathUtils.damp(smoothBreeze, view.breeze, 6, dt);
    smoothPtr.x = MathUtils.damp(smoothPtr.x, pointer.x, 3.5, dt);
    smoothPtr.y = MathUtils.damp(smoothPtr.y, pointer.y, 3.5, dt);

    const cam = evaluateCamera(smoothP, time, smoothPtr.x, smoothPtr.y);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.lookAt(cam.lookX, cam.lookY, cam.lookZ);

    const aspectScaleX = MathUtils.clamp(halfW / 5.7, 0.62, 1.28);

    skyMat.uniforms.uTime!.value = time;
    skyMat.uniforms.uProgress!.value = smoothP;
    motes.mat.uniforms.uTime!.value = time;
    motes.mat.uniforms.uProgress!.value = smoothP;

    updateWindRibbon(dt, time);
    updatePetalLayer(backPetals, smoothP, time, dt, cam.z, aspectScaleX);
    updatePetalLayer(frontPetals, smoothP, time, dt, cam.z, aspectScaleX);
    updateFlakeLayer(backFlakes, dt, time, smoothP, smoothBreeze, aspectScaleX);
    updateFlakeLayer(frontFlakes, dt, time, smoothP, smoothBreeze, aspectScaleX);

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
    [skyGeo, motes.geo, backPetalGeo, frontPetalGeo, backFlakeGeo, frontFlakeGeo, windRibbon.geo].forEach((g) => g.dispose());
    [skyMat, motes.mat, backPetals.mat, frontPetals.mat, backFlakes.mat, frontFlakes.mat, windRibbon.mat].forEach((m) => m.dispose());
    [texAtlasBack, texAtlasFront].forEach((t) => t.dispose());
    backPetals.mesh.dispose();
    frontPetals.mesh.dispose();
    backFlakes.mesh.dispose();
    frontFlakes.mesh.dispose();
    backRenderer.dispose();
    frontRenderer.dispose();
  };
}
