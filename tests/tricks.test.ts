import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Buddy } from "@/components/buddy";
import { RoadArt } from "@/components/roadmap-art";
import type { ArtName } from "@/lib/roadmaps";

const css = readFileSync("src/app/tricks.css", "utf8"), source = readFileSync("src/components/roadmap-art.tsx", "utf8");
const names = [...source.slice(source.indexOf("const ART")).matchAll(/^ {2}(\w+): /gm)].map((m) => m[1] as ArtName);
/** The parts that move while a trick plays, and the movements they use. */
const moving = new Set([...css.matchAll(/^ {2}& \.([\w-]+)/gm)].map((m) => m[1]));
const draw = (name: ArtName, cheer = false) => renderToStaticMarkup(createElement(RoadArt, { name, cheer }));

describe("the characters' tricks", () => {
  it("finds the drawings", () => expect(names.length).toBeGreaterThan(20));
  it.each(names)("%s has a part that moves", (name) => {
    const parts = [...draw(name).matchAll(/class="([^"]*)"/g)].flatMap((m) => m[1].split(" "));
    expect(parts.some((c) => moving.has(c))).toBe(true);
  });
  it("only moves in ways that are written down", () => {
    const known = new Set([...css.matchAll(/@keyframes ([\w-]+)/g)].map((m) => m[1]));
    const used = [...css.matchAll(/(?:animation|animation-name): ((?:t|i)-[\w-]+)/g)].map((m) => m[1]);
    expect(used.length).toBeGreaterThan(20);
    expect(used.filter((n) => !known.has(n))).toEqual([]);
  });
  // Emails and the phone app draw them without this stylesheet, so what is only seen during a trick must be hidden in the drawing.
  it("hides the extra parts without any stylesheet", () => {
    for (const part of ["glint", "day", "inside", "coin", "leaf", "echo", "load", "crackle", "drop"]) expect(source).toMatch(new RegExp(`opacity="0" className=\\{\`${part} `));
  });
  it("rests until it is asked to play", () => {
    expect(draw("rocket")).not.toContain("data-play");
    expect(draw("rocket", true)).toContain('data-play=""');
    expect(renderToStaticMarkup(createElement(Buddy, { mood: "great" }))).not.toContain("data-play");
  });
});
