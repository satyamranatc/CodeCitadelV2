import { expect, test } from "vitest";
import { dueIn } from "@/lib/format";

test("says when work is due by the day in India", () => {
  const now = Date.parse("2026-12-23T23:30:00+05:30"), at = (s: string) => dueIn(new Date(`${s}+05:30`), now);
  expect(at("2026-12-23T23:59:00")).toMatch(/^Due today, 11:59/); expect(at("2026-12-24T00:10:00")).toMatch(/^Due tomorrow/);
  expect(at("2026-12-26T10:00:00")).toBe("Due in 3 days"); expect(at("2027-01-05T10:00:00")).toBe("Due 5 Jan");
  expect(at("2026-12-23T09:00:00")).toMatch(/^Was due today/); expect(at("2026-12-22T09:00:00")).toBe("Was due yesterday"); expect(at("2026-12-20T09:00:00")).toBe("Was due 3 days ago");
});
