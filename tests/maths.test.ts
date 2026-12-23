import { expect, test } from "vitest";
import { AI_MATHS } from "@/lib/path/ai-maths";
import { fitCurve, forward, gradient, lesson, LOOKS, missBy, mse, NET, run, SEEN, softmax, SQUASH, UNSEEN, valley, work, WORDS, X, Y, type Net } from "@/lib/path/maths";
import { chaptersOf } from "@/lib/path/rules";

const scenes = chaptersOf(AI_MATHS).flatMap(({ c }) => c.steps.filter((s) => s.kind === "scene")), num = (s: string) => Number(s.replace("−", "-"));
/** As exact as the course writes it: half of the last digit. */
const near = (s: string) => 0.5000001 * 10 ** -(s.split(".")[1]?.length ?? 0);
test("every sum in the course is worked out right", () => {
  let n = 0;
  for (const s of scenes) if (s.stage?.v === "work") for (const [what, sum, is] of s.stage.rows) if (sum) { n++; expect(Math.abs(work(sum) - num(is)), `${s.title}: ${what}: ${sum} is ${work(sum)}, not ${is}`).toBeLessThanOrEqual(near(is)); }
  expect(n).toBeGreaterThan(150);
});
test("a program always comes with what it printed, and an exercise with an answer", () => {
  let n = 0; for (const s of scenes) if (s.stage?.v === "code") { n++; expect(s.stage.out, s.title).not.toBe("?"); expect(s.stage.prints ?? "", s.title).not.toBe("?"); expect(Boolean(s.stage.answer), s.title).toBe(Boolean(s.stage.task)); } expect(n).toBeGreaterThan(20);
});
test("the round of learning is right: sums, gradients and a smaller loss", () => {
  const l = lesson(); for (const m of l.moves) expect(Math.abs(work(m.sum) - num(m.is)), `${m.what}: ${m.sum}`).toBeLessThanOrEqual(0.00006);
  const f = (n: Net) => { const s = SQUASH.sigmoid.f; return (n.v[0] * s(n.w[0] * X[0] + n.w[1] * X[1] + n.b[0]) + n.v[1] * s(n.w[2] * X[0] + n.w[3] * X[1] + n.b[1]) + n.c - Y) ** 2; }, h = 1e-5;
  const slope = (change: (n: Net, by: number) => void) => { const a = structuredClone(NET), b = structuredClone(NET); change(a, h); change(b, -h); return (f(a) - f(b)) / (2 * h); };
  for (let i = 0; i < 4; i++) expect(l.g.w[i]).toBeCloseTo(slope((n, d) => { n.w[i]! += d; }), 3);
  for (let i = 0; i < 2; i++) { expect(l.g.b[i]).toBeCloseTo(slope((n, d) => { n.b[i]! += d; }), 3); expect(l.g.v[i]).toBeCloseTo(slope((n, d) => { n.v[i]! += d; }), 3); }
  expect(l.g.c).toBeCloseTo(slope((n, d) => { n.c += d; }), 3); expect(l.then.loss).toBeLessThan(l.first.loss / 2); expect(l.then.out).toBeLessThan(1); expect(forward(NET)).toEqual(l.first); expect(l.moves.length).toBe(31);
});
test("a line that can be turned by hand can really be made to fit", () => {
  for (const s of scenes) if (s.stage?.v === "fit") { const { points, w, b, goal, start } = s.stage; let best = Infinity; for (let i = w[0]; i <= w[1]; i += w[2]) for (let j = b[0]; j <= b[1]; j += b[2]) best = Math.min(best, mse(points, i, j)); expect(best, s.title).toBeLessThanOrEqual(goal); expect(mse(points, start[0], start[1])).toBeGreaterThan(goal * 5);
    const r = 0.45 / (points.reduce((t, p) => t + p[0] ** 2 + 1, 0) / points.length); let [a, c] = start; for (let i = 0; i < 360; i++) { const g = gradient(points, a, c); a -= r * g.w; c -= r * g.b; } expect(mse(points, a, c), `${s.title}, by itself`).toBeLessThanOrEqual(goal); }
});
test("curves, chances and optimizers behave as the course says", () => {
  const seen = [1, 2, 3, 4, 5, 6, 7].map((d) => missBy(fitCurve(SEEN, d), SEEN)), fresh = [1, 2, 3, 4, 5, 6, 7].map((d) => missBy(fitCurve(SEEN, d), UNSEEN));
  seen.reduce((a, b) => { expect(b).toBeLessThanOrEqual(a + 1e-9); return b; }); expect(seen[6]).toBeLessThan(1e-9); expect(fresh[6]).toBeGreaterThan(fresh[1]! * 50); expect(fresh[0]).toBeGreaterThan(fresh[1]! * 5);
  expect(softmax([2, 1, 0]).map((x) => Number(x.toFixed(4)))).toEqual([0.6652, 0.2447, 0.09]); expect(softmax([3, 1], 0.2)[0]).toBeGreaterThan(softmax([3, 1], 3)[0]!);
  for (const k of ["SGD", "Momentum", "RMSprop", "Adam"] as const) expect(valley(...run(k).at(-1)!), k).toBeLessThan(0.2);
  for (const row of LOOKS) expect(row.length).toBe(WORDS.length); const it = softmax(LOOKS[5]!); expect(it.indexOf(Math.max(...it))).toBe(1);
});
