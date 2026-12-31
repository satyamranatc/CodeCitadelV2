import { runInContext, createContext } from "node:vm";
import { describe, expect, it } from "vitest";
import { TRACKS, type JsTask } from "@/lib/data-lab";
import { guardLoops, hasPattern, jsPage, judgeJs, mask, withGiven, type JsMessage } from "@/lib/data-lab/js-run";
import { JS_TASKS } from "@/lib/data-lab/js-tasks";
import { JS_ANSWERS } from "./js-answers";

/** The little that the pretend clock needs of a MessageChannel. Node's own would keep the test open. */
class Channel { port1: { onmessage?: () => void } = {}; port2 = { postMessage: () => void setImmediate(() => this.port1.onmessage?.()) }; }
/** Runs the script of a page without a browser: enough for every question that has no HTML. The others run in Chrome, with `npm run practice:js`. */
const open = (page: string, mark: string) => new Promise<NonNullable<JsMessage["done"]> | null>((ready) => {
  const hear: Record<string, ((e: object) => void)[]> = {}, body = { append: (s: { run?: () => void }) => s.run?.() };
  const box: Record<string, unknown> = { console: {}, setTimeout, setInterval, clearTimeout, clearInterval, performance, Response, MessageChannel: Channel, addEventListener: (k: string, f: (e: object) => void) => (hear[k] ??= []).push(f) };
  const wrong = (e: unknown, line = 0) => hear.error?.forEach((f) => f({ message: `Uncaught ${String(e)}`, error: e, lineno: line, preventDefault() {} }));
  box.window = box; box.parent = { postMessage: (m: JsMessage) => { if (m.mark === mark && m.done) ready(JSON.parse(JSON.stringify(m.done))); } };
  box.document = { body, currentScript: null, createElement: () => { const s = { textContent: "", remove() {}, run() { try { runInContext(s.textContent, context, { filename: "student.js" }); } catch (e) { wrong(e, Number(/student\.js:(\d+)/.exec(String((e as Error)?.stack))?.[1] ?? 0)); } } }; return s; } };
  const context = createContext(box);
  // A loop is given a tenth of a second here, so that the test is quick.
  runInContext(page.split("<script>")[1]!.split("</script>")[0]!.replace("> 1200", "> 100"), context); hear.load?.forEach((f) => f({}));
});
const task = (id: string) => JS_TASKS.find((t) => t.id === id)!, judge = (id: string, code: string) => judgeJs(task(id), code, open), marks = async (id: string, code: string) => (await judge(id, code)).checks.map((c) => c.ok);

