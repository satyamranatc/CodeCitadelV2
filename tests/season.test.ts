import { describe, expect, it } from "vitest";
import { defaultSeason } from "@/lib/season";

describe("seasonal atmosphere defaults for India", () => {
  it("defaults to winter during Indian winter months (Nov–Feb)", () => {
    expect(defaultSeason(new Date("2026-11-15T10:00:00Z"))).toBe("winter");
    expect(defaultSeason(new Date("2026-12-30T10:00:00Z"))).toBe("winter");
    expect(defaultSeason(new Date("2027-01-10T10:00:00Z"))).toBe("winter");
    expect(defaultSeason(new Date("2027-02-20T10:00:00Z"))).toBe("winter");
  });

  it("defaults to sakura outside winter months (Mar–Oct)", () => {
    expect(defaultSeason(new Date("2026-03-15T10:00:00Z"))).toBe("sakura");
    expect(defaultSeason(new Date("2026-05-01T10:00:00Z"))).toBe("sakura");
    expect(defaultSeason(new Date("2026-08-15T10:00:00Z"))).toBe("sakura");
    expect(defaultSeason(new Date("2026-10-25T10:00:00Z"))).toBe("sakura");
  });
});
