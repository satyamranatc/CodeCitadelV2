import { describe, expect, it } from "vitest";
import { chatCutoff, CHAT_TTL_HOURS, CHAT_TTL_MS, CHAT_TTL_SECONDS, isChatActive } from "@/lib/chat-retention";

describe("6-hour chat auto-delete retention", () => {
  it("uses an exact 6-hour retention window", () => {
    expect(CHAT_TTL_HOURS).toBe(6);
    expect(CHAT_TTL_SECONDS).toBe(21_600);
    expect(CHAT_TTL_MS).toBe(21_600_000);
  });

  it("computes the cutoff and checks active vs expired timestamps", () => {
    const now = Date.UTC(2026, 11, 30, 12, 0, 0);
    expect(chatCutoff(now).toISOString()).toBe("2026-12-30T06:00:00.000Z");

    // 5h 59m 59s ago -> active
    expect(isChatActive(now - CHAT_TTL_MS + 1000, 0, now)).toBe(true);
    // Exactly 6h ago -> expired
    expect(isChatActive(now - CHAT_TTL_MS, 0, now)).toBe(false);
    // 7h ago -> expired
    expect(isChatActive(now - CHAT_TTL_MS - 3_600_000, 0, now)).toBe(false);
    // Manual clear newer than message -> inactive even within 6h
    expect(isChatActive(now - 60_000, now - 30_000, now)).toBe(false);
    // Manual clear older than message within 6h -> active
    expect(isChatActive(now - 30_000, now - 60_000, now)).toBe(true);
    // Null / invalid -> inactive
    expect(isChatActive(null, 0, now)).toBe(false);
    expect(isChatActive("not-a-date", 0, now)).toBe(false);
  });
});
