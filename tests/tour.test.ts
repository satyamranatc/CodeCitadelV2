import { existsSync, statSync } from "node:fs";
import { expect, test } from "vitest";
import { after, boxOf, pictureOf, TOUR } from "@/lib/tour";

const frames = Object.values(TOUR).flatMap((steps) => steps.flatMap((s) => s.frames));
test("every step of the tour has its pictures, small enough for a phone's data", () => {
  for (const { id, alt } of frames) for (const size of ["wide", "phone"] as const) {
    const file = `public${pictureOf(id, size)}`;
    expect(existsSync(file), file).toBe(true);
    expect(statSync(file).size, file).toBeLessThan(120_000);
    expect(alt.length, id).toBeGreaterThan(20);
  }
});
test("the arrow always points inside the picture, and at the same kind of screen on both sizes", () => {
  for (const { id } of frames) {
    const { wide, phone } = boxOf(id);
    expect(Boolean(wide), id).toBe(Boolean(phone));
    for (const b of [wide, phone]) if (b) { const [l, t, w, h] = b as [number, number, number, number]; expect(l, id).toBeGreaterThanOrEqual(0); expect(t, id).toBeGreaterThanOrEqual(0); expect(l + w, id).toBeLessThanOrEqual(100); expect(t + h, id).toBeLessThanOrEqual(100); }
  }
});
test("a tour goes through every picture once, then starts again", () => {
  for (const steps of Object.values(TOUR)) {
    let at: [number, number] = [0, 0]; const seen: string[] = [], all = steps.flatMap((s) => s.frames.map((f) => f.id));
    for (let i = 0; i < all.length; i++) { seen.push(steps[at[0]]!.frames[at[1]]!.id); at = after(steps, ...at); }
    expect(seen).toEqual(all); expect(at).toEqual([0, 0]);
  }
});
