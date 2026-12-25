import { MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector2 } from "three";
import type { Stage } from "./aethria-reach";

export const WORLDS = [["Deep space", "Stars, dust and a planet with rings"], ["Under the sea", "Light from above, and bubbles"], ["Evening in the hills", "Seven ranges behind each other"]] as const;
/**
 * A hole in the air, with another world behind it. It is drawn by one small program on the graphics chip, so nothing has to be loaded.
 * What is behind moves with the person's head, and that makes it deep.
 */
export function makePortal(stage: Stage) {
  const uniforms = { uSize: { value: new Vector2(1, 1) }, uAt: { value: new Vector2() }, uR: { value: 0 }, uWhole: { value: 0 }, uTime: { value: 0 }, uLook: { value: new Vector2() }, uWorld: { value: 0 } };
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms, vertexShader: "varying vec2 vAt; void main() { vAt = position.xy + 0.5; gl_Position = vec4(position.xy * 2.0, 0.9997, 1.0); }",
    fragmentShader: `precision highp float; uniform vec2 uSize, uAt, uLook; uniform float uR, uWhole, uTime, uWorld; varying vec2 vAt;
      float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float noise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      float cloud(vec2 p) { return noise(p) * 0.55 + noise(p * 2.1 + 3.0) * 0.28 + noise(p * 4.3 + 7.0) * 0.17; }
      vec3 space(vec2 p) {
        vec3 c = mix(vec3(0.02, 0.02, 0.09), vec3(0.09, 0.05, 0.22), p.y * 0.5 + 0.5); float n = cloud(p * 1.6 + uLook * 0.3 + uTime * 0.01); c += vec3(0.42, 0.24, 0.95) * pow(n, 3.0) * 1.1 + vec3(0.1, 0.5, 0.9) * pow(cloud(p * 1.3 - uLook * 0.2 + 9.0), 4.0) * 1.3;
        for (int i = 1; i < 4; i++) { float f = float(i); vec2 q = p * (7.0 + f * 6.0) + uLook * f * 1.4 + f * 13.0, id = floor(q), g = fract(q) - 0.5; float h = hash(id); vec2 o = (vec2(hash(id + 3.1), hash(id + 7.7)) - 0.5) * 0.7; c += step(0.82, h) * smoothstep(0.09, 0.0, length(g - o)) * (0.55 + 0.45 * sin(uTime * (1.0 + h * 3.0) + h * 40.0)) * mix(vec3(0.7, 0.85, 1.0), vec3(1.0, 0.86, 0.6), hash(id + 1.0)); }
        vec2 w = p - vec2(0.62, 0.42) + uLook * 0.28; float d = length(w), r = 0.24; float ring = length(w * mat2(0.94, 0.34, -0.34, 0.94) * vec2(1.0, 3.6)); vec3 rc = vec3(0.95, 0.82, 0.62) * smoothstep(0.018, 0.0, abs(ring - 0.42) - 0.05) * 0.8; if (w.y * 0.94 + w.x * 0.34 > 0.0 || d > r) c = mix(c, rc, step(0.01, rc.r) * 0.75);
        if (d < r) { float light = clamp(dot(normalize(vec3(w / r, sqrt(1.0 - d * d / (r * r)))), normalize(vec3(-0.6, 0.6, 0.6))), 0.0, 1.0); vec3 pl = mix(vec3(0.93, 0.62, 0.4), vec3(0.98, 0.86, 0.66), noise(vec2(w.y * 22.0 + noise(w * 9.0), 1.0))) * (0.12 + light); c = mix(pl, c, smoothstep(r - 0.006, r, d)); if (w.y * 0.94 + w.x * 0.34 < 0.0) c = mix(c, rc, step(0.01, rc.r) * 0.85); } return c;
      }
      vec3 sea(vec2 p) {
        vec3 c = mix(vec3(0.0, 0.1, 0.24), vec3(0.1, 0.62, 0.78), smoothstep(-1.1, 1.1, p.y)); vec2 q = p + uLook * 0.25; float a = atan(q.x + 0.25, 2.2 - q.y); float ray = noise(vec2(a * 13.0 + uTime * 0.12, uTime * 0.16)) * noise(vec2(a * 27.0 - uTime * 0.2, 3.0)); c += vec3(0.5, 0.85, 0.8) * ray * smoothstep(-1.0, 1.0, p.y) * 0.9;
        for (int i = 0; i < 4; i++) { float f = float(i); vec2 b = p * (2.6 + f * 1.3) + uLook * (0.4 + f * 0.4) + vec2(sin(uTime * 0.6 + f) * 0.1, -uTime * (0.18 + f * 0.07)) + f * 5.0, id = floor(b), g = fract(b) - 0.5; float h = hash(id), s = 0.05 + h * 0.1, d = length(g - (vec2(hash(id + 2.0), hash(id + 5.0)) - 0.5) * 0.5); c += step(0.72, h) * (smoothstep(0.02, 0.0, abs(d - s)) * 0.45 + smoothstep(s, 0.0, d) * 0.1) * vec3(0.8, 1.0, 1.0); }
        for (int i = 0; i < 3; i++) { float f = float(i), y = -0.62 - f * 0.17 + 0.1 * noise(vec2((p.x + uLook.x * (0.2 + f * 0.2)) * (2.0 + f) + f * 9.0, 1.0)); float weed = max(0.0, noise(vec2((p.x + uLook.x * (0.2 + f * 0.2) + sin(uTime * 0.8 + p.y * 3.0 + f) * 0.03 * (p.y + 1.0)) * (15.0 + f * 4.0), f)) - 0.56) * 1.5; c = mix(c, mix(vec3(0.02, 0.26, 0.36), vec3(0.0, 0.1, 0.2), f * 0.5), smoothstep(0.012, 0.0, p.y - y - weed)); } return c;
      }
      vec3 hills(vec2 p) {
        vec3 c = mix(vec3(1.0, 0.72, 0.46), vec3(0.34, 0.4, 0.74), smoothstep(-0.35, 1.0, p.y)); vec2 s = p - vec2(-0.42, 0.14) + uLook * 0.06; float d = length(s); c += vec3(1.0, 0.72, 0.4) * exp(-d * 3.2) * 0.7; c = mix(c, vec3(1.0, 0.95, 0.8), smoothstep(0.125, 0.115, d)); c = mix(c, vec3(1.0, 0.84, 0.76), smoothstep(0.5, 0.85, cloud(p * vec2(1.5, 5.0) + vec2(uTime * 0.015, 0.0) + uLook * 0.1)) * 0.5);
        for (int i = 0; i < 7; i++) { float f = float(i), x = (p.x + uLook.x * (0.08 + f * 0.09)) * (1.1 + f * 0.24) + f * 7.3, y = 0.16 - f * 0.17 + (noise(vec2(x * 1.6, f)) - 0.5) * 0.42 + (noise(vec2(x * 6.0, f + 4.0)) - 0.5) * 0.07 - uLook.y * (0.03 + f * 0.02); vec3 hill = mix(vec3(0.72, 0.56, 0.68), vec3(0.09, 0.1, 0.24), f / 6.0); c = mix(c, hill, smoothstep(0.006, -0.006, p.y - y)); } return c;
      }
      void main() {
        vec2 px = vec2(vAt.x, 1.0 - vAt.y) * uSize; float s = min(uSize.x, uSize.y), d = length(px - uAt), a = atan(px.y - uAt.y, px.x - uAt.x), wob = (noise(vec2(a * 2.0 + 9.0, uTime * 1.4)) - 0.5) * 7.0 * (1.0 - uWhole), edge = d - uR + wob;
        if (edge > 34.0) discard; vec2 p = (px - uSize * 0.5) / s * 2.0; p.y = -p.y; vec3 c = uWorld < 0.5 ? space(p) : uWorld < 1.5 ? sea(p) : hills(p);
        float inside = smoothstep(1.5, -1.5, edge), rim = exp(-abs(edge) * 0.16) * (1.0 - uWhole), glow = exp(-max(0.0, edge) * 0.1) * (1.0 - uWhole) * step(0.5, uR); float shine = 0.7 + 0.3 * sin(a * 3.0 - uTime * 3.0);
        c = mix(c, mix(vec3(0.45, 0.4, 1.0), vec3(0.75, 0.94, 1.0), shine), rim * 0.95) ; c *= 1.0 - 0.35 * smoothstep(-46.0, 0.0, edge) * (1.0 - uWhole) * (1.0 - rim); gl_FragColor = vec4(c, max(inside, glow * 0.75 * shine));
      }`,
  }), quad = new Mesh(new PlaneGeometry(1, 1), mat); quad.frustumCulled = false; quad.renderOrder = -60; quad.visible = false; stage.scene.add(quad);
  let to = 0, whole = false, open = false, time = 0; const look = new Vector2();
  const stop = stage.every((dt) => {
    if (!quad.visible) return; time += dt; const { w, h } = stage.glass(), all = Math.hypot(w, h) * 1.1; uniforms.uSize.value.set(w, h); uniforms.uTime.value = time; uniforms.uR.value = MathUtils.damp(uniforms.uR.value, whole ? all : to, whole ? 3.4 : 7, dt); uniforms.uWhole.value = MathUtils.clamp((uniforms.uR.value - Math.max(w, h) * 0.6) / (Math.max(w, h) * 0.4), 0, 1); uniforms.uLook.value.lerp(look, 1 - Math.exp(-5 * dt));
    if (open && !whole && uniforms.uR.value > 20 && Math.random() < dt * 60) { const a = Math.random() * Math.PI * 2, p = stage.place(uniforms.uAt.value.x + Math.cos(a) * uniforms.uR.value, uniforms.uAt.value.y + Math.sin(a) * uniforms.uR.value, stage.depth(), quad.position); stage.grain(p.x, p.y, p.z, Math.cos(a + 1.4) * 0.3, -Math.sin(a + 1.4) * 0.3, 0, 0.045, 0.8); quad.position.set(0, 0, 0); }
    if (!open && uniforms.uR.value < 2) quad.visible = false;
  });
  return {
    /** Where the circle was drawn, in pixels. */ open(x: number, y: number, r: number) { uniforms.uAt.value.set(x, y); if (!open) uniforms.uR.value = 1; to = r; open = true; whole = false; quad.visible = true; stage.chime("arrive"); stage.buzz(20); }, isOpen: () => open,
    world(n: number) { uniforms.uWorld.value = n; stage.chime("star"); }, /** Through it, or back out. */ enter(v: boolean) { if (open) { whole = v; stage.chime(v ? "gold" : "poof"); } }, isIn: () => whole,
    /** Where the head is, from -1 to 1. */ look(x: number, y: number) { look.set(x, y); }, close() { open = false; whole = false; to = 0; stage.chime("poof"); }, dispose() { stop(); stage.scene.remove(quad); quad.geometry.dispose(); mat.dispose(); },
  };
}
export type Portal = ReturnType<typeof makePortal>;
