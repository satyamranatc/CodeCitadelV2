import { FRONT } from "@/lib/cherry-tree";
import { KNOTS } from "@/lib/threads";

/**
 * How the things in the opening look: gold, young cherry wood, buds, and the light on them. One soft lamp hangs at the top left,
 * as it does over the tree, and the bright page shines back from all sides. Everything throws a shadow on everything else
 * (`sun`), and a faint one on the page behind it (`wallLook`).
 *
 * Places are in dots of the page, with y going down and z coming towards us. Colours are worked out as light really adds up, and
 * turned into the colours of a screen at the very end (`film`).
 */

/** Where the lamp hangs. */
export const LAMP = [-0.44, -0.72, 0.54] as const;
const lamp = `normalize(vec3(${LAMP.join(", ")}))`, last = (KNOTS - 1).toFixed(1);

const PLACE = /* glsl */ `
  uniform vec2 uSize; uniform mat3 uSun; uniform vec3 uSunMid, uSunBig;
  vec3 lit(vec3 p) { vec3 q = uSun * (p - uSunMid) / uSunBig; return vec3(q.xy, -q.z); }
  #ifdef CAST
    vec4 put(vec3 p) { return vec4(lit(p), 1.0); }
  #else
    vec4 put(vec3 p) { return vec4(p.x / uSize.x * 2.0 - 1.0, 1.0 - p.y / uSize.y * 2.0, clamp(-p.z / 2400.0, -0.99, 0.99), 1.0); }
  #endif
`;

const LIGHT = /* glsl */ `
  uniform mat3 uSun; uniform vec3 uSunMid, uSunBig, uCore; uniform vec2 uHand; uniform highp sampler2DShadow uShade; uniform float uSoft, uDark, uWarm, uBulk, uWinter; uniform sampler2D uNoise;
  const vec3 LAMP = ${lamp};
  float grain(vec2 p) { vec2 i = floor(p), f = p - i; return textureLod(uNoise, (i + f * f * (3.0 - 2.0 * f) + 0.5) / 256.0, 0.0).r; }
  // How much of the lamp reaches this place, past all that hangs in front of it. Looked up a few times round about, as the lamp is wide.
  float sun(vec3 p, vec3 N) {
    vec3 q = uSun * (p + N * 1.6 + LAMP * 2.6 - uSunMid) / uSunBig; q = vec3(q.xy, -q.z) * 0.5 + 0.5; if (q.x < 0.0 || q.y < 0.0 || q.x > 1.0 || q.y > 1.0) return 1.0;
    float a = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) * 6.283, s = 0.0; for (int i = 0; i < TAPS; i++) { float r = sqrt((float(i) + 0.5) / float(TAPS)), t = a + float(i) * 2.4; s += texture(uShade, vec3(q.xy + vec2(cos(t), sin(t)) * r * uSoft, q.z)); } return s / float(TAPS);
  }
  vec3 film(vec3 c) { c = max(c, 0.0); c = clamp((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14), 0.0, 1.0); return pow(c, vec3(1.0 / 2.2)); }
  // What shines on a dull thing from all around: the bright page, a little less from below.
  vec3 sky(vec3 N) { vec3 day = mix(vec3(0.34, 0.30, 0.52), vec3(0.80, 0.82, 0.98), 0.5 - 0.5 * N.y) * (0.72 + 0.28 * N.z), night = mix(vec3(0.03, 0.03, 0.08), vec3(0.15, 0.15, 0.30), 0.5 - 0.5 * N.y); return mix(day, night, uDark); }
  // What a shiny thing sees of the room: a wide soft lamp, a narrow one on the right, pale walls, and the dark behind whoever looks.
  vec3 room(vec3 d, float dull) {
    float up = -d.y; vec3 c = mix(mix(vec3(0.20, 0.15, 0.17), vec3(0.95, 0.93, 1.0), smoothstep(-0.85, 0.75, up)), mix(vec3(0.02, 0.015, 0.03), vec3(0.20, 0.19, 0.34), smoothstep(-0.6, 0.9, up)), uDark);
    c *= mix(1.0, 0.22, smoothstep(0.35 - dull, 0.98 + dull * 0.5, d.z)); float box = smoothstep(0.72 - dull * 0.9, 0.92 + dull * 0.1, dot(d, LAMP)); c += vec3(1.0, 0.97, 0.92) * box * 2.3;
    c += vec3(0.92, 0.94, 1.0) * (1.0 - smoothstep(0.04, 0.17 + dull * 0.6, abs(d.x - 0.74))) * smoothstep(-0.75, 0.1, up) * 1.25; return c;
  }
  vec3 glance(vec3 f0, float c) { return f0 + (1.0 - f0) * pow(1.0 - clamp(c, 0.0, 1.0), 5.0); }
  float gloss(vec3 N, vec3 V, vec3 L, float r) { vec3 H = normalize(V + L); float a = r * r, h = max(dot(N, H), 0.0), d = h * h * (a * a - 1.0) + 1.0; return a * a / (3.1416 * d * d) * 0.25; }`;

