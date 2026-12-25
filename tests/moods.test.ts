import { describe, expect, it } from "vitest";
import { ACTS, resting, type ActName, type Pose } from "@/lib/aethria-acts";
import { makeBlend, moodOf, MOODS, type Facts, type Mood } from "@/lib/moods";

const calm: Facts = { act: null, manner: "rest", riding: null, held: false, falling: false }, mood = (f: Partial<Facts>) => moodOf({ ...calm, ...f });
describe("moods", () => {
  it("are all reached from something that really happens", () => {
    const got = new Set<Mood>([mood({}), mood({ held: true }), mood({ falling: true }), ...(["fly", "palm", "leap"] as const).map((riding) => mood({ riding })), ...(["listen", "think", "talk"] as const).map((manner) => mood({ manner })), ...(Object.keys(ACTS) as ActName[]).map((act) => mood({ act }))]);
    expect([...got].sort()).toEqual((Object.keys(MOODS) as Mood[]).sort());
  });
  it("let the strongest one win", () => { expect(mood({ held: true, manner: "talk", act: "dance" })).toBe("grabbed"); expect(mood({ manner: "talk", riding: "palm" })).toBe("speaking"); expect(mood({ riding: "palm" })).toBe("carried"); expect(mood({ manner: "listen", act: "curious" })).toBe("curious"); });
  it("only name acts that exist", () => { for (const m of Object.values(MOODS)) if (m.act) expect(ACTS[m.act]).toBeTruthy(); });
});
describe("blending", () => {
  const at = (act: ActName, t: number): Pose => { const p = resting(t); ACTS[act].play(t, p); return p; }, DT = 1 / 60;
  it("goes from any act into any other without a jump", () => {
    const names = (Object.keys(ACTS) as ActName[]).filter((n) => n !== "arrive");
    for (const a of names) for (const b of names) {
      const blend = makeBlend(); let last: Pose | null = null; for (let i = 0; i < 40; i++) { const t = 0.3 + i * DT; last = structuredClone(blend(at(a, t), a, DT)); }
      const first = blend(at(b, 0), `then ${b}`, DT); for (const n of ["y", "squash", "pitch", "roll"] as const) expect(Math.abs(first[n] - last![n]), `${a} to ${b}: ${n}`).toBeLessThan(0.03); for (const s of ["left", "right"] as const) for (let i = 0; i < 3; i++) expect(Math.abs(first[s][i]! - last![s][i]!), `${a} to ${b}: ${s}`).toBeLessThan(0.05);
    }
  });
  it("is wholly in the new act a quarter of a second later", () => { const blend = makeBlend(); for (let i = 0; i < 30; i++) blend(at("dance", i * DT), "dance", DT); let p = resting(0); for (let i = 0; i < 20; i++) p = blend(at("ride", i * DT), "ride", DT); const want = at("ride", 19 * DT); expect(p.roll).toBeCloseTo(want.roll, 5); expect(p.left[1]).toBeCloseTo(want.left[1], 5); });
});
