const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createHash } = require("node:crypto");
const r = require("./rules.js");

test("only our own address counts as ours", () => {
  assert.ok(r.isOurs("https://www.codecitadel.in/exams"));
  for (const bad of ["http://www.codecitadel.in/", "https://codecitadel.in.evil.com/", "https://www.codecitadel.in@evil.com/", "https://www.codecitadel.in:8443/", "file:///C:/x", "nonsense"]) assert.ok(!r.isOurs(bad), bad);
});
test("only web and mail links leave the app", () => {
  assert.ok(r.mayOpenOutside("https://github.com/")); assert.ok(r.mayOpenOutside("mailto:a@b.in"));
  for (const bad of ["file:///C:/Windows/System32/calc.exe", "ms-msdt:/id", "javascript:alert(1)", "http://a.b", "\\\\server\\share"]) assert.ok(!r.mayOpenOutside(bad), bad);
});
test("the camera and microphone are for our pages only", () => {
  assert.ok(r.mayUse("media", "https://www.codecitadel.in/interview")); assert.ok(!r.mayUse("media", "https://onecompiler.com/")); assert.ok(!r.mayUse("geolocation", "https://www.codecitadel.in/"));
});
test("the window comes back where it was, but never off the screen", () => {
  const one = [{ x: 0, y: 0, width: 1440, height: 900 }], place = { x: 100, y: 50, width: 1200, height: 800 };
  assert.deepEqual(r.lastPlace(place, one), place); assert.deepEqual(r.lastPlace({ ...place, x: 3000 }, one), { width: 1200, height: 800 });
  for (const bad of [null, {}, { ...place, width: 10 }, { ...place, x: "1" }]) assert.deepEqual(r.lastPlace(bad, one), {});
});
test("the screen can be shared by our pages only", () => {
  assert.ok(r.mayUse("display-capture", "https://www.codecitadel.in/live/1")); assert.ok(!r.mayUse("display-capture", "https://evil.com/"));
});
test("a sign-in sends out a hash and takes back only its own answer", () => {
  const s = r.newSignIn(), u = new URL(s.url);
  assert.equal(u.searchParams.get("challenge"), createHash("sha256").update(s.verifier).digest("base64url")); assert.ok(!s.url.includes(s.verifier));
  assert.equal(r.codeFrom(`codecitadel://auth?code=abc&state=${s.state}`, s.state), "abc"); assert.equal(r.codeFrom(`codecitadel://auth/?code=abc&state=${s.state}`, s.state), "abc");
  for (const bad of ["codecitadel://auth?code=abc&state=other", `codecitadel://other?code=abc&state=${s.state}`, `https://auth/?code=abc&state=${s.state}`, "--flag"]) assert.equal(r.codeFrom(bad, s.state), null);
  assert.equal(r.codeFrom("codecitadel://auth?code=abc&state=", ""), null);
});
