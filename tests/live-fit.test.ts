import { expect, test } from "vitest";
import { cameraPlan, canStretch, CORNER, fit, moveSpot, nearlyFits, PLAIN, readTaste, screenPlan, spotAt } from "@/lib/live-fit";

test("pictures keep their shape and fit on every screen", () => {
  for (const [w, h] of [[1470, 700], [1920, 900], [1366, 560], [820, 1000], [390, 560], [844, 250], [360, 480]] as const) for (let n = 1; n <= 9; n++) {
    const f = fit(n, w, h), rows = Math.ceil(n / f.columns);
    expect(f.columns * f.width + (f.columns - 1) * 8).toBeLessThanOrEqual(w); expect(rows * f.height + (rows - 1) * 8).toBeLessThanOrEqual(h);
    expect(Math.abs(f.width / f.height - 16 / 9)).toBeLessThan(0.05);
  }
});
test("two faces sit side by side on a laptop and one over the other on a phone", () => {
  expect(fit(2, 1470, 700).columns).toBe(2); expect(fit(2, 390, 600).columns).toBe(1); expect(fit(0, 0, 0).width).toBe(0);
});
test("code is sent sharp, films smooth, and light always costs less", () => {
  const code = screenPlan(PLAIN), film = screenPlan({ light: false, moving: true });
  expect(code.height).toBeGreaterThan(film.height); expect(film.fps).toBeGreaterThan(code.fps);
  for (const moving of [true, false]) { const full = screenPlan({ light: false, moving }), light = screenPlan({ light: true, moving }); expect(light.bitrate).toBeLessThan(full.bitrate); expect(light.width * light.height * light.fps).toBeLessThan(full.width * full.height * full.fps); }
  expect(cameraPlan(false, false).height).toBeLessThan(cameraPlan(true, false).height);
});
test("a saved choice that makes no sense is ignored", () => {
  for (const x of [null, "", "{", "3", "null", '{"light":"yes","mic":7}']) expect(readTaste(x)).toEqual(PLAIN);
  expect(readTaste('{"light":true,"mic":"abc"}')).toEqual({ ...PLAIN, light: true, mic: "abc" });
});
test("the teacher's circle stays inside the screen however it is moved, sized or turned", () => {
  for (const [w, h] of [[1200, 700], [390, 240], [700, 320]] as const) {
    let s = CORNER;
    for (const by of [{ left: -5000 }, { top: 9000 }, { grow: 4000 }, { grow: -9000 }, { left: 37, top: -12 }, { left: NaN }]) { s = moveSpot(s, w, h, by); for (const [a, b] of [[w, h], [h, w]] as const) { const at = spotAt(s, a, b); expect(at.left).toBeGreaterThanOrEqual(0); expect(at.left + at.side).toBeLessThanOrEqual(a); expect(at.top + at.side).toBeLessThanOrEqual(b); expect(at.side).toBeGreaterThanOrEqual(84); } }
  }
  const from = spotAt(CORNER, 1200, 700), to = spotAt(moveSpot(CORNER, 1200, 700, { left: -300, top: -100 }), 1200, 700);
  expect(Math.abs(from.left - 300 - to.left)).toBeLessThanOrEqual(1); expect(Math.abs(from.top - 100 - to.top)).toBeLessThanOrEqual(1);
});

test("a MacBook's screen may be stretched to fill, a phone held upright may not", () => {
  expect(canStretch(1.6, 1470 / 830)).toBe(true); expect(canStretch(16 / 9, 16 / 9)).toBe(true); expect(canStretch(1.6, 390 / 700)).toBe(false); expect(canStretch(0, 1.6)).toBe(false); expect(canStretch(1.6, 0)).toBe(false);
});
test("the sound for messages is on until someone turns it off", () => { expect(readTaste(null).ping).toBe(true); expect(readTaste('{"ping":false}').ping).toBe(false); });
test("Aethria's voice is on until someone turns it off, also for those who chose their settings before she had one", () => { expect(readTaste('{"ping":false,"mic":"abc"}').aloud).toBe(true); expect(readTaste('{"aloud":false}').aloud).toBe(false); });

test("a shared screen is only stretched by itself when nobody could see it", () => {
  expect(nearlyFits(1.78, 1.76)).toBe(true);
  expect(nearlyFits(1.6, 1.78)).toBe(false);
  expect(nearlyFits(0, 1.78)).toBe(false);
});