const KNOT = /* glsl */ `
  uniform sampler2D uKnots;
  vec4 knot(float i, float k) { return texelFetch(uKnots, ivec2(int(clamp(i, 0.0, ${last})), int(k)), 0); }
  // A smooth line through the knots, and which way it goes.
  vec4 along(float f, float k, out vec3 way) {
    float i = min(floor(f), ${(KNOTS - 2).toFixed(1)}), t = f - i; vec4 a = knot(i - 1.0, k), b = knot(i, k), c = knot(i + 1.0, k), d = knot(i + 2.0, k), m = 2.0 * a - 5.0 * b + 4.0 * c - d, n = 3.0 * b - a - 3.0 * c + d;
    way = ((c - a) + 2.0 * m * t + 3.0 * n * t * t).xyz; float l = length(way); way = l > 0.001 ? way / l : vec3(0.0, 1.0, 0.0); return 0.5 * (2.0 * b + (c - a) * t + m * t * t + n * t * t * t);
  }
  // The seam of the skin lies at the back, where nobody sees it.
  void frame(vec3 way, out vec3 side, out vec3 top) { side = normalize(cross(way, abs(way.z) < 0.92 ? vec3(0.0, 0.0, 1.0) : vec3(1.0, 0.0, 0.0))); top = cross(side, way); }`;

