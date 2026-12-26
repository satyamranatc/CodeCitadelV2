import { describe, expect, it } from "vitest";
import { addName, aethriaTyped, best, callsAethria, cutAt, MOST_MENTIONS, namedIn, personHref, personIn, putName, typedAt, zMentions, type Mention } from "@/lib/mentions";

const id = "6b2fda036fee15023bf56847", asha: Mention = { name: "Asha Verma", href: personHref(id) }, ash: Mention = { name: "Asha", href: "/community/people/6b2fda036fee15023bf56848" }, react: Mention = { name: "React notes", href: "/notes/react" };
describe("naming someone or something with @", () => {
  it("cuts the words where something is named, and the longer name wins", () => {
    expect(cutAt("Ask @Asha Verma or @Asha, then read @React notes.", [ash, asha, react])).toEqual(["Ask ", asha, " or ", ash, ", then read ", react, "."]);
    expect(cutAt("No names here", [asha])).toEqual(["No names here"]); expect(cutAt("@Asha Verma", undefined)).toEqual(["@Asha Verma"]);
  });
  it("leaves emails, longer words and symbols alone", () => {
    for (const text of ["me@Asha Verma", "x.@Asha Verma", "@Asha Vermanent", "@asha verma"]) expect(cutAt(text, [asha])).toEqual([text]);
    const odd: Mention = { name: "C++ (basics)", href: "/notes/cpp" }; expect(cutAt("Read @C++ (basics) today", [odd])).toEqual(["Read ", odd, " today"]);
    const hindi: Mention = { name: "आशा वर्मा", href: personHref(id) }; expect(cutAt("सुनो @आशा वर्मा जी", [hindi])).toEqual(["सुनो ", hindi, " जी"]);
  });
  it("keeps only what the text still names, once each, and never too many", () => {
    expect(namedIn("Hi @Asha Verma and @Asha Verma", [asha, react])).toEqual([asha]);
    const many = Array.from({ length: 14 }, (_, i) => ({ name: `Page ${String.fromCharCode(65 + i)}`, href: `/p${i}` })); expect(namedIn(many.map((m) => `@${m.name}`).join(" "), many)).toHaveLength(MOST_MENTIONS);
    const twin = { ...asha, href: "/community/people/6b2fda036fee15023bf56849" }; expect(addName([asha, react], twin)).toEqual([react, twin]);
  });
  it("knows when Aethria is called, in any letters, and when it only looks like it", () => {
    for (const text of ["@Aethria help", "hey @aethria, why?", "(@AETHRIA)"]) expect(callsAethria(text)).toBe(true);
    for (const text of ["Aethria is nice", "mail@aethria.in", "@Aethrian", "@Aethria2"]) expect(callsAethria(text)).toBe(false);
    expect(aethriaTyped("yo @aeTHria")).toBe("aeTHria"); expect(aethriaTyped("nobody")).toBeNull();
  });
  it("takes only addresses on this site", () => {
    expect(zMentions.safeParse([react]).success).toBe(true);
    for (const href of ["https://bad.example", "//bad.example", "/\\bad.example", "javascript:alert(1)", ""]) expect(zMentions.safeParse([{ name: "x", href }]).success).toBe(false);
    expect(personIn(asha)).toBe(id); expect(personIn(react)).toBeNull();
  });
});
describe("the list that opens while typing", () => {
  it("opens after an @ and closes when the name is done", () => {
    expect(typedAt("Hi @as", 6)).toEqual({ at: 3, words: "as" }); expect(typedAt("@", 1)).toEqual({ at: 0, words: "" }); expect(typedAt("Hi @Asha Ve now", 11)).toEqual({ at: 3, words: "Asha Ve" });
    for (const [text, done] of [["me@as", []], ["Hi @ as", []], ["@one two three four five", []], ["@as\nnew", []], ["@Asha Verma is here", [asha]], ["@Asha Verma", [asha]], ["plain", []]] as [string, Mention[]][]) expect(typedAt(text, text.length, done)).toBeNull();
  });
  it("puts the name in place of what was typed", () => {
    expect(putName("Hi @as", 3, 6, "Asha Verma")).toEqual({ text: "Hi @Asha Verma ", cursor: 15 }); expect(putName("Hi @as, ok", 3, 6, "Asha Verma")).toEqual({ text: "Hi @Asha Verma, ok", cursor: 14 });
    expect(putName("Hi @as ok", 3, 6, "Asha Verma")).toEqual({ text: "Hi @Asha Verma ok", cursor: 15 });
  });
  it("puts names that begin like that first, and otherwise keeps the order it was given", () => {
    const all = ["Learn React", "React from Zero", "React notes", "React: JSX", "Creative"].map((name) => ({ name }));
    expect(best(all, "react", 9).map((x) => x.name)).toEqual(["React from Zero", "React notes", "React: JSX", "Learn React"]); expect(best(all, "", 2)).toHaveLength(2); expect(best(all, "zero rea", 9).map((x) => x.name)).toEqual(["React from Zero"]);
  });
});
