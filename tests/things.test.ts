import { describe, expect, it } from "vitest";
import { THING_NAMES, THINGS, thingsIn } from "@/lib/things";
describe("calling things by name", () => {
  it("hears each one in a sentence", () => { for (const n of THING_NAMES) { const word = n === "heart" ? "love heart" : THINGS[n].name.toLowerCase(); expect(thingsIn(`please show me a ${word} now`), n).toContain(n); } });
  it("hears how many, in both languages, and in the order they were said", () => { expect(thingsIn("give me three stars and a ball")).toEqual(["star", "star", "star", "ball"]); expect(thingsIn("mujhe do seb do")).toEqual(["apple", "apple"]); expect(thingsIn("एक गेंद और चाँद")).toEqual(["ball", "moon"]); expect(thingsIn("some balloons")).toHaveLength(5); });
  it("hears nothing in other words", () => { for (const s of ["start the lesson", "what is a function", "open the notes", "explain happened"]) expect(thingsIn(s), s).toEqual([]); });
});