/** The shoots. `iOwn` is ring, seed, how far the tip is from the root, and how thick. */
export const shootLook = { vertexShader: /* glsl */ `${PLACE}${KNOT}
  attribute vec2 skin; attribute float iThread; attribute vec4 iOwn; varying vec3 vN, vWay, vAt; varying vec2 vSkin; varying vec4 vOwn; varying float vWide;
  void main() {
    vec3 way, side, top; float i = skin.x; vec4 p = along(i, iThread, way); frame(way, side, top); float a = skin.y * 6.2832 - 1.5708, s = i * 0.31 + iOwn.y * 17.0;
    // It swells a little at every joint, as a twig does where a bud sits.
    float joint = pow(max(0.0, 1.0 - abs(fract(s) - 0.5) * 7.0), 2.0), wide = max(p.w, 0.0) * (1.0 + 0.26 * joint + 0.07 * sin(i * 1.7 + iOwn.y * 40.0)) * (i > ${last} - 0.01 ? 0.0 : 1.0) * smoothstep(-0.2, 2.6, i);
    vN = side * cos(a) + top * sin(a); vWay = way; vAt = p.xyz + vN * wide; vSkin = vec2(i / ${last}, skin.y); vOwn = iOwn; vWide = wide; gl_Position = put(vAt);
  }`,
fragmentShader: /* glsl */ `${LIGHT}
  uniform float uWood, uRope, uSeen; varying vec3 vN, vWay, vAt; varying vec2 vSkin; varying vec4 vOwn; varying float vWide;
  float skin(vec2 q) { return grain(vec2(q.x * 0.35, q.y * 7.0)) * 0.6 + grain(vec2(q.x * 1.3 + 9.0, q.y * 13.0)) * 0.4; }
  void main() {
    vec3 N = normalize(vN), T = normalize(vWay), B = cross(T, N), V = vec3(0.0, 0.0, 1.0); vec2 q = vec2(vSkin.x * 190.0 + vOwn.y * 200.0, vSkin.y); float fine = smoothstep(1.1, 3.2, vWide);
    // Fine fibres along it, and the pale short lines across that every cherry twig has.
    float h = skin(q), hx = skin(q + vec2(0.7, 0.0)), hy = skin(q + vec2(0.0, 0.035)); N = normalize(N - (T * (hx - h) * 0.9 + B * (hy - h) * 2.3) * fine);
    float cell = q.x * 0.9 + grain(vec2(q.x * 0.5, 3.0)) * 1.4, row = floor(cell), mark = (1.0 - smoothstep(0.10, 0.34, abs(fract(cell) - 0.5))) * smoothstep(0.70, 0.84, grain(vec2(row * 7.3, vSkin.y * 6.0 + row * 1.7))) * fine;
    float age = clamp(1.0 - vSkin.x * 0.9 + uRope * 0.35, 0.0, 1.0), blotch = grain(vec2(q.x * 0.09, vOwn.y * 90.0));
    // Young wood: rosy and pale at the tip, violet and darker towards the root.
    vec3 tip = mix(vec3(0.60, 0.38, 0.56), vec3(0.50, 0.55, 0.78), uWinter), mid = mix(vec3(0.33, 0.25, 0.50), vec3(0.28, 0.33, 0.58), uWinter), old = mix(vec3(0.135, 0.10, 0.27), vec3(0.13, 0.17, 0.34), uWinter);
    vec3 skinny = mix(tip, mid, smoothstep(0.0, 0.5, age)); skinny = mix(skinny, old, smoothstep(0.45, 1.25, age + (vOwn.y - 0.5) * 0.5 + (blotch - 0.5) * 0.5)); skinny *= (0.42 + 1.02 * h) * mix(0.62, 1.16, fract(vOwn.y * 7.31)); skinny = mix(skinny, skinny * vec3(1.12, 0.90, 0.86), fract(vOwn.y * 13.7) * 0.8 * (1.0 - uWinter)); skinny = mix(skinny, vec3(0.74, 0.68, 0.84), mark * 0.30); skinny = mix(skinny, skinny * vec3(0.55, 0.5, 0.7), uDark * 0.25);
    // Between its neighbours less light comes through. Deep inside a bundle there is hardly any.
    float shut = mix(1.0, mix(0.30, 1.0, smoothstep(0.1, 0.95, vOwn.x)), uRope), d = dot(N, LAMP), s = sun(vAt, N), wrap = clamp((d + 0.22) / 1.22, 0.0, 1.0);
    vec3 c = skinny * (sky(N) * shut * 0.95 + vec3(1.0, 0.965, 0.90) * mix(2.9, 1.9, uDark) * wrap * wrap * s);
    c += skinny * vec3(1.0, 0.42, 0.55) * pow(clamp(1.0 - abs(N.z), 0.0, 1.0), 2.0) * (1.0 - age) * 0.5 * s; // A thin tip lets some light through.
    // Smooth young bark has a dull shine that runs along it.
    vec3 H = normalize(LAMP + V); float across = dot(T, H); c += vec3(1.0, 0.98, 0.96) * pow(max(1.0 - across * across, 0.0), 34.0) * max(d, 0.0) * s * 0.13 * (0.3 + 1.2 * h) + vec3(0.8, 0.82, 1.0) * pow(1.0 - clamp(N.z, 0.0, 1.0), 3.0) * 0.10 * shut;
    // The light inside the open block falls on what is near it.
    vec3 to = uCore - vAt; float l = length(to), near = uWarm / (1.0 + pow(l / uBulk, 2.0) * 2.2); c += skinny * vec3(1.0, 0.60, 0.22) * near * 5.0 * (0.35 + 0.65 * max(dot(N, to / max(l, 0.01)), 0.0));
    // Just ahead of the bark the shoots turn into the same old wood.
    vec3 seen = film(c * 0.86); float far = vSkin.x * vOwn.z, ripe = smoothstep(0.0, 1.0, (uWood * ${(1 + FRONT * 2).toFixed(2)} - far) / ${FRONT.toFixed(2)}), lightly = clamp((d + 0.35) / 1.35, 0.0, 1.0) * mix(0.55, 1.0, s);
    vec3 bark = mix(mix(vec3(0.085, 0.065, 0.23), vec3(0.11, 0.14, 0.32), uWinter), mix(vec3(0.27, 0.24, 0.53), vec3(0.32, 0.38, 0.63), uWinter), smoothstep(0.1, 0.9, h) * (0.35 + lightly * 0.75)); bark = mix(bark, mix(vec3(0.66, 0.65, 0.93), vec3(0.70, 0.79, 0.98), uWinter), smoothstep(0.42, 1.0, lightly) * (0.1 + h * 0.6));
    gl_FragColor = vec4(mix(seen, bark, ripe), uSeen);
  }` };

