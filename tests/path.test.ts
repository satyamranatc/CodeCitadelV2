import { expect, test } from "vitest";
import { PATHS } from "@/lib/path";
import { empty, reached, type } from "@/lib/path/git";
import { BOARD, KEYS, SHORTCUT } from "@/lib/path/keys";
import { boot, floatBits, fullAdder, lookups, signed, tick, toBits, unsigned, walk } from "@/lib/path/machine";
import { chapterOpen, chaptersOf, levelKey, levelOpen, mixed, nextStop, tally, testOf, textOf } from "@/lib/path/rules";
import { ICON } from "@/components/net-icons";

const all = PATHS.flatMap((p) => chaptersOf(p).map((x) => ({ ...x, p })));

test("every course has levels of three chapters, Git one more than most, Shortcuts two, the maths of AI six of four, with addresses of their own", () => {
  for (const p of PATHS) { expect(p.levels.length).toBe(p.id === "git" ? 5 : p.id === "ai-maths" ? 6 : p.id === "shortcuts" ? 2 : 4); for (const l of p.levels) expect(l.chapters.length).toBe(p.id === "ai-maths" ? 4 : 3); const s = chaptersOf(p).map((x) => x.c.slug); expect(new Set(s).size).toBe(s.length); expect(s.some((x) => x.startsWith("level-") || /[.$]/.test(x))).toBe(false); }
});
test("every question has four different answers and a reason", () => {
  for (const { c } of all) { expect(c.test.length, c.slug).toBe(5); for (const q of [...c.test, ...c.steps.filter((s) => s.kind === "check")]) { expect(new Set(q.a).size, q.q).toBe(4); expect(q.why.length).toBeGreaterThan(12); } }
});
test("every Git task is open at the start, and its tips lead to the goal", () => {
  let n = 0;
  for (const { c } of all) for (const s of c.steps) if (s.kind === "scene" && s.stage?.v === "git") {
    n++; const { start = [], goal, tips } = s.stage; let r = empty();
    for (const l of start) { const x = type(r, l); expect(x.bad && !/CONFLICT/.test(x.out), `${s.title}: ${l}: ${x.out}`).toBeFalsy(); r = x.repo; }
    expect(reached(r, goal), `${s.title} is done before it begins`).toBe(false);
    for (const l of tips) r = type(r, l).repo;
    expect(reached(r, goal), `${s.title}: the tips don't reach the goal`).toBe(true);
  }
  expect(n).toBeGreaterThan(20);
});
test("drawings point at machines and icons that exist", () => {
  for (const { c } of all) for (const s of c.steps) if (s.kind === "scene" && s.stage) {
    const st = s.stage;
    if (st.v === "wire") { for (const [, i] of st.actors) expect(ICON[i], i).toBeTruthy(); for (const [a, b] of st.steps) expect(Math.max(a, b)).toBeLessThan(st.actors.length); }
    if (st.v === "net") { const ids = st.nodes.map((n) => n[0]); for (const n of st.nodes) expect(ICON[n[2]], n[2]).toBeTruthy(); const linked = new Set(st.links.flatMap(([a, b]) => [`${a}${b}`, `${b}${a}`])); for (const r of st.routes) r.path.forEach((x, i) => { expect(ids).toContain(x); if (i) expect(linked.has(`${r.path[i - 1]}${x}`), `${s.title}: ${r.path[i - 1]} ${x}`).toBe(true); }); }
  }
});
test("the small machines calculate correctly", () => {
  const end = (p: (string | number)[]) => { let c = boot(p); for (let i = 0; i < 200 && !c.done; i++) c = tick(c); return c; };
  expect(end(["LOAD 5", "ADD 6", "STORE 7", "HALT", "", 12, 30, 0]).memory[7]).toBe(42); const loop = end(["LOAD 6", "JZ 4", "SUB 7", "JUMP 1", "HALT", "", 3, 1]); expect([loop.done, loop.a]).toEqual([true, 0]);
  for (const n of [-128, -5, -1, 0, 100, 127]) expect(signed(toBits(n))).toBe(n); expect(unsigned(toBits(255))).toBe(255); expect(fullAdder(true, true, true)).toEqual({ sum: true, carry: true });
  const miss = (w: "rows" | "columns") => lookups(walk(w)).filter((l) => !l.hit).length; expect([miss("rows"), miss("columns")]).toEqual([16, 64]); expect(floatBits(0.1).stored).not.toBe(0.1); expect(floatBits(-2).sign).toBe("1");
});
test("chapters open one after the other, and a level test can be taken at once", () => {
  const p = PATHS[0]!, [a, b] = p.levels[0]!.chapters; expect([chapterOpen(p, {}, 0, 0), chapterOpen(p, {}, 0, 1), levelOpen({}, 1), levelOpen({}, 1, true)]).toEqual([true, false, false, true]);
  expect(chapterOpen(p, { [a!.slug]: 0.6 }, 0, 1)).toBe(true); expect(nextStop(p, { [a!.slug]: 1 })!.key).toBe(b!.slug); expect(levelOpen({ [levelKey(0)]: 6 / 9 }, 1)).toBe(true); expect(nextStop(p, { [levelKey(0)]: 1 })!.level).toBe(1); expect(tally(p, { [levelKey(0)]: 1 }).got).toBe(4);
});
test("answers are mixed the same way for the same seed, and the guide gets words", () => {
  const p = PATHS[1]!, c = p.levels[0]!.chapters[0]!.test[0]!, m = mixed(c, "x"); expect(mixed(c, "x")).toEqual(m); expect(m.a[m.right]).toBe(c.a[0]); expect(testOf(p.levels[0]!, "x").length).toBe(9); const places = new Set(all.flatMap(({ c }) => c.test.map((q) => mixed(q, "s").right))); expect(places.size).toBe(4);
  for (const { c } of all) c.steps.forEach((_, i) => expect(textOf(c, i).length).toBeGreaterThan(20));
});

