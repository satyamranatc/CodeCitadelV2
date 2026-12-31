import { expect, test, vi } from "vitest";
import { CODE, guestName, meetingWords, newCode, readCode } from "@/lib/meeting";
import { mayRoam } from "@/lib/roam";
import { doing, plainPath } from "@/lib/presence";

test("every link is its own, easy to read out, and found again however it was typed", () => {
  const all = Array.from({ length: 500 }, () => newCode());
  expect(new Set(all).size).toBe(500); for (const c of all) { expect(c).toMatch(CODE); expect(c).not.toMatch(/[ilo]/); }
  expect(readCode("abc-defg-hjk")).toBe("abc-defg-hjk"); expect(readCode(" ABC defg HJK ")).toBe("abc-defg-hjk"); expect(readCode("abcdefghjk")).toBe("abc-defg-hjk");
  for (const bad of ["", "abc", "abc-defg-hjkk", "abc-defg-hil", "../../admin"]) expect(readCode(bad), bad).toBeNull();
});
test("no letter comes up more often than another, whatever the random bytes are", () => {
  // 253 to 255 would give a, b and c one more chance each, so they are thrown away.
  const bytes = [253, 254, 255, 0, 23, 46, 22, 45, 1, 2, 3, 4, 5, 6, 7, 8], code = newCode((n) => Uint8Array.from({ length: n }, (_, i) => bytes[i % bytes.length]!));
  expect(code).toBe("aaa-zzbc-def");
});
test("a guest's name may be in any language, and can't be made of signs", () => {
  expect(guestName("  neeta   sharma ")).toBe("neeta sharma"); expect(guestName("नीता शर्मा")).toBe("नीता शर्मा"); expect(guestName("D’Souza-Rao Jr.")).toBe("D’Souza-Rao Jr.");
  expect(guestName("<b>Neeta</b>")).toBe("b Neeta b"); expect(guestName("Neeta\u202e\u0000 S")).toBe("Neeta S"); expect(guestName("n".repeat(90))).toHaveLength(40);
  for (const bad of ["", "  ", "a", "🙂🙂🙂", "123", "...", "9 a"]) expect(guestName(bad), bad).toBeNull();
});
test("what goes out on WhatsApp says what, when and where", () => {
  expect(meetingWords({ title: "Demo", url: "https://x.example/meet/abc-defg-hjk" }, "Sat, 3 Jan, 5:00 PM")).toBe("Demo\nSat, 3 Jan, 5:00 PM\n\nJoin here, no account needed:\nhttps://x.example/meet/abc-defg-hjk");
  expect(meetingWords({ title: "Demo", url: "u" }, "")).toBe("Demo\n\nJoin here, no account needed:\nu");
});
test("the link itself, which lets anybody in, isn't kept with who is online", () => { expect(plainPath("/meet/abc-defg-hjk?x=1")).toBe("/meet"); expect(doing("/meet").text).toBe("At the door of a meeting"); expect(mayRoam("/meetings")).toBe(true); expect(mayRoam("/meet/abc-defg-hjk")).toBe(false); });
vi.setConfig({ testTimeout: 10_000 });