/** The buds: one at the tip of every shoot, in gold, and small ones along it. `iBud` is where on the shoot, which way, how big, and 1 for a tip. */
export const budLook = { vertexShader: /* glsl */ `${PLACE}${KNOT}
  attribute vec2 skin; attribute vec4 iBud; attribute float iThread; uniform float uSwell; varying vec3 vN, vAt; varying vec2 vSkin; varying float vTip, vSeed;
  void main() {
    vec3 way, side, top; vec4 p = along(iBud.x, iThread, way); frame(way, side, top); vec3 away = side * cos(iBud.y) + top * sin(iBud.y), axis = normalize(mix(away * 0.75 + way, way, iBud.w)), u, v; frame(axis, u, v);
    vec4 q = knot(iBud.x - 2.0, iThread); float there = smoothstep(1.5, 16.0, distance(p.xyz, q.xyz)) * smoothstep(0.0, 0.35, p.w) * (1.0 - smoothstep(0.55, 1.0, uSwell) * iBud.w), size = iBud.z * there * (1.0 + 0.5 * iBud.w * smoothstep(0.0, 0.5, uSwell));
    float t = skin.x, a = skin.y * 6.2832, f = 3.1416 * pow(t, 0.66), wide = sin(f) * (1.0 - 0.28 * t) * 0.46, slope = cos(f) * 0.66 * 3.1416 * pow(max(t, 0.02), -0.34) * 0.46 * (1.0 - 0.28 * t) - sin(f) * 0.13;
    vec3 round0 = u * cos(a) + v * sin(a); float L = mix(1.9, 2.5, iBud.w); vN = normalize(round0 * L - axis * slope); vAt = p.xyz + away * p.w * (1.0 - iBud.w) * 0.8 + axis * (t - 0.06) * L * size + round0 * wide * size; vSkin = skin; vTip = iBud.w; vSeed = fract(iThread * 0.618 + iBud.x * 0.37); gl_Position = put(vAt);
  }`,
fragmentShader: /* glsl */ `${LIGHT}
  uniform float uSwell, uSeen; varying vec3 vN, vAt; varying vec2 vSkin; varying float vTip, vSeed;
  void main() {
    vec3 N = normalize(vN), V = vec3(0.0, 0.0, 1.0); float t = vSkin.x, a = vSkin.y;
    // Scales that lie over each other, like the ones round a real bud.
    float turn = a * 5.0 + t * 2.2, leaf = abs(fract(turn) - 0.5) * 2.0, edge = smoothstep(0.80, 0.97, leaf + (1.0 - t) * 0.06) * (1.0 - smoothstep(0.82, 1.0, t)); N = normalize(N + cross(N, vec3(0.3, 0.2, 1.0)) * (fract(turn) - 0.5) * 0.42);
    float s = sun(vAt, N), d = dot(N, LAMP), cup = 1.0 - smoothstep(0.14, 0.30, t + 0.05 * sin(a * 31.4)); vec3 f0 = vec3(1.0, 0.54, 0.10), R = reflect(-V, N);
    vec3 gold = room(R, 0.30) * glance(f0, N.z) * mix(0.42, 1.0, s) + f0 * gloss(N, V, LAMP, 0.42) * max(d, 0.0) * s * 3.0; gold = gold * 1.35 + f0 * 0.12; gold *= 1.0 - edge * 0.55;
    vec3 rose = mix(vec3(0.62, 0.30, 0.66), vec3(0.62, 0.68, 0.92), uWinter), petal = rose * (sky(N) + vec3(1.0, 0.96, 0.9) * 2.4 * clamp((d + 0.35) / 1.35, 0.0, 1.0) * mix(0.35, 1.0, s)) * (1.0 - edge * 0.35);
    vec3 husk = mix(vec3(0.12, 0.07, 0.20), vec3(0.16, 0.19, 0.34), uWinter), wood = husk * (sky(N) + vec3(2.4) * max(d, 0.0) * s) + gloss(N, V, LAMP, 0.45) * max(d, 0.0) * s * 0.25;
    vec3 c = mix(mix(gold, petal, smoothstep(0.02, 0.4, uSwell)), wood, cup); c = mix(mix(wood * 1.5, petal * 0.8, smoothstep(0.35, 0.95, t)), c, vTip); vec3 to = uCore - vAt; float l = length(to); c += vec3(1.0, 0.55, 0.16) * uWarm / (1.0 + pow(l / uBulk, 2.0) * 2.2) * 0.9 * max(0.0, dot(N, to / max(l, 0.01)) * 0.7 + 0.3);
    gl_FragColor = vec4(film(c * 0.9), uSeen);
  }` };