test("every shortcut is on the keyboard, and every one is taught", () => {
  expect(new Set(KEYS.map((k) => k.id)).size).toBe(KEYS.length); const taught = new Set<string>();
  for (const k of KEYS) for (const os of ["win", "mac"] as const) for (const key of k[os] ?? []) expect(BOARD[os].flat().map(([x]) => x), `${k.id} on ${os}: ${key}`).toContain(key);
  for (const { c, p } of all) for (const s of c.steps) if (s.kind === "scene" && s.stage?.v === "keys") for (const id of s.stage.ids) { expect(SHORTCUT[id], id).toBeTruthy(); if (p.id === "shortcuts") taught.add(id); }
  expect(KEYS.map((k) => k.id).filter((id) => !taught.has(id))).toEqual([]);
});
test("a picture has steps for both computers, and its ring is on something that is drawn", () => {
  const parts = ["bar", "side", "editor", "tab", "term", "status", "palette", "menu", "ask", "folder", "newfile", "play", "bad", "gear", "ext", "git", "row", "files", "search", "run"]; let n = 0;
  for (const { c } of all) for (const s of c.steps) if (s.kind === "scene" && s.stage?.v === "pics") for (const list of [s.stage.win, s.stage.mac]) { expect(list.length, s.title).toBeGreaterThan(0); for (const { say, d } of list) {
    n++; expect(say.length).toBeGreaterThan(15); const r = d.ring; if (!r) continue;
    const ok = d.w === "code" ? parts.includes(r) || d.files?.includes(r) : d.w === "web" ? (r === "button" ? d.buttons : r === "saved" ? d.saved : true) : d.w === "folder" ? r === "title" || d.items.some((i) => i[1] === r) : d.w === "box" ? d.buttons.includes(r) || d.ticks?.some((t) => t[0] === r) : true;
    expect(ok, `${s.title}: ${r}`).toBeTruthy(); if (d.w === "code") { if (r === "term") expect(d.term).toBeTruthy(); if (r === "tab") expect(d.tab).toBeTruthy(); if (r === "play") expect(d.tab?.endsWith(".py")).toBe(true); if (["palette", "menu", "ask"].includes(r)) expect(d[r as "menu"], s.title).toBeTruthy(); }
  } }
  expect(n).toBeGreaterThan(80);
});
