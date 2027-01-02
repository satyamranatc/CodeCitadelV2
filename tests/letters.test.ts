import { describe, expect, test } from "vitest";
import { bulletinLinks, DAY, endOf, phaseOf, windowWords } from "@/lib/bulletins";
import { hoursInWords, isUrgent, lettersReport, waitsForOffice } from "@/lib/letters";
import { plainPath } from "@/lib/presence";
import { can, ROLES } from "@/lib/rbac";

const now = Date.parse("2027-01-10T06:00:00Z"), ago = (days: number) => new Date(now - days * DAY);

describe("announcements for every student", () => {
  test("show from their start until their end, and not a moment longer", () => {
    const b = { from: ago(1), until: new Date(now) };
    expect(phaseOf(b, now - 1)).toBe("live");
    expect(phaseOf(b, now)).toBe("over");
    expect(phaseOf({ from: new Date(now + 1), until: endOf(now, 3) }, now)).toBe("planned");
    expect(phaseOf({ from: new Date(now), until: endOf(now, 3) }, now)).toBe("live");
    expect(+endOf(now, 3) - now).toBe(3 * DAY);
  });
  test("say in words when they show", () => {
    expect(windowWords({ from: ago(1), until: endOf(now, 1) }, now)).toMatch(/^Shows until /);
    expect(windowWords({ from: endOf(now, 1), until: endOf(now, 2) }, now)).toMatch(/^Shows from .* until /);
    expect(windowWords({ from: ago(3), until: ago(1) }, now)).toMatch(/^Ended /);
  });
  test("a link that has a name isn't shown a second time from the text", () => {
    const links = bulletinLinks({ links: [{ label: "Save your seat", url: "https://example.com/a" }], message: "See https://example.com/a and https://example.com/b" });
    expect(links.map((l) => l.url)).toEqual(["https://example.com/a", "https://example.com/b"]);
    expect(links[0]!.title).toBe("Save your seat");
  });
});

describe("complaints and suggestions", () => {
  const l = (more: object) => ({ kind: "complaint", topic: "labs", state: "sent", waits: false, createdAt: ago(1), ...more }) as Parameters<typeof lettersReport>[0][number];
  test("wait for the office when they are new, or when the student wrote again", () => {
    expect(waitsForOffice({ state: "sent", waits: false })).toBe(true);
    expect(waitsForOffice({ state: "working", waits: false })).toBe(false);
    expect(waitsForOffice({ state: "working", waits: true })).toBe(true);
    expect(waitsForOffice({ state: "solved", waits: true })).toBe(false);
    expect(isUrgent({ topic: "safety", state: "seen" })).toBe(true);
    expect(isUrgent({ topic: "safety", state: "solved" })).toBe(false);
  });
  test("the overview counts new ones in its days, and open ones whatever their age", () => {
    const r = lettersReport([l({}), l({ state: "working", createdAt: ago(60) }), l({ topic: "fees", state: "solved", createdAt: ago(5), answeredAt: ago(4), doneAt: ago(2) }), l({ kind: "feedback", state: "solved", createdAt: ago(50), answeredAt: ago(50), doneAt: ago(45) })], 30, now);
    expect(r).toMatchObject({ fresh: 1, waiting: 1, open: 2, urgent: 0, came: 2, solved: 1, hours: 24 });
    expect(r.topics).toEqual([{ id: "labs", n: 1, open: 2 }, { id: "fees", n: 1, open: 0 }]);
    expect(r.bars).toHaveLength(5);
    expect(r.bars.reduce((n, b) => n + b.n, 0)).toBe(2);
    expect(lettersReport([], 7, now)).toMatchObject({ hours: null, topics: [], came: 0 });
  });
  test("time is said the way people say it", () => {
    expect([0, 0.5, 1, 24, 47, 72].map(hoursInWords)).toEqual(["1 min", "30 min", "1 hour", "24 hours", "47 hours", "3 days"]);
  });
  test("only the office reads them, and who may announce", () => {
    const who = (p: "letters:manage" | "announcements:institute") => ROLES.filter((role) => can({ role }, p)).sort();
    expect(who("letters:manage")).toEqual(["admin", "management", "management_plus"]);
    expect(who("announcements:institute")).toEqual(["admin", "management", "management_plus", "teacher"]);
  });
  test("nobody can see from the list of who is online that a student is writing one", () => {
    for (const p of ["/suggestions", "/suggestions/new", "/suggestions/6b38ad66ee386e297f294b25"]) expect(plainPath(p)).toBe("/dashboard");
    expect(plainPath("/desk/inbox/6b38ad66ee386e297f294b25")).toBe("/desk");
  });
});
