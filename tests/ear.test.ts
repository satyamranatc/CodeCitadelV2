import { expect, test } from "vitest";
import { levelOf, presence } from "@/lib/career";
import { makeEar, QUIET } from "@/lib/ear";
import { average, gazeOf, lookingAway } from "@/lib/gaze";

/** Plays a list of [loudness, milliseconds] and returns what was heard at the end. */
const play = (parts: [number, number][]) => { const ear = makeEar(); let t = 1000, r = { spoke: false, quiet: 0 }; for (const [loud, ms] of parts) for (let i = 0; i < ms; i += 50) r = ear.hear(loud, (t += 50)); return r; };
test("a quiet room is never taken for an answer", () => { expect(play([[0.01, 20_000]]).spoke).toBe(false); expect(play([[0.03, 20_000]]).spoke).toBe(false); });
test("talking then stopping is noticed, over a fan too", () => {
  for (const fan of [0.004, 0.03]) { const r = play([[fan, 2000], [0.2, 4000], [fan, QUIET.end]]); expect(r.spoke).toBe(true); expect(r.quiet).toBeGreaterThanOrEqual(QUIET.end - 100); }
});
test("a breath between words doesn't end the answer, and long talking isn't taken for noise", () => {
  expect(play([[0.2, 3000], [0.005, 1000], [0.2, 500]]).quiet).toBeLessThan(QUIET.warn);
  const speech = Array.from({ length: 110 }, (): [number, number][] => [[0.15, 400], [0.01, 150]]).flat(); // a minute of words with the small gaps real talking has
  expect(play([...speech, [0.15, 200]]).quiet).toBeLessThan(200);
});
const turned = (deg: number) => { const a = (deg * Math.PI) / 180, m = new Array<number>(16).fill(0); m[8] = Math.sin(a); m[10] = Math.cos(a); return m; };
test("looking away is measured from how someone usually sits", () => {
  const usual = average([gazeOf(turned(12), []), gazeOf(turned(14), [])]);
  expect(usual.yaw).toBeCloseTo(13);
  expect(lookingAway(gazeOf(turned(20), []), usual)).toBe(false);
  expect(lookingAway(gazeOf(turned(-25), []), usual)).toBe(true);
  expect(lookingAway(gazeOf(turned(13), [{ categoryName: "eyeLookOutLeft", score: 0.8 }, { categoryName: "eyeLookInRight", score: 0.8 }]), usual)).toBe(true);
});
test("old interviews still read, and a camera that was off counts for nothing", () => {
  expect(["fresher", "junior", "mid", "hard"].map(levelOf)).toEqual(["easy", "medium", "hard", "hard"]);
  expect(presence([{}, { watch: null }])).toEqual({ left: 0, away: 0, seen: null, eyes: null, known: false });
  expect(presence([{ watch: { left: 1, away: 5, seen: 100, eyes: 80 } }, { watch: { left: 0, away: 0, seen: null, eyes: null } }])).toMatchObject({ left: 1, away: 5, eyes: 80, known: true });
});
