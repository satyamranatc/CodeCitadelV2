import { describe, expect, it } from "vitest";
import { makeHands, makeSteady, TUNE, type HandEvent } from "@/lib/hands";
import { FIST, madeHand, OPEN, POINT, type Made } from "./hand-maker";

const A = 16 / 9, LOOK = 33;
/** Shows a film of hands, one look every 33 ms, and tells what came out of it. */
function film(ms: number, hands: (t: number) => Made[], h = makeHands(), from = 0) { const events: (HandEvent & { at: number })[] = []; let last: ReturnType<typeof h.feed> = { hands: [], events: [] }; for (let t = 0; t <= ms; t += LOOK) { last = h.feed(hands(t).map(madeHand), from + t, A); events.push(...last.events.map((e) => ({ ...e, at: t }))); } return { ...last, all: events, h, signs: events.flatMap((e) => (e.kind === "sign" ? [`${e.on ? "+" : "-"}${e.sign}`] : [])) }; }
/** The same tremble every time. */
const luck = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };

describe("steady points", () => {
  it("calm a trembling hand and stay close to a fast one", () => {
    const r = luck(7), still = makeSteady(1, TUNE.calm, TUNE.quick), out: number[] = [], raw: number[] = []; for (let i = 0; i < 200; i++) { const x = 0.5 + r() * 0.006; raw.push(x); out.push(still.feed([x], LOOK / 1000)[0]!); }
    const spread = (l: number[]) => { const m = l.reduce((a, b) => a + b) / l.length; return Math.sqrt(l.reduce((s, x) => s + (x - m) ** 2, 0) / l.length); }; expect(spread(raw.slice(40)) / spread(out.slice(40))).toBeGreaterThan(1.8);
    // One height of the picture in a second is a quick hand. The point may be no more than 40 ms behind.
    const fast = makeSteady(1, TUNE.calm, TUNE.quick); let now = 0; for (let t = 0; t < 1; t += LOOK / 1000) now = t - fast.feed([t], LOOK / 1000)[0]!; expect(now).toBeLessThan(0.04);
  });
});
describe("signs", () => {
  it.each([["open", { fold: OPEN }, 4], ["fist", { fold: FIST }, 0], ["point", { fold: POINT }, 1], ["pinch", { pinch: 0.1 }, undefined], ["up", { fold: FIST, gesture: "Thumb_Up" }, 0]] as [string, Made, number?][])("%s is known from every side and distance", (sign, made, fingers) => {
    for (const side of ["left", "right"] as const) for (const turn of [-1.2, 0, 0.9]) for (const long of [0.08, 0.2, 0.42]) { const { hands } = film(500, () => [{ ...made, side, turn, long }]); expect(hands[0]?.sign, `${side} ${turn} ${long}`).toBe(sign); if (fingers !== undefined) expect(hands[0]!.fingers).toBe(fingers); }
  });
  it("counts one to four fingers", () => { for (let n = 1; n <= 4; n++) { const fold = [1, 0, n > 1 ? 0 : 1, n > 2 ? 0 : 1, n > 3 ? 0 : 1] as Made["fold"]; expect(film(400, () => [{ fold }]).hands[0]!.fingers).toBe(n); } });
  it("don't count in a single look", () => { expect(film(700, (t) => [{ fold: t > 300 && t < 340 ? FIST : OPEN }]).signs).toEqual(["+open"]); expect(film(33, () => [{ fold: FIST }]).signs).toEqual([]); });
  it("begin a pinch within a tenth of a second, once, although the fingers tremble at the edge", () => {
    const { signs, all } = film(1500, (t) => [{ pinch: t < 300 ? 0.8 : t < 500 ? 0.1 : 0.3 + 0.1 * Math.sin(t) }]), began = all.find((e) => e.kind === "sign" && e.sign === "pinch")!; expect(signs.filter((s) => s === "+pinch")).toHaveLength(1); expect(signs).not.toContain("-pinch");
    expect(began.at - 300).toBeLessThan(110);
  });
  it("tell the palm from the back of the hand", () => {
    const right = film(200, () => [{ side: "right" }]).hands[0]!, left = film(200, () => [{ side: "left" }]).hands[0]!; expect(right.face[2]).toBeGreaterThan(0.9); expect(left.face[2]).toBeGreaterThan(0.9);
    const back = madeHand({ side: "left" }); back.side = "right"; const h = makeHands(); h.feed([back], 0, A); expect(h.feed([back], 33, A).hands[0]!.face[2]).toBeLessThan(-0.9); expect(film(200, () => [{ turn: Math.PI / 2 }]).hands[0]!.up[0]).toBeGreaterThan(0.9);
  });
});
describe("who is who", () => {
  it("keeps two hands apart, whichever comes first in the list, and when they cross", () => {
    const h = makeHands(), left = (t: number): Made => ({ x: 0.25 + t / 5000, side: "left" }), right = (t: number): Made => ({ x: 0.75 - t / 5000, y: 0.55, side: "right" }); let ids: Record<string, number> = {};
    for (let t = 0; t <= 2500; t += LOOK) { const l = [left(t), right(t)]; if ((t / LOOK) % 2) l.reverse(); const { hands } = h.feed(l.map(madeHand), t, A); if (hands.length < 2) continue; const now = Object.fromEntries(hands.map((x) => [x.side, x.id])); if (ids.left) expect(now).toEqual(ids); ids = now; } expect(Object.keys(ids)).toHaveLength(2);
  });
  it("forgives a missed look, holds on while it is unsure, and says when a hand is really gone", () => {
    const { h, hands } = film(400, () => [{ pinch: 0.1 }]), id = hands[0]!.id; let r = h.feed([], 433, A); expect(r.hands[0]).toMatchObject({ id, pinch: true }); expect(r.events).toEqual([]);
    r = h.feed([madeHand({ pinch: 0.1, x: 0.53 })], 500, A); expect(r.hands[0]).toMatchObject({ id, pinch: true, lost: 0 }); const later: HandEvent[] = []; for (let t = 533; t < 1300; t += LOOK) later.push(...h.feed([], t, A).events); expect(later).toEqual([{ kind: "sign", hand: id, sign: "pinch", on: false, lost: true }, { kind: "went", hand: id }]);
  });
  it("starts at the new place when a hand comes back, instead of gliding there", () => { const { h } = film(300, () => [{ x: 0.2 }]); for (let t = 333; t < 600; t += LOOK) h.feed([], t, A); h.feed([madeHand({ x: 0.4 })], 610, A); const { hands } = h.feed([madeHand({ x: 0.4 })], 643, A); expect(hands[0]!.palm.x).toBeCloseTo(film(200, () => [{ x: 0.4 }]).hands[0]!.palm.x, 2); });
  it("takes no notice of a ghost, or of one hand found twice", () => { expect(film(33 * 5, (t) => (t === 33 ? [{}] : [])).all).toEqual([]); expect(film(300, () => [{}, { x: 0.505 }]).hands).toHaveLength(1); });
  it("knows roughly how far away a hand is, also when it is tipped", () => { expect(film(100, () => [{ long: 0.4 }]).hands[0]!.away).toBeLessThan(film(100, () => [{ long: 0.1 }]).hands[0]!.away); });
});
describe("moving hands", () => {
  const kinds = (ms: number, f: (t: number) => Made[]) => film(ms, f).all.filter((e) => e.kind === "swipe" || e.kind === "wave").map((e) => (e.kind === "swipe" ? e.way : e.kind));
  it("swipe once each way, and not when they only drift or draw", () => {
    const go = (t: number, by: number) => 0.5 + by * Math.min(1, Math.max(0, (t - 400) / 250)); expect(kinds(1200, (t) => [{ x: go(t, 0.3) }])).toEqual(["right"]); expect(kinds(1200, (t) => [{ x: go(t, -0.3) }])).toEqual(["left"]); expect(kinds(1200, (t) => [{ y: go(t, -0.4) }])).toEqual(["up"]);
    expect(kinds(3000, (t) => [{ x: 0.2 + t / 6000 }])).toEqual([]); expect(kinds(1200, (t) => [{ x: go(t, 0.3), fold: POINT }])).toEqual([]); expect(kinds(1200, (t) => [{ x: go(t, 0.3), pinch: 0.1 }])).toEqual([]);
  });
  it("wave, and a wave is not a row of swipes", () => { expect(kinds(1700, (t) => [{ x: 0.5 + 0.05 * Math.sin(t / 90) }])).toEqual(["wave"]); });
  it("both open is one event, and closing one ends it", () => { const e = film(1500, (t) => [{ x: 0.25, side: "left" }, { x: 0.75, fold: t > 900 ? FIST : OPEN }]).all.filter((x) => x.kind === "both"); expect(e.map((x) => x.kind === "both" && x.on)).toEqual([true, false]); });
});
