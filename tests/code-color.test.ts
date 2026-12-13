import { describe, expect, it } from "vitest";
import { colorLines } from "@/lib/code-color";
import { LANGS } from "@/lib/labs";

const back = (code: string, lang: string, file = "") => colorLines(code, lang, file).map((l) => l.map(([, t]) => t).join("")).join("\n");
const find = (lines: ReturnType<typeof colorLines>, text: string) => lines.flat().find(([, t]) => t === text)?.[0];

describe("colouring code", () => {
  it("never changes the code, in any language, however much of it is typed", () => {
    for (const l of LANGS) for (const f of l.files) for (let n = 0; n <= f.content.length; n++) expect(back(f.content.slice(0, n), l.key, f.name)).toBe(f.content.slice(0, n));
  });
  it("knows words, text, numbers and comments", () => {
    const lines = colorLines('if a > 12: # check\n    print("if 5")', "python");
    expect(lines).toHaveLength(2);
    expect([find(lines, "if"), find(lines, "12"), find(lines, "# check"), find(lines, '"if 5"')]).toEqual(["word", "number", "note", "text"]);
  });
  it("carries text and comments across lines", () => {
    expect(colorLines('"""one\ntwo"""', "python").map((l) => l[0]![0])).toEqual(["text", "text"]);
    expect(colorLines("/* a\nif */", "java").map((l) => l[0]![0])).toEqual(["note", "note"]);
  });
  it("doesn't read division in Python as a comment", () => { expect(find(colorLines("7 // 2", "python"), "2")).toBe("number"); });
});
