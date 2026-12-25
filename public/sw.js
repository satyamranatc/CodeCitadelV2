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

async function show(data) {
  let n = null;
  try { n = data && data.json(); } catch { /* Not something we wrote. */ }
  if (!n || !n.title) n = { title: "CodeCitadel", body: "Something new is waiting for you.", href: HOME };
  const to = here(n.href), pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
  // They are reading the very page it is about, or the open page slides it in by itself.
  if (EASY && pages.some((p) => p.focused && (n.card || new URL(p.url).pathname === to.pathname))) return;
  await self.registration.showNotification(n.title, { body: n.body, icon: "/icon-192.png", data: { href: to.href }, ...(n.tag && { tag: n.tag, renotify: !n.quiet }) });
}
self.addEventListener("push", (e) => e.waitUntil(show(e.data)));

/** Goes to a page that is open there already, or opens a new one. It never takes over another page: someone may be writing in it. */
async function open(href) {
  const to = here(href), pages = await self.clients.matchAll({ type: "window", includeUncontrolled: true }), one = pages.find((p) => new URL(p.url).pathname === to.pathname);
  return one ? one.focus() : self.clients.openWindow(to.href);
}
self.addEventListener("notificationclick", (e) => { e.notification.close(); e.waitUntil(open(e.notification.data && e.notification.data.href)); });
