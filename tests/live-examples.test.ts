import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { tidyCss, tidyHtml } from "../scripts/notes/tidy";
import { colorLines } from "@/lib/code-color";
import { appPage, livePage } from "@/lib/live-page";
import { notesFor } from "@/lib/notes";
import { bodyFor } from "@/lib/notes-body";
import type { Block } from "@/lib/notes-types";

const flat = (l: Block[]): Block[] => l.flatMap((b) => ("blocks" in b ? [b, ...flat(b.blocks)] : [b]));
const lives = (slug: string) => notesFor(slug)!.chapters.flatMap((c) => flat(bodyFor(slug, c.slug)!.blocks)).filter((b) => b.t === "code" && b.live);

describe("live examples in the notes", () => {
  it("are there in the HTML, CSS and React notes", () => {
    expect(lives("html").length).toBeGreaterThan(30); expect(lives("css").length).toBeGreaterThan(150); expect(lives("react").length).toBeGreaterThan(70);
  });
  it("run no script and load nothing from outside on an HTML or CSS page", () => {
    const page = livePage(`<p>Hi</p><script>alert(1)</script><meta http-equiv="refresh" content="0"><base href="https://x.y"><script>open`, "p{color:red}</style><script>x()</script>");
    expect(page).toContain("default-src 'none'"); expect(page).toContain("<p>Hi</p>"); expect(page).not.toMatch(/alert\(1\)|refresh|x\.y|<script>open/); expect(page.match(/<\/style>/g)).toHaveLength(2);
  });
  it("keep a React example in its own closed frame", () => {
    const page = appPage(`const a = "</script><script>x()";`, "p{}</style>", "window.liveModules={}");
    expect(page).toContain("default-src 'none'"); expect(page).not.toContain("connect-src"); expect(page.match(/<\/script>/g)).toHaveLength(2);
    const frame = readFileSync("src/components/notes-app.tsx", "utf8"); expect(frame).toContain('sandbox="allow-scripts allow-forms"'); expect(frame).not.toContain("allow-same-origin");
  });
});
describe("React code", () => {
  it("is coloured without losing a letter", () => { const code = "const A = () => <b className=\"x\">{n + 1}</b>; // hi"; const l = colorLines(code, "jsx"); expect(l.flat().map(([, t]) => t).join("")).toBe(code); expect(l.flat().some(([k]) => k !== "")).toBe(true); });
});
describe("long lines in the examples", () => {
  it("are broken up without changing what they say", () => {
    const css = ".card { display: grid; gap: 12px; padding: 16px; border: 1px solid #ccc; border-radius: 12px; background: white }", html = `<section><h2>Chai</h2><p>${"A long sentence about tea. ".repeat(6)}</p><a href="#x">Go</a></section>`, bare = (s: string) => s.replace(/[\s;]/g, "");
    expect(tidyCss(css).split("\n").length).toBeGreaterThan(5); expect(bare(tidyCss(css))).toBe(bare(css)); expect(tidyCss("p { color: red }")).toBe("p { color: red }");
    expect(tidyHtml(html).split("\n").every((l) => l.length <= 100)).toBe(true); expect(bare(tidyHtml(html))).toBe(bare(html));
  });
});
