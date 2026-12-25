import { createDecipheriv, createECDH, createPublicKey, hkdfSync, verify } from "node:crypto";
import { readFileSync } from "node:fs";
import vm from "node:vm";
import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { areKeys, isCarrier, lock, pushKey, tellBrowser } from "@/lib/web-push";

const un = (s: string) => Buffer.from(s, "base64url");
/** The example in RFC 8291, section 5 and appendix A. */
const RFC = {
  words: "When I grow up, I want to be a watermelon", secret: "yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw", salt: "DGv6ra1nlYgDCS1FRnbzlw",
  to: { p256dh: "BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4", auth: "BTBZMqHH6r4Tts7J_aSIgg" },
  locked: "DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN",
};
/** What a browser does with it. */
function unlock(box: Buffer, me: ReturnType<typeof createECDH>, auth: Buffer) {
  const salt = box.subarray(0, 16), n = box[20]!, theirs = box.subarray(21, 21 + n), rest = box.subarray(21 + n), cut = (from: Buffer, s: Buffer, info: Buffer | string, len: number) => Buffer.from(hkdfSync("sha256", from, s, info, len));
  const root = cut(me.computeSecret(theirs), auth, Buffer.concat([Buffer.from("WebPush: info\0"), me.getPublicKey(), theirs]), 32), d = createDecipheriv("aes-128-gcm", cut(root, salt, "Content-Encoding: aes128gcm\0", 16), cut(root, salt, "Content-Encoding: nonce\0", 12));
  d.setAuthTag(rest.subarray(-16)); const all = Buffer.concat([d.update(rest.subarray(0, -16)), d.final()]); expect(all.at(-1)).toBe(2); return all.subarray(0, -1).toString();
}
const FCM = "https://fcm.googleapis.com/fcm/send/abc";
beforeEach(() => vi.stubEnv("AUTH0_SECRET", "a-secret-only-for-tests"));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

test("words are locked exactly as the standard's own example", () => {
  expect(lock(RFC.words, RFC.to, { salt: un(RFC.salt), secret: un(RFC.secret) }).toString("base64url")).toBe(RFC.locked);
});
test("only the browser it was written for can open it, and no two look alike", () => {
  const me = createECDH("prime256v1"), other = createECDH("prime256v1"), auth = Buffer.alloc(16, 7); me.generateKeys(); other.generateKeys();
  const to = { p256dh: me.getPublicKey("base64url"), auth: auth.toString("base64url") }, words = "Python: कल class नहीं है 😀", a = lock(words, to), b = lock(words, to);
  expect(unlock(a, me, auth)).toBe(words); expect(a.equals(b)).toBe(false); expect(() => unlock(a, other, auth)).toThrow(); expect(a.includes("Python")).toBe(false);
});
test("only the makers of browsers are written to, and only real keys are kept", () => {
  for (const ok of [FCM, "https://updates.push.services.mozilla.com/wpush/v2/x", "https://web.push.apple.com/x", "https://wns2-pn1p.notify.windows.com/w/?token=x"]) expect(isCarrier(ok), ok).toBe(true);
  for (const no of ["http://fcm.googleapis.com/x", "https://fcm.googleapis.com.evil.com/x", "https://evil.com/?fcm.googleapis.com", "https://fcm.googleapis.com:8443/x", "https://a@fcm.googleapis.com/x", "https://evilpush.apple.com/x", "https://127.0.0.1/x", "file:///etc/passwd", ""]) expect(isCarrier(no), no).toBe(false);
  expect(areKeys(RFC.to)).toBe(true); expect(areKeys({ ...RFC.to, auth: "short" })).toBe(false); expect(areKeys({ ...RFC.to, p256dh: RFC.to.auth })).toBe(false);
});
test("each carrier gets a proof it can check, and knows when a browser is gone", async () => {
  const asked: { url: string; headers: Record<string, string> }[] = []; let status = 201;
  vi.stubGlobal("fetch", async (url: string, init: { headers: Record<string, string> }) => { asked.push({ url, headers: init.headers }); return new Response(null, { status }); });
  const note = { title: "Python", body: "No class", href: "/classes/1", tag: "live:a-very-long-name-that-would-not-fit" };
  expect(await tellBrowser(FCM, RFC.to, note)).toBe("sent"); expect(await tellBrowser(FCM, RFC.to, note)).toBe("sent");
  const h = asked[0]!.headers, [, pass, key] = /^vapid t=([^,]+), k=(.+)$/.exec(h.Authorization!)!, [head, claims, sig] = pass!.split("."), pub = un(key!);
  expect(key).toBe(pushKey()); expect(asked[1]!.headers.Authorization).toBe(h.Authorization); expect(h.Topic).toMatch(/^[\w-]{32}$/); expect(h["Content-Encoding"]).toBe("aes128gcm");
  expect(verify("sha256", Buffer.from(`${head}.${claims}`), { key: createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: pub.subarray(1, 33).toString("base64url"), y: pub.subarray(33).toString("base64url") } }), dsaEncoding: "ieee-p1363" }, un(sig!))).toBe(true);
  const said = JSON.parse(un(claims!).toString()) as { aud: string; exp: number; sub: string }; expect(said.aud).toBe("https://fcm.googleapis.com"); expect(said.sub).toMatch(/^https:\/\//); expect(said.exp * 1000).toBeLessThan(Date.now() + 86_400_000);
  status = 410; expect(await tellBrowser(FCM, RFC.to, note)).toBe("gone"); status = 500; const quiet = vi.spyOn(console, "warn").mockImplementation(() => {}); expect(await tellBrowser(FCM, RFC.to, note)).toBe("failed"); quiet.mockRestore();
  asked.length = 0; expect(await tellBrowser("https://evil.com/x", RFC.to, note)).toBe("failed"); vi.stubEnv("AUTH0_SECRET", ""); expect(pushKey()).toBeNull(); expect(await tellBrowser(FCM, RFC.to, note)).toBe("failed"); expect(asked).toEqual([]);
});

