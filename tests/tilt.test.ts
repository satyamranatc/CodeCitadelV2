import { describe, expect, it } from "vitest";
import { lean, settle } from "@/lib/tilt";

const usual = { beta: 45, gamma: 0 };
describe("tilting a phone", () => {
  it("is nothing while it is held as usual", () => expect(lean(usual, usual)).toEqual({ x: 0, y: 0 }));
  it("goes the way it leans, and no further than one", () => { expect(lean({ beta: 45, gamma: 12 }, usual).x).toBeCloseTo(0.5); expect(lean({ beta: 45, gamma: 80 }, usual).x).toBe(1); });
  it("follows the screen when it is turned on its side", () => { expect(lean({ beta: 57, gamma: 0 }, usual, 90).x).toBeCloseTo(0.5); expect(lean({ beta: 57, gamma: 0 }, usual, 270).x).toBeCloseTo(-0.5); });
  it("gets used to a new way of holding it", () => { let u = usual; for (let i = 0; i < 600; i++) u = settle(u, { beta: 20, gamma: 10 }); expect(u.beta).toBeCloseTo(20, 0); expect(u.gamma).toBeCloseTo(10, 0); });
  it("starts again when the angles wrap round", () => expect(settle({ beta: 10, gamma: 85 }, { beta: 10, gamma: -85 })).toEqual({ beta: 10, gamma: -85 }));
});
