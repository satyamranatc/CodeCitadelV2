import { MathUtils, Mesh, PlaneGeometry, ShaderMaterial, Vector2, Vector4, type Texture } from "three";
import { clamp } from "@/lib/aethria-shape";
import type { Dot } from "@/lib/sight";
import { classroom, PERSON_LEAST, PERSON_MOST, PERSON_SHAPE, settle, type Classroom, type Placed } from "@/lib/classroom";
import type { Spot, Stage, Thing } from "./aethria-reach";

/**
 * The person in front of the camera, as a thing in the room. While the board is up they are cut out of their picture and stand beside it,
 * and they can be dragged to any corner, thrown there, and made larger or smaller. Nothing of it leaves the device.
 */
export function makePerson(stage: Stage, film: Texture, moved: (c: Classroom | null) => void) {
  const uniforms = { uFilm: { value: film }, uMan: stage.far.uMan, uBox: { value: new Vector4(0, 0, 1, 1) }, uCrop: { value: new Vector4(0.5, 0.5, 1, 1) }, uFlip: { value: -1 }, uCut: { value: 0 }, uRound: { value: 0 }, uSize: { value: new Vector2(1, 1) }, uShow: { value: 1 }, uGlow: { value: 0 } };
  const mat = new ShaderMaterial({
    transparent: true, depthWrite: false, toneMapped: false, uniforms,
    // It lies behind everything else in the room, wherever that is.
    vertexShader: "uniform vec4 uBox; varying vec2 vAt; void main() { vAt = position.xy + 0.5; gl_Position = vec4(uBox.xy + position.xy * uBox.zw * 2.0, 0.9996, 1.0); }",
    fragmentShader: `uniform sampler2D uFilm, uMan; uniform vec4 uCrop; uniform vec2 uSize; uniform float uFlip, uCut, uRound, uShow, uGlow; varying vec2 vAt;
      void main() {
        vec2 q = vec2((vAt.x - 0.5) * uFlip, vAt.y - 0.5) * uCrop.zw + uCrop.xy; vec3 c = texture2D(uFilm, q).rgb; vec2 p = abs(vAt - 0.5) * uSize - uSize * 0.5 + uRound; float edge = length(max(p, 0.0)) + min(max(p.x, p.y), 0.0) - uRound, card = 1.0 - smoothstep(-1.0, 1.0, edge);
        // Their outline is soft, with a thin light line around it, so that the cut looks meant.
        float m = texture2D(uMan, vec2(q.x, 1.0 - q.y)).r, man = smoothstep(0.38, 0.72, m), line = smoothstep(0.1, 0.4, m) * (1.0 - man); float fade = smoothstep(0.0, 0.05, vAt.x) * smoothstep(1.0, 0.95, vAt.x);
        vec4 cut = vec4(mix(vec3(0.51, 0.49, 1.0), c, man), max(man, line * 0.5) * fade * card), whole = vec4(c, card); vec4 o = mix(whole, cut, uCut); o.rgb += uGlow * 0.08; gl_FragColor = vec4(o.rgb, o.a * uShow);
      }`,
  }), quad = new Mesh(new PlaneGeometry(1, 1), mat); quad.frustumCulled = false; quad.renderOrder = -50; quad.visible = false; stage.scene.add(quad);

  let world = false; let on = false, open = 0, mine: Placed | null = null, focus = 0.5, focusTo = 0.5, outline = 0, held: { dx: number; dy: number; apart?: number; tall?: number } | null = null, told = "", glow = 0; const now: Placed = { x: 0.5, y: 0.5, tall: 1 };
  let edge = { head: 12, foot: 92 }; const place = (): Classroom => { const { w, h } = stage.glass(); return classroom(w, h, mine, { ...edge, alone: !stage.video.videoWidth }); };
  const tell = () => { const c = place(), key = JSON.stringify(c); if (key !== told) { told = key; moved(c); } };
  const inside = (p: Spot) => { const { w, h } = stage.glass(), ph = now.tall * h; return Math.abs(p.x - now.x * w) < (ph * PERSON_SHAPE) / 2 && Math.abs(p.y - now.y * h) < ph / 2; };
  const grow = (tall: number) => { mine = { ...(mine ?? place().person), tall: clamp(tall, PERSON_LEAST, PERSON_MOST) }; };
  const thing: Thing = {
    rank: 3, near: (g) => (on && open > 0.9 && quad.visible && inside(g) ? 6 : null),
    take(g) { const { w, h } = stage.glass(), p = place().person; mine = { ...p }; held = { dx: p.x - g.x / w, dy: p.y - g.y / h }; stage.chime("held"); stage.buzz(8); },
    move(g) { if (!held || !mine) return; const { w, h } = stage.glass(); held.apart = undefined; mine = { ...mine, x: clamp(g.x / w + held.dx, 0.04, 0.96), y: clamp(g.y / h + held.dy, 0.04, 0.96) }; },
    two(a, b) { if (!held || !mine) return; const { w, h } = stage.glass(), apart = Math.hypot(a.x - b.x, a.y - b.y); held.apart ??= apart; held.tall ??= mine.tall; mine = { x: clamp((a.x + b.x) / 2 / w, 0.04, 0.96), y: clamp((a.y + b.y) / 2 / h, 0.04, 0.96), tall: clamp((held.tall * apart) / Math.max(30, held.apart), PERSON_LEAST, PERSON_MOST) }; },
    let(_, v, lost) { if (!mine) return; const { w, h } = stage.glass(); held = null; mine = settle(mine, lost ? { x: 0, y: 0 } : v, w, h); stage.chime("mend"); tell(); }, zoom(by) { grow((mine ?? place().person).tall * Math.exp(-by * 0.0012)); tell(); },
  };
  const stop = [stage.offer(thing), stage.every((dt) => {
    open = MathUtils.damp(open, on ? 1 : 0, 7, dt); if (!on && open < 0.004 && !world) { open = 0; quad.visible = false; return; } quad.visible = stage.video.videoWidth > 0; if (!on && open < 0.004) open = 0; if (on && !quad.visible) { tell(); return; } const { w, h } = stage.glass(), to = place().person, k = held ? 24 : 9, video = stage.video, aspect = video.videoWidth / Math.max(1, video.videoHeight) || 16 / 9; if (on) tell();
    if (on) { now.x = MathUtils.damp(now.x, to.x, k, dt); now.y = MathUtils.damp(now.y, to.y, k, dt); now.tall = MathUtils.damp(now.tall, to.tall, k, dt); } else { now.x = MathUtils.damp(now.x, 0.5, 9, dt); now.y = MathUtils.damp(now.y, 0.5, 9, dt); now.tall = MathUtils.damp(now.tall, 1, 9, dt); }
    // From the whole screen to the small picture: its shape changes on the way.
    const full = w / h, shape = MathUtils.lerp(full, PERSON_SHAPE, open), ph = now.tall * h, pw = ph * shape; uniforms.uBox.value.set(now.x * 2 - 1, 1 - now.y * 2, pw / w, ph / h); uniforms.uSize.value.set(pw, ph); uniforms.uRound.value = open * Math.min(28, ph * 0.09);
    focus = MathUtils.damp(focus, focusTo, 3, dt); const cw = Math.min(1, shape / aspect), ch = Math.min(1, aspect / shape), fx = clamp(MathUtils.lerp(0.5, focus, open), cw / 2, 1 - cw / 2); uniforms.uCrop.value.set(fx, 0.5, cw, ch); uniforms.uFlip.value = stage.mirrored() ? -1 : 1;
    uniforms.uCut.value = MathUtils.damp(uniforms.uCut.value, outline > 0 && (open > 0.5 || world) ? 1 : 0, 5, dt); uniforms.uShow.value = world && !on && open < 0.5 ? uniforms.uCut.value : 1; outline -= dt; glow = MathUtils.damp(glow, held ? 1 : 0, 10, dt); uniforms.uGlow.value = glow;
  })];
  return {
    /** Beside the board, or the whole screen again. */
    show(v: boolean) { if (v && !on) { now.x = 0.5; now.y = 0.5; now.tall = 1; focus = 0.5; } on = v; held = null; if (v) { told = ""; tell(); } else { told = ""; moved(null); } },
    /** At full size, cut out of their own room, while another world is behind them. */ inWorld(v: boolean) { world = v; }, on: () => on, /** Their outline has just been seen again. Without it they are a small card. */ seen() { outline = 1.2; }, /** Where their face is, from 0 to 1 across the camera's picture. */ face(x: number) { focusTo = x; },
    /** What the page needs at the top and at the bottom, in pixels. */ edges(e: { head: number; foot: number }) { edge = e; },
    /** The next corner, for people who would rather press a button. */
    corner() { const p = place().person, { w, h } = stage.glass(), left = p.x < 0.5, top = p.y < 0.5, [x, y] = !left && !top ? [0, 1] : left && !top ? [0, 0] : left && top ? [1, 0] : [1, 1]; mine = settle({ ...p, x, y }, { x: 0, y: 0 }, w, h); tell(); }, size(k: number) { grow((mine ?? place().person).tall * k); const { w, h } = stage.glass(); mine = settle(mine!, { x: 0, y: 0 }, w, h); tell(); }, again() { mine = null; tell(); },
    /** Where a place in the camera's picture is on the screen right now, on them and not on the picture that used to fill it. */
    spot(d: Dot): Spot { const { w, h } = stage.glass(), c = uniforms.uCrop.value, s = uniforms.uSize.value, x = 0.5 + (uniforms.uFlip.value * (d.x - c.x)) / c.z, y = 0.5 + (1 - d.y - c.y) / c.w; return { x: now.x * w + (x - 0.5) * s.x, y: now.y * h - (y - 0.5) * s.y }; },
    dispose() { stop.forEach((f) => f()); stage.scene.remove(quad); quad.geometry.dispose(); mat.dispose(); },
  };
}
export type Person = ReturnType<typeof makePerson>;
