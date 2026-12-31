import { describe, expect, it } from "vitest";
import {
  aethriaCheerLine,
  isPraiseActive,
  PRAISE_DURATION_MS,
  praiseExpiresAt,
  praiseTimeLeft,
  prepareActivePraises,
} from "@/lib/praise";

describe("classroom student praise helpers", () => {
  it("sets expiry to exactly 24 hours from creation", () => {
    const start = new Date("2026-12-31T10:00:00.000Z");
    const end = praiseExpiresAt(start);
    expect(end.getTime() - start.getTime()).toBe(PRAISE_DURATION_MS);
    expect(isPraiseActive(end, new Date("2027-01-01T09:59:59.000Z"))).toBe(true);
    expect(isPraiseActive(end, new Date("2027-01-01T10:00:00.000Z"))).toBe(false);
  });

  it("formats remaining spotlight time cleanly", () => {
    const now = new Date("2026-12-31T12:00:00.000Z");
    expect(praiseTimeLeft(new Date("2027-01-01T11:30:00.000Z"), now)).toBe("24h left");
    expect(praiseTimeLeft(new Date("2026-12-31T14:10:00.000Z"), now)).toBe("3h left");
    expect(praiseTimeLeft(new Date("2026-12-31T12:35:00.000Z"), now)).toBe("35m left");
    expect(praiseTimeLeft(new Date("2026-12-31T11:59:00.000Z"), now)).toBe("Ending soon");
  });

  it("filters expired entries and deduplicates same student in same class keeping newest", () => {
    const now = new Date("2026-12-31T12:00:00.000Z");
    const rows = [
      { id: "old", batchId: "b1", studentId: "s1", createdAt: "2026-12-31T08:00:00.000Z", expiresAt: "2027-01-01T08:00:00.000Z" },
      { id: "new", batchId: "b1", studentId: "s1", createdAt: "2026-12-31T11:00:00.000Z", expiresAt: "2027-01-01T11:00:00.000Z" },
      { id: "expired", batchId: "b1", studentId: "s2", createdAt: "2026-12-30T10:00:00.000Z", expiresAt: "2026-12-31T10:00:00.000Z" },
      { id: "other-class", batchId: "b2", studentId: "s1", createdAt: "2026-12-31T10:30:00.000Z", expiresAt: "2027-01-01T10:30:00.000Z" },
    ];
    const result = prepareActivePraises(rows, now);
    expect(result.map((r) => r.id)).toEqual(["new", "other-class"]);
  });

  it("produces warm deterministic Aethria cheering lines for self and classmates", () => {
    expect(aethriaCheerLine("Aniket Farfat", true, 0)).toContain("Aniket");
    expect(aethriaCheerLine("Aniket Farfat", false, 1)).toContain("Aniket");
    expect(aethriaCheerLine("   ", false, 0)).toContain("champ");
  });
});
