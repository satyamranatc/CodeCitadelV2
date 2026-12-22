const { test } = require("node:test");
const assert = require("node:assert/strict");
const { ROOM, homeOf, shapeOf } = require("./shape.js");
const { firstSize, isNew, isPage, nextUp } = require("./rules.js");

/** What macOS says on each kind of MacBook, in points: the screen's width, the menu bar and the notch between its two sides. */
const MACS = { "Air 13": [1470, 956, 32, 179], "Air 13, more space": [1710, 1112, 37, 208], "Air 15": [1710, 1107, 32, 179], "Pro 14": [1512, 982, 32, 185], "Pro 14, more space": [1800, 1169, 38, 220], "Pro 16": [1728, 1117, 32, 185] };
const display = (width, height, bar, more) => ({ id: 1, internal: true, bounds: { x: 0, y: 0, width, height }, workArea: { x: 0, y: bar, width, height: height - bar }, ...more });
for (const [name, [w, h, top, notch]] of Object.entries(MACS)) test(`${name}: the black shape covers its notch and stays in the middle`, () => {
  const side = (w - notch) / 2, s = shapeOf(display(w, h, top + 1), [{ id: 1, width: w, top, left: Math.ceil(side), right: Math.floor(side) }]);
  assert.deepEqual([s.real, s.width, s.height], [true, notch, top]); assert.ok(Math.abs(s.bounds.x + ROOM.width / 2 - w / 2) <= 1); assert.equal(s.bounds.y, 0);
});
test("without a word from macOS, a tall menu bar still means a notch", () => { const s = shapeOf(display(1512, 982, 38), []); assert.ok(s.real); assert.equal(s.width, 200); });
test("a Mac without a notch, or a second screen, gets a small one", () => {
  const s = shapeOf(display(1440, 900, 24), [{ id: 1, width: 1440, top: 0, left: 0, right: 0 }]); assert.deepEqual([s.real, s.width, s.height], [false, 76, 24]);
  const out = shapeOf({ id: 2, internal: false, bounds: { x: 1470, y: -200, width: 2560, height: 1440 }, workArea: { x: 1470, y: -170, width: 2560, height: 1410 } }, []); assert.equal(out.real, false); assert.deepEqual([out.bounds.x, out.bounds.y], [1470 + 1280 - 340, -200]);
});
test("it lives on the screen with the notch, and moves when the lid is closed", () => {
  const lid = { id: 1 }, desk = { id: 2 }, told = [{ id: 1, top: 32 }, { id: 2, top: 0 }];
  assert.equal(homeOf([desk, lid], desk, told), lid); assert.equal(homeOf([desk], desk, [told[1]]), desk);
});
test("the notch can open our pages only", () => {
  for (const ok of ["/dashboard", "/classes/1?tab=a", "/messages/aethria?say=hi"]) assert.ok(isPage(ok), ok);
  for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)", "", null, 4, ".evil.com"]) assert.ok(!isPage(bad), String(bad));
});
test("only what is new is told, and the plan shows what comes first", () => {
  assert.deepEqual(isNew([{ key: "a" }, { key: "b" }], ["a"]), [{ key: "b" }]); assert.deepEqual(isNew([{ key: "a" }], null), []);
  assert.equal(nextUp([{ at: 30, title: "c" }, { at: 5, title: "a" }, { at: 20, title: "b" }], 10).title, "b"); assert.equal(nextUp([], 0), null);
  assert.deepEqual(nextUp([{ key: "c:1", at: 20, title: "b", body: "See you in 15 minutes.", href: "/x" }], 10), { title: "b", body: "", href: "/x", at: 20 + 15 * 60_000 });
});
test("the first window suits the screen", () => { assert.deepEqual(firstSize({ width: 1470, height: 923 }), { width: 1323, height: 868 }); assert.deepEqual(firstSize({ width: 3840, height: 2100 }), { width: 1520, height: 1000 }); });
