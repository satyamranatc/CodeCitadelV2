import { expect, test } from "vitest";
import { AGAIN_MS, FIRST_MS, mayAskHere, waitFor } from "@/lib/telegram-ask";

const id = "6b32536818def51ce3f472e3", now = 1_800_000_000_000;
test("it never stands in the way of an exam, a battle, a recording or a live class", () => {
  for (const p of [`/exams/${id}`, `/exams/${id}/results`, "/problems/battle", `/problems/battle/${id}`, `/career/interview/${id}`, "/communication/english/3", "/companion", "/join/ABCD12", `/classes/${id}/live`]) expect(mayAskHere(p), p).toBe(false);
  for (const p of ["/dashboard", "/classes", `/classes/${id}`, `/classes/${id}/classwork`, "/exams", "/community", "/problems", `/problems/${id}`, "/career", "/communication", "/communication/english", "/settings"]) expect(mayAskHere(p), p).toBe(true);
});
test("closing it only puts it off", () => {
  expect(waitFor(0, now)).toBe(FIRST_MS); expect(waitFor(now, now)).toBe(AGAIN_MS); expect(waitFor(now - 60_000, now)).toBe(AGAIN_MS - 60_000);
  expect(waitFor(now - AGAIN_MS, now)).toBe(FIRST_MS); expect(waitFor(now - AGAIN_MS + 10, now)).toBe(FIRST_MS);
  // Closed "in the future": the clock was turned back, and that must not keep it away for long.
  expect(waitFor(now + 86_400_000, now)).toBe(FIRST_MS);
});
