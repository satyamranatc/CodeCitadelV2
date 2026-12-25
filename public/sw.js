/**
 * Shows what the site sends while no page of it is open. It keeps no pages and answers no requests, so nobody can ever get an
 * old version of the site from it.
 */
/** Chrome, Edge, Opera and Samsung's browser. They let a notification go unshown while the person is looking at the site. Others may stop them for that. */
const EASY = Boolean(self.navigator.userAgentData);
const HOME = "/dashboard";
const here = (href) => { try { const u = new URL(href || HOME, self.location.origin); return u.origin === self.location.origin ? u : new URL(HOME, self.location.origin); } catch { return new URL(HOME, self.location.origin); } };

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

/** How many stay up by themselves. The rest are counted in one line, so a busy evening never fills anybody's screen. */
const ROOM = { community: 3, news: 5 };
const MORE = { community: { where: "in Community", href: "/community/activity" }, news: { where: "from CodeCitadel", href: HOME } };
const upTo10 = (n) => (n > 10 ? "10+" : String(n));
const put = (n, data) => self.registration.showNotification(n.title, { body: n.body, icon: "/icon-192.png", data, ...(n.tag && { tag: n.tag, renotify: !n.quiet }) });
/**
 * Likes, replies and follows past the first few only move the number. Class news, results and messages are always shown, and then
 * the oldest one makes room.
 */
async function queue(n, href) {
  const kind = n.quiet ? "community" : "news", all = await self.registration.getNotifications(), at = Date.now();
  const more = all.find((x) => x.tag === `more:${kind}`), up = all.filter((x) => x.data && x.data.kind === kind && x !== more && !(n.tag && x.tag === n.tag)).sort((a, b) => a.data.at - b.data.at);
  const full = up.length >= ROOM[kind];
  if (!full || !n.quiet) await put(n, { href, kind, at });
  if (!full) return;
  const last = n.quiet ? n : up[0], count = ((more && more.data.count) || 0) + 1; if (!n.quiet) up[0].close();
  await self.registration.showNotification(`${upTo10(count)} more ${MORE[kind].where}`, { body: last.title, icon: "/icon-192.png", tag: `more:${kind}`, renotify: false, silent: true, data: { href: MORE[kind].href, kind, at, count } });
}

async function show(data) {
  let n = null;
  try { n = data && data.json(); } catch { /* Not something we wrote. */ }
  if (!n || !n.title) n = { title: "CodeCitadel", body: "Something new is waiting for you.", href: HOME };
  const to = here(n.href), pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  // A teacher is waiting for this one, so open pages are told to look now and not at their next turn.
  if (n.tag && n.tag.startsWith("roll:")) for (const p of pages) p.postMessage("look");
  // They are reading the very page it is about, or the open page slides it in by itself.
  if (EASY && pages.some((p) => p.focused && (n.card || new URL(p.url).pathname === to.pathname))) return;
  // Whatever goes wrong with counting, the news itself is shown.
  await queue(n, to.href).catch(() => put(n, { href: to.href }));
}
/** One after the other. Ten that arrive together would all count the same empty screen otherwise. */
let line = Promise.resolve();
self.addEventListener("push", (e) => { line = line.then(() => show(e.data)).catch(() => {}); e.waitUntil(line); });

/** Goes to a page that is open there already, or opens a new one. It never takes over another page: someone may be writing in it. */
async function open(href) {
  const to = here(href), pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), one = pages.find((p) => new URL(p.url).pathname === to.pathname);
  return one ? one.focus() : self.clients.openWindow(to.href);
}
/** The line that counts the rest opens the page with all of them, so the ones beside it can go too. */
const clear = async (kind) => { for (const x of await self.registration.getNotifications()) if (x.data && x.data.kind === kind) x.close(); };
self.addEventListener("notificationclick", (e) => { const d = e.notification.data || {}; e.notification.close(); e.waitUntil(Promise.all([open(d.href), d.count && clear(d.kind)])); });