/** The small blocks. `corner` is the corner each dot belongs to, and how round that corner is can change while it is drawn. */
export const goldLook = { vertexShader: /* glsl */ `${PLACE}
  attribute vec3 corner, iCell; uniform float uRound; varying vec3 vN, vAt, vFace, vRest; varying float vInner;
  void main() {
    vec3 n = normal, p = corner * (0.5 - uRound) + n * uRound; vFace = n; vRest = iCell + p; mat3 turn = mat3(instanceMatrix); vN = normalize(turn * n); vAt = (instanceMatrix * vec4(p, 1.0)).xyz;
    // How much this spot looks at a neighbour instead of out into the room.
    vec3 w = step(0.5, 1.0 - iCell * sign(n)) * n * n; vInner = w.x + w.y + w.z; gl_Position = put(vAt);
  }`,
fragmentShader: /* glsl */ `${LIGHT}
  uniform float uFlat, uAjar, uFar; uniform vec3 uGold; varying vec3 vN, vAt, vFace, vRest; varying float vInner;
  void main() {
    vec3 N = normalize(vN), V = normalize(vec3(uCore.xy + uHand * uBulk * 1.6, uFar) - vAt), A = abs(vFace), T = normalize(dFdx(vAt) * 0.7 + dFdy(vAt) * 0.3 + 0.0001);
    // Rolled and polished by hand: fine lines one way, a few soft dents, and a cloudy spot here and there.
    vec2 q = A.y > max(A.x, A.z) ? vRest.xz : A.x > A.z ? vRest.zy : vRest.xy; q += 7.0; vec2 k = q * vec2(3.0, 150.0); float line = grain(k) - 0.5, dent = grain(q * 2.3 + 3.0) - 0.5, cloud = grain(q * 1.1) * 0.65 + grain(q * 4.7) * 0.35;
    float near = 1.0 - smoothstep(0.5, 1.6, length(fwidth(k))); N = normalize(N + T * (line * 0.050 * near + dent * 0.10) + normalize(cross(N, T)) * (grain(q * 2.1 + 40.0) - 0.5) * 0.10);
    float dull = 0.10 + 0.16 * cloud, s = sun(vAt, N), d = dot(N, LAMP), face = clamp(dot(N, V), 0.0, 1.0); vec3 f0 = mix(vec3(1.0, 0.56, 0.105), vec3(1.0, 0.47, 0.06), cloud), R = reflect(-V, N);
    // What lies close to a neighbour is dark while the block is shut; gold that sees other gold gets deeper and warmer.
    float shut = mix(1.0, 0.16, smoothstep(0.06, 0.55, vInner) * (1.0 - smoothstep(0.0, 0.35, uAjar))); vec3 see = room(R, dull) * 1.18; vec3 c = see * mix(f0, glance(f0, face), 0.35) * mix(0.50, 1.0, s) * mix(vec3(1.0), f0 * 0.9 + 0.1, vInner * 0.6) * shut;
    c += f0 * gloss(N, V, LAMP, 0.30) * max(d, 0.0) * s * 2.6 * shut; c += f0 * f0 * 0.16; c *= vec3(1.14, 0.95, 0.72);
    vec3 to = uCore - vAt; float l = length(to); to /= max(l, 0.01); float fall = uWarm / (1.0 + pow(l / uBulk, 2.0) * 1.6); c += f0 * vec3(1.0, 0.72, 0.36) * fall * (1.5 * max(dot(N, to), 0.0) + 5.0 * pow(max(dot(R, to), 0.0), 9.0));
    gl_FragColor = vec4(mix(film(c * 0.92), uGold, uFlat), 1.0);
  }` };