describe("the questions", () => {
  it("has levels in order, ids of its own and an answer for every question", () => {
    expect(new Set(JS_TASKS.map((t) => t.id)).size).toBe(JS_TASKS.length); expect(JS_TASKS.every((t) => t.id.startsWith("js-"))).toBe(true);
    expect([...new Set(JS_TASKS.map((t) => t.level))]).toEqual(TRACKS.javascript.levels.map((l) => l.level));
    expect(Object.keys(JS_ANSWERS).toSorted()).toEqual(JS_TASKS.map((t) => t.id).toSorted());
    for (const t of JS_TASKS) { expect(t.hints.length, t.id).toBeGreaterThanOrEqual(2); expect(t.checks.length, t.id).toBeGreaterThan(0); for (const c of t.checks) { expect(Boolean(c.test) !== Boolean(c.uses), `${t.id}: ${c.label}`).toBe(true); expect(c.label.split("`").length % 2, `${t.id}: ${c.label}`).toBe(1); } }
  });
  it("speaks in plain words, without long dashes", () => { for (const t of JS_TASKS) expect([t.title, t.ask, ...t.hints, ...t.checks.flatMap((c) => [c.label, c.note])].join(" ").replace(/`[^`]*`/g, ""), t.id).not.toMatch(/[–—]| - /); });
  it.concurrent.each(JS_TASKS.filter((t) => !t.html).map((t) => [t.id, t] as const))("%s: the model answer passes, and the starting code doesn’t", async (id, t: JsTask) => {
    const right = await judgeJs(t, JS_ANSWERS[id]!, open); expect(right.checks.filter((c) => !c.ok)).toEqual([]);
    for (const code of [t.starter, ""]) expect((await judgeJs(t, code, open)).checks.every((c) => c.ok)).toBe(false);
  });
});

describe("typical mistakes", () => {
  it("finds an answer that only fits the example", async () => {
    expect(await marks("js-if", `const marks = 72;\nconsole.log("Pass");`)).toEqual([true, true, false, true]);
    expect(await marks("js-sum", `const n = 100;\nlet total = 5050;\nconsole.log(total);`)).toEqual([true, true, true, false]);
    expect((await judge("js-if", `console.log("Pass");`)).checks[2]!.note).toContain("Keep the line that starts with marks");
  });
  it("tells what came out instead", async () => {
    expect((await judge("js-fn-gst", "function withGst(price) { return price; }")).checks[1]!.note).toBe("It should be 118, and yours is 100.");
    expect((await judge("js-fn-gst", "")).checks[1]!.note).toBe("withGst is not defined."); expect((await judge("js-hello", `console.log("namaste")`)).checks[1]!.note).toContain("Your console says: namaste");
    expect((await judge("js-fn-greet", "function greet(name) { console.log(name); }")).checks[1]!.note).toBe("Did you write return? It should be 'Hello, Asha!', and yours is undefined.");
  });
  it("stops loops that never end, wherever they are", async () => {
    for (const loop of ["while (true) {}", "while (true);", "for (;;) {}", "for (let i = 0; i >= 0; i++) {}", "do { } while (true)", "const l = [1]; for (const x of l) l.push(x);"]) { const r = await judge("js-hello", `console.log("Namaste, Indore!");\n${loop}`); expect(r.checks[0], loop).toMatchObject({ ok: false, note: expect.stringMatching(/never ends.*\(line 2\)/) }); }
    expect((await judge("js-fn-prime", "function isPrime(n) { while (n) {} }")).checks[1]!.note).toContain("never ends");
  });
  it("gives the browser's own words and the line for a mistake", async () => {
    expect((await judge("js-hello", `const a = 1;\n\nconsole.log(b);`)).error).toEqual({ text: "ReferenceError: b is not defined", line: 3 });
    const typo = await judge("js-hello", `console.log("a";`); expect(typo.error!.text).toMatch(/^SyntaxError/); expect(typo.lines).toEqual([]);
    expect((await judge("js-hello", "for (const x of 5) {}")).error!.text).toBe("TypeError: 5 is not iterable");
  });
  it("prints values the way a console does", async () => {
    const said = async (code: string) => (await judge("js-hello", code)).lines;
    expect(await said(`console.log({ name: "Asha", marks: [1, "a"], "two words": null }, [undefined, true], () => 1)`)).toEqual(["{name: 'Asha', marks: [1, 'a'], 'two words': null} [undefined, true] ƒ ()"]);
    expect(await said(`class Pen { constructor() { this.ink = new Set([1]); } }\nconsole.log(new Pen(), Pen, new Map([["a", 1]]), new Error("no"))`)).toEqual(["Pen {ink: Set(1) {1}} class Pen Map(1) {'a' => 1} Error: no"]);
    expect(await said(`const a = {}; a.me = a; console.log(a, "x\\ny", ["x\\ny"], 10n, -0)`)).toEqual(["{me: [Circular]} x\ny ['x\\ny'] 10n -0"]);
  });
});

describe("reading the code", () => {
  it("hides words, notes and patterns, and keeps every place", () => {
    const code = "const a = 'for (;;)'; // while (x)\nconst b = `x ${ c + `y ${d}` } while`; /* for */ const e = /while(\\/)[/'\"]/g; const f = 4 / 2 / 1;", m = mask(code);
    expect(m).toHaveLength(code.length); expect(m).not.toMatch(/while|for/); expect(m).toContain("c + `"); expect(m).toContain("${d}"); expect(m).toContain("const f = 4 / 2 / 1;"); expect(m.split("\n")).toHaveLength(2);
  });
  it("asks in every loop and leaves the rest alone", () => {
    expect(guardLoops("while (a) b();")).toBe("while (cc$.g(),a) b();"); expect(guardLoops("for (let i = 0; i < 3; i++) {}")).toBe("for (let i = 0;cc$.g(), i < 3; i++) {}"); expect(guardLoops("for (;;) {}")).toBe("for (;cc$.g(),true;) {}");
    expect(guardLoops("for (const [a, b] of f(x)) {}")).toBe("for (const [a, b] of cc$.o( f(x))) {}"); expect(guardLoops("for (const k in x) {}")).toBe("for (const k in x) {}");
    for (const same of ["Symbol.for (x)", "'while (a)'", "const format = (a) => a; format(1);", "waitfor (a)"]) expect(guardLoops(same)).toBe(same);
  });
  it("puts other values into the names of a question", () => {
    expect(withGiven("const a = [\n  1,\n  2,\n]; f(a);\nlet b = 'x;y'\nf(b)", { a: "[3]", b: "4" })).toBe("const a = [3]; f(a);\nlet b = 4\nf(b)"); expect(withGiven("let c = 1;", { a: "2" })).toBeNull();
    expect(hasPattern("// map(\n'.map('", "\\.map\\(")).toBe(false);
  });
  it("can't be left by code that ends the script", () => { const page = jsPage({}, "const a = '</script><img src=x>'; // <!-- <script>", { mark: "M" }); expect(page.match(/<\/script>/g)).toHaveLength(1); expect(page).not.toContain("<img"); expect(page).toContain("default-src 'none'"); });
});
