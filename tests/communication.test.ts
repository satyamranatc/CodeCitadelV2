import { describe, expect, it } from "vitest";
import { ENGLISH_TOPICS, notesOf, recent, standing, topicOfTheDay, type CommTurn, type PastTalk } from "@/lib/communication";

const turn = (id: string, wrong: string, score: number | null): CommTurn => ({ id, role: "student", text: "hello ".repeat(400), feedback: { right: "Clear", wrong, nicer: "Better", score } });
describe("a talk with the coach", () => {
  it("never sends more of the talk than the server takes", () => {
    const sent = recent(Array.from({ length: 30 }, (_, i) => turn(String(i), "", null)));
    expect(sent).toHaveLength(8); for (const t of sent) expect(t.text.length).toBeLessThanOrEqual(1000);
  });
  it("keeps only the answers that had something to fix", () => {
    const n = notesOf([turn("a", "Use went", 6), turn("b", "", 9), { id: "c", role: "coach", text: "ok" }, { id: "d", role: "student", text: "not read yet" }]);
    expect(n).toEqual({ answers: 2, score: 7.5, good: ["Clear"], fixes: [{ id: "a", said: turn("a", "", 1).text, wrong: "Use went", nicer: "Better" }] }); expect(notesOf([]).score).toBeNull();
  });
  it("shows the last and best score of each kind apart", () => {
    const t = (mode: PastTalk["mode"], score: number | null): PastTalk => ({ id: "1", mode, topic: "x", at: "", notes: { answers: 1, score, good: [], fixes: [] } });
    const all = [t("english", null), t("english", 6), t("explain", 4), t("english", 8)];
    expect(standing(all, "english")).toEqual({ talks: 3, last: 6, best: 8 }); expect(standing(all, "explain")).toEqual({ talks: 1, last: 4, best: 4 }); expect(standing([], "english")).toEqual({ talks: 0, last: null, best: null });
  });
  it("gives a day one question", () => { expect(topicOfTheDay("2026-12-16")).toBe(topicOfTheDay("2026-12-16")); expect(ENGLISH_TOPICS).toContain(topicOfTheDay("2027-01-01")); });
});
