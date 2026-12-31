import { transformSync } from "esbuild";
import { readFileSync } from "node:fs";
import { version } from "react";
import { describe, expect, it } from "vitest";
import { TRACKS } from "@/lib/data-lab";
import { readJsx } from "@/lib/data-lab/jsx";
import goals from "@/lib/data-lab/react-goals.json";
import { reactHas } from "@/lib/data-lab/react-run";
import { REACT_TASKS } from "@/lib/data-lab/react-tasks";
import { REACT_ANSWERS } from "./react-answers";

const read = (code: string) => { const r = readJsx(code); if ("mistake" in r) throw new Error(`${r.mistake.line}: ${r.mistake.text}`); return r.js; };
/** Again and again until nothing gets shorter, because one round makes room for the next. */
const small = (js: string): string => { const next = transformSync(js, { minifyWhitespace: true, minifySyntax: true, target: "esnext" }).code; return next === js ? js : small(next); };
/** The same file, translated by esbuild. Only `import` and `export` are taken away first, because ours are made for the frame. */
const theirs = (code: string) => small(transformSync(code.replace(/^import .*$/gm, "").replace(/^export default (?=function)/gm, ""), { loader: "jsx", jsx: "transform", jsxFactory: "cc$.h", jsxFragment: "cc$.m.react.Fragment", minifyWhitespace: true, target: "esnext" }).code);
const mistake = (code: string) => { const r = readJsx(code); return "mistake" in r ? r.mistake : null; }, app = (jsx: string) => `export default function App() {\n  return (\n    ${jsx}\n  );\n}`;

describe("JSX in the browser", () => {
  it.each(Object.entries(REACT_ANSWERS))("%s: becomes the same code as with esbuild", (_, code) => {
    expect(small(read(code).replace(/^const \{?[^;\n]*=cc\$\.m\.(?:react|dom);/gm, ""))).toBe(theirs(code)); expect(read(code).split("\n")).toHaveLength(code.split("\n").length);
  });
  it.each([
    `<p>Don't stop, it's "fine" // really</p>`, `<p>\n  two words   {" "}\n  <b>and</b> more\n  text\n</p>`, `<A.B x-y="1" {...rest} on={a < b && c > d} />`, `<>{list.map((x) => <li key={x}>{\`a \${<b>{x}</b>} \${x}\`}</li>)}</>`,
    `<p title="a &amp; b">&copy; 2026 &nbsp;&#8377; &lt;ok&gt;</p>`, `<p>{/* nothing */}{a /* here */}</p>`, `<input disabled value='"' /* note */ onChange={(e) => /[/"']/.test(e.target.value)} />`, `<p>{a ? <b>1</b> : <i>2</i>}{a / b / c}</p>`, `<P render={<b />} tag=<i /> />`,
  ])("reads %s as esbuild does", (jsx) => { expect(small(read(app(jsx)))).toBe(theirs(app(jsx))); });
  it("says in plain words what is wrong, and where", () => {
    expect(mistake(app(`<div>\n      <p>Hi\n    </div>`))).toMatchObject({ line: 5, text: expect.stringContaining("`<p>` from line 4 is still open") });
    expect(mistake(app(`<div>\n      <p>Hi</p>`))).toMatchObject({ line: 3, text: expect.stringContaining("never closed") });
    expect(mistake(app("<b>1</b>\n    <b>2</b>"))).toMatchObject({ line: 4, text: expect.stringContaining("only one can come back") });
    expect(mistake(app(`<p>one<br>two</p>`))).toMatchObject({ line: 3, text: expect.stringContaining("`<br />`") });
    expect(mistake(app(`<p class=red>x</p>`))?.text).toContain("needs quotes or curly brackets"); expect(mistake(app("<!-- x -->"))).toBeTruthy();
    expect(mistake(`import { usestate } from "react";\n${app("<b/>")}`)?.text).toContain("Did you mean `useState`?"); expect(mistake(`import x from "axios";\n${app("<b/>")}`)?.text).toContain("Only `react`"); expect(mistake("function App() { return <b/>; }")?.text).toContain("export default");
    expect(mistake(`export default function App() {\n  if (a) {\n  return <b/>;\n}`)).toMatchObject({ line: 1, text: expect.stringContaining("never closed") }); expect(mistake(`${app("<b/>")}\n}`)).toMatchObject({ line: 6 });
  });
  it("looks at the code and not at its words", () => { const code = app(`<p>I don't use .map( here, that's fine</p>`); expect(reactHas(code, "\\.map\\(")).toBe(false); expect(reactHas(app("<p>It's {l.map((x) => <b key={x} />)}</p>"), "\\.map\\(")).toBe(true); });
});
describe("React practice", () => {
  it("has a model answer and a picture for every question, and a level for each", () => {
    const ids = REACT_TASKS.map((t) => t.id); expect(new Set(ids).size).toBe(ids.length); expect(ids.every((id) => id.startsWith("react-"))).toBe(true); expect(Object.keys(REACT_ANSWERS).toSorted()).toEqual(ids.toSorted()); expect(Object.keys(goals)).toEqual(ids);
    expect([...new Set(REACT_TASKS.map((t) => t.level))]).toEqual(TRACKS.react.levels.map((l) => l.level));
    for (const t of REACT_TASKS) { expect(t.hints.length, t.id).toBeGreaterThanOrEqual(2); expect(t.checks.length, t.id).toBeGreaterThan(0); expect(t.checks.length, t.id).toBeLessThan(12); for (const c of t.checks) { expect(Boolean(c.test) || Boolean(c.uses), t.id).toBe(true); if (c.uses) expect(reactHas(REACT_ANSWERS[t.id]!, c.uses), `${t.id}: ${c.label}`).toBe(true); } }
  });
  it("speaks in plain words, without long dashes", () => { for (const t of REACT_TASKS) expect([t.title, t.ask, ...t.hints, ...t.checks.flatMap((c) => [c.label, c.note])].join(" ").replace(/`[^`]*`/g, ""), t.id).not.toMatch(/[—–]| - /); });
  it("runs the React this project has installed", () => { expect(readFileSync("public/react-practice.js", "utf8").slice(0, 60), "run npm run practice:react -- --write").toContain(`React ${version},`); });
});
