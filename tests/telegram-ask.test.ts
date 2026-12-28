import { readFileSync } from "node:fs";
import ts from "typescript";
import { expect, test } from "vitest";
import { AGAIN_MS, FIRST_MS, mayAskHere, waitFor } from "@/lib/telegram-ask";

const id = "6b32536818def51ce3f472e3", now = 1_800_000_000_000;
/** The app's own rules. Read as text, because importing a file from mobile/ needs Expo, which isn't installed where only the website is tested. */
async function appRules() {
  const js = ts.transpile(readFileSync("mobile/src/lib/telegram-ask.ts", "utf8"), { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ESNext });
  return (await import(/* @vite-ignore */ `data:text/javascript,${encodeURIComponent(js)}`)) as typeof import("@/lib/telegram-ask");
}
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
test("the phone app keeps the same times, and stays away from its own exams, classes and places to write", async () => {
  const app = await appRules();
  expect([app.FIRST_MS, app.AGAIN_MS]).toEqual([FIRST_MS, AGAIN_MS]);
  for (const p of [`/exams/${id}`, `/exams/${id}/take`, `/classes/${id}`, `/messages/${id}`, "/community/new"]) expect(app.mayAskHere(p), p).toBe(false);
  for (const p of ["/", "/classes", "/exams", "/community", `/community/${id}`, `/classes/${id}/classwork/${id}`, "/messages", "/more", "/timetable", "/practice"]) expect(app.mayAskHere(p), p).toBe(true);
  expect(app.waitFor(0, now)).toBe(0); expect(app.waitFor(now, now)).toBe(AGAIN_MS); expect(app.waitFor(now - AGAIN_MS, now)).toBe(0); expect(app.waitFor(now + 86_400_000, now)).toBe(0);
});
