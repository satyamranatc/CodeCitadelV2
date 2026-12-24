import { describe, expect, it } from "vitest";
import { cableBetween, CABLES, wayThrough } from "@/lib/packet";

const cut = (...pairs: Parameters<typeof cableBetween>[]) => new Set(pairs.map((p) => cableBetween(...p)));

describe("the small internet on the landing page", () => {
  it("takes the shortest way", () => expect(wayThrough("you", "site", new Set())).toEqual(["you", "indore", "delhi", "site"]));
  it("goes round a cut cable", () => expect(wayThrough("you", "site", cut(["delhi", "site"]))).toEqual(["you", "mumbai", "chennai", "site"]));
  it("still arrives after any single cut", () => CABLES.forEach((_, n) => expect(wayThrough("you", "site", new Set([n]))).not.toBeNull()));
  it("says so when there is no way", () => expect(wayThrough("you", "site", cut(["you", "indore"], ["you", "mumbai"]))).toBeNull());
});