/** For the picture the lamp sees: only how far away things are, and that there is something at all. */
export const castLook = { fragmentShader: "void main() { gl_FragColor = vec4(1.0); }" };

/** The shadow on the page behind: soft, as the page is a good way off. */
export const wallLook = { vertexShader: /* glsl */ `uniform vec2 uSize; uniform mat3 uSun; uniform vec3 uSunMid, uSunBig; uniform float uWall; varying vec2 vQ, vUv; void main() { vUv = position.xy * 0.5 + 0.5; vec3 p = vec3(vUv.x * uSize.x, (1.0 - vUv.y) * uSize.y, -uWall), q = uSun * (p - uSunMid) / uSunBig; vQ = q.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.995, 1.0); }`,
fragmentShader: /* glsl */ `uniform sampler2D uBlur; uniform float uThere; varying vec2 vQ, vUv; void main() { vec2 e = smoothstep(0.0, 0.06, vQ) * (1.0 - smoothstep(0.94, 1.0, vQ)); float a = texture2D(uBlur, vQ).r * e.x * e.y * uThere * smoothstep(0.0, 0.12, vUv.y); gl_FragColor = vec4(mix(vec3(0.50, 0.45, 0.82), vec3(0.33, 0.27, 0.60), a), a * 0.19); }` };
export const blurLook = { vertexShader: "varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }",
fragmentShader: /* glsl */ `uniform sampler2D uFrom; uniform vec2 uStep; uniform float uDeep; varying vec2 vUv; void main() { float s = 0.0, w = 0.0; for (int i = -7; i <= 7; i++) { float x = float(i), k = exp(-x * x / 26.0); s += textureLod(uFrom, vUv + uStep * x, uDeep).r * k; w += k; } gl_FragColor = vec4(s / w, 0.0, 0.0, 1.0); }` };

/** The light in the middle of the open block. */
export const coreLook = { vertexShader: /* glsl */ `${PLACE} uniform vec3 uCore; uniform float uWide; varying vec2 vUv; void main() { vUv = position.xy; gl_Position = put(vec3(uCore.xy, -60.0) + vec3(position.xy * uWide, 0.0)); }`,
fragmentShader: /* glsl */ `uniform float uGlow; varying vec2 vUv; void main() { float d = length(vUv); if (d > 1.0) discard; float a = pow(1.0 - d, 3.0) * 0.5 + pow(max(0.0, 1.0 - d * 3.2), 2.0) * 0.8; gl_FragColor = vec4(mix(vec3(1.0, 0.74, 0.36), vec3(1.0, 0.95, 0.84), pow(max(0.0, 1.0 - d * 2.6), 1.5)), clamp(a * uGlow, 0.0, 1.0)); }` };
