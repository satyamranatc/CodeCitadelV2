import { expect, test } from "vitest";
import { ASKS, checked, checksOf, HEARD, herVoice, MOST_CHECKS, nextCheck, UNHEARD } from "@/lib/check-in";

const NOW = Date.parse("2026-12-24T10:00:00Z"), MIN = 60_000;
test("Aethria looks in 20 to 25 minutes apart, and at most twice in a class", () => {
  let c = checksOf(null, "a", NOW), now = NOW;
  for (let i = 0; i < MOST_CHECKS; i++) {
    expect(nextCheck(c, now, 0)).toBe(20 * MIN); expect(nextCheck(c, now, 1)).toBe(25 * MIN);
    now += 25 * MIN; c = checked(c, now);
  }
  expect(nextCheck(c, now + 300 * MIN, 0)).toBeNull();
});
test("a reload keeps the count, and a new class starts again", () => {
  const c = checked(checksOf(null, "a", NOW), NOW + 20 * MIN), later = NOW + 30 * MIN;
  expect(checksOf(c, "a", later)).toEqual(c); expect(nextCheck(checksOf(c, "a", later), later, 0)).toBe(10 * MIN);
  expect(checksOf(c, "b", later)).toEqual({ session: "b", last: later, count: 0 });
  expect(checksOf({ session: "a" }, "a", later).count).toBe(0);
});
test("somebody who comes back late is not asked at once, and a wrong clock can't put it off for ever", () => {
  expect(nextCheck(checksOf({ session: "a", last: NOW, count: 0 }, "a", NOW + 90 * MIN), NOW + 90 * MIN, 0)).toBe(MIN);
  expect(nextCheck(checksOf({ session: "a", last: NOW + 900 * MIN, count: 0 }, "a", NOW), NOW, 1)).toBe(25 * MIN);
});
test("there are words for every visit, short enough for its bubble", () => {
  for (const l of [ASKS, HEARD, UNHEARD]) { expect(l.length).toBe(MOST_CHECKS); for (const s of l) expect(s.length).toBeLessThan(45); }
});
test("the browser's voice for her is a woman's, from India when there is one", () => {
  const v = (name: string, lang: string) => ({ name, lang }), rishi = v("Rishi", "en-IN"), samantha = v("Samantha", "en-US"), neerja = v("Microsoft Neerja Online (Natural)", "en-IN"), phone = v("English India", "en_IN");
  expect(herVoice([rishi, v("Albert", "en-US"), samantha])).toBe(samantha); expect(herVoice([rishi, samantha, neerja])).toBe(neerja); expect(herVoice([phone])).toBe(phone);
  expect(herVoice([v("Google UK English Male", "en-GB"), v("Google UK English Female", "en-GB")])?.name).toBe("Google UK English Female"); expect(herVoice([rishi])).toBeUndefined(); expect(herVoice([])).toBeUndefined();
});