/** public/sw.js as a browser runs it, with the pages that are open and the notifications that are up. */
interface Up { title: string; body?: string; tag?: string; data: { href: string; kind?: string; count?: number }; close: () => void }
function worker({ easy = true, pages = [] as { url: string; focused: boolean; focus?: () => void; postMessage?: (m: string) => void }[] } = {}) {
  const on: Record<string, (e: object) => void> = {}, shown: [string, { data: { href: string }; tag?: string; renotify?: boolean }][] = [], opened: string[] = [], tray: Up[] = [];
  const put = (title: string, o: Omit<Up, "title" | "close">) => { const n: Up = { ...o, title, close: () => { const i = tray.indexOf(n); if (i >= 0) tray.splice(i, 1); } }; if (o.tag) tray.find((x) => x.tag === o.tag)?.close(); tray.push(n); };
  const self = { location: { origin: "https://site.example" }, navigator: easy ? { userAgentData: {} } : {}, addEventListener: (n: string, f: (e: object) => void) => { on[n] = f; }, skipWaiting() {}, registration: { getNotifications: async () => [...tray], showNotification: async (t: string, o: never) => { shown.push([t, o]); put(t, o); } }, clients: { claim() {}, matchAll: async () => pages, openWindow: async (u: string) => { opened.push(u); } } };
  vm.runInNewContext(readFileSync("public/sw.js", "utf8"), { self, URL, Boolean });
  const fire = async (name: string, e: object) => { let work: Promise<unknown> | undefined; on[name]!({ ...e, waitUntil: (p: Promise<unknown>) => { work = p; } }); await work; };
  return { shown, opened, tray, tap: (n: Up) => fire("notificationclick", { notification: n }), push: (n: unknown) => fire("push", { data: { json: () => { if (n === "junk") throw new Error("no"); return n; } } }), press: (href?: string) => fire("notificationclick", { notification: { close() {}, data: href && { href } } }) };
}
test("a notification is shown unless the person is looking at what it is about", async () => {
  const note = { title: "Python", body: "Hi", href: "/classes/1", tag: "t" }, at = (path: string, focused = true) => ({ url: `https://site.example${path}`, focused });
  const w = worker(); await w.push(note); await w.push({ ...note, quiet: true }); await w.push("junk"); expect(w.shown.map(([t, o]) => [t, o.data.href, o.renotify])).toEqual([["Python", "https://site.example/classes/1", true], ["Python", "https://site.example/classes/1", false], ["CodeCitadel", "https://site.example/dashboard", undefined]]);
  const same = worker({ pages: [at("/classes/1")] }); await same.push(note); expect(same.shown).toHaveLength(0);
  const away = worker({ pages: [at("/classes/1", false), at("/notes")] }); await away.push(note); expect(away.shown).toHaveLength(1); await away.push({ ...note, card: true }); expect(away.shown).toHaveLength(1);
  // Safari stops a site that shows nothing.
  const strict = worker({ easy: false, pages: [at("/classes/1")] }); await strict.push(note); expect(strict.shown).toHaveLength(1);
});
test("a teacher taking attendance reaches every open page at once, and anything else waits for their next look", async () => {
  const heard: string[] = [], w = worker({ pages: [{ url: "https://site.example/notes", focused: true, postMessage: (m) => void heard.push(m) }, { url: "https://site.example/labs", focused: false, postMessage: (m) => void heard.push(m) }] });
  await w.push({ title: "News", body: "x", href: "/classes/1", tag: "class:1", card: true }); expect(heard).toEqual([]);
  // The card comes up on the page they are looking at, so no notification lies beside it.
  await w.push({ title: "Mark your attendance", body: "x", href: "/classes/1?attendance=1", tag: "roll:1", card: true }); expect([heard, w.shown]).toEqual([["look", "look"], []]);
});
test("a press goes to the page, never over somebody's work and never to another website", async () => {
  let focused = 0; const w = worker({ pages: [{ url: "https://site.example/classes/1?tab=2", focused: false, focus: () => { focused++; } }, { url: "https://site.example/attempts/9", focused: true }] });
  await w.press("https://site.example/classes/1"); expect([focused, w.opened]).toEqual([1, []]); await w.press("https://site.example/messages/2"); await w.press("https://evil.com/x"); await w.press(); expect(w.opened).toEqual(["https://site.example/messages/2", "https://site.example/dashboard", "https://site.example/dashboard"]);
});
test("a burst fills no screen: three from Community stay up, and the rest are one line that counts", async () => {
  const w = worker(), like = (i: number) => ({ title: `U${i} liked your post`, body: "x", href: `/community/${i}`, tag: `like:${i}`, quiet: true, card: true });
  // All of them arrive at the same moment.
  await Promise.all(Array.from({ length: 30 }, (_, i) => w.push(like(i)))); expect(w.tray.map((n) => n.title)).toEqual(["U0 liked your post", "U1 liked your post", "U2 liked your post", "10+ more in Community"]);
  expect(w.tray[3]).toMatchObject({ body: "U29 liked your post", silent: true, data: { count: 27, href: "/community/activity" } });
  // One that is up already is only brought up to date.
  await w.push({ ...like(1), title: "Asha liked your post" }); expect(w.tray).toHaveLength(4); expect(w.tray.at(-1)!.title).toBe("Asha liked your post");
  // A press on the line opens all of them, so nothing is left to clear away by hand.
  await w.push({ title: "Python", body: "Hi", href: "/classes/1" }); await w.tap(w.tray.find((n) => n.data.count)!); expect(w.opened).toEqual(["https://site.example/community/activity"]); expect(w.tray.map((n) => n.title)).toEqual(["Python"]);
});
test("class news, results and messages are always shown, and the oldest makes room", async () => {
  const w = worker(); for (let i = 0; i < 8; i++) await w.push({ title: `News ${i}`, body: "x", href: `/exams/${i}`, tag: `exam:${i}` });
  expect(w.tray.map((n) => n.title).sort()).toEqual(["3 more from CodeCitadel", "News 3", "News 4", "News 5", "News 6", "News 7"]); expect(w.shown.filter(([t]) => t.startsWith("News"))).toHaveLength(8);
  // Likes have their own room. They never push out a result.
  for (let i = 0; i < 9; i++) await w.push({ title: "Like", body: "x", href: "/community/1", tag: `like:${i}`, quiet: true }); expect(w.tray.filter((n) => n.title.startsWith("News"))).toHaveLength(5); expect(w.tray.map((n) => n.title)).toContain("6 more in Community");
});
