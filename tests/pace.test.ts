import { describe, expect, it } from "vitest";
import { keepPace } from "@/lib/pace";

/** Shows pictures for so many seconds on a device that needs `cost(share, plain)` for each, and says what was done about it. */
function show(cost: (share: number, plain: boolean) => number, seconds: number, first = 1) {
  const did: (number | string)[] = []; let share = 1, plain = false, resting = false;
  const pace = keepPace({ share: (s) => { share = s; did.push(+s.toFixed(2)); }, plain: (on) => { plain = on; did.push(on ? "plain" : "rich"); }, rest: () => { resting = true; did.push("rest"); } }, first);
  for (let t = 0; t < seconds && !resting; ) { const dt = cost(share, plain); t += dt; pace(dt); }
  return { did, share, resting };
}
const screen = (needs: number, every = 1 / 60) => Math.max(1, Math.ceil(needs / every - 0.01)) * every;

describe("keeping a moving picture smooth", () => {
  it("leaves a quick device alone, also when the page was slow to load", () => {
    expect(show(() => 1 / 60, 30).did).toEqual([]); let t = 0; expect(show(() => { const dt = t < 1.8 ? 0.06 : 1 / 60; t += dt; return dt; }, 30).did).toEqual([]);
  });
  it("takes no notice of single hiccups", () => { let n = 0; expect(show(() => (++n % 40 ? 1 / 60 : 0.3), 30).did).toEqual([]); });
  it("draws fewer dots until it runs smoothly, and then stops", () => {
    const { did, share } = show((s) => screen(0.034 * s * s), 60); expect(did).toEqual(["plain", 0.75, 0.56]); expect(share).toBeGreaterThan(0.4);
  });
  it("goes back to a sharp picture where the browser only shows thirty a second", () => { expect(show(() => 1 / 30, 60).did).toEqual(["plain", 0.75, 1, "rich"]); });
  it("shows the still picture where nothing helps, and soon", () => { for (const dt of [0.09, 0.17, 0.4, 0.9]) expect(show(() => dt, dt > 0.5 ? 10 : 8).resting, `${dt}`).toBe(true); });
  it("doesn't give up because of one bad moment", () => { let t = 0; expect(show(() => { const dt = t > 10 && t < 11.4 ? 0.12 : 1 / 60; t += dt; return dt; }, 30).resting).toBe(false); });
  it("starts where the last page ended", () => { expect(show(() => 1 / 60, 20, 0.75).did).toEqual(["plain", 0.75]); });
});
