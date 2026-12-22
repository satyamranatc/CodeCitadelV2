const { createHash, randomBytes } = require("node:crypto");

/** The one website this app shows. Only a copy started by hand from the code can be pointed at another one. */
const SITE = (process.defaultApp && process.env.CC_SITE) || "https://www.codecitadel.in";
const parse = (url) => { try { return new URL(url); } catch { return null; } };
const isOurs = (url) => parse(url)?.origin === SITE;
/** Web and mail links go to the person's own browser. Anything else, like file: or a program's own address, is dropped. */
const mayOpenOutside = (url) => ["https:", "mailto:"].includes(parse(url)?.protocol);
/** Signing in and out never happens inside this window. */
const isSignIn = (url) => isOurs(url) && ["/login", "/auth/login", "/auth/logout"].includes(parse(url).pathname);
const isSignOut = (url) => isOurs(url) && parse(url).pathname === "/auth/logout";
/** Camera, microphone and screen for live classes, interviews and the coach, full screen and copying. Only for our own pages. */
const ALLOWED = new Set(["media", "display-capture", "fullscreen", "clipboard-sanitized-write", "notifications"]);
const mayUse = (permission, url) => ALLOWED.has(permission) && isOurs(url);

/** A secret is made here and only its hash goes out, so the code that comes back is useless to anyone else. */
function newSignIn() {
  const verifier = randomBytes(32).toString("base64url"), state = randomBytes(16).toString("base64url");
  return { verifier, state, url: `${SITE}/app/connect?challenge=${createHash("sha256").update(verifier).digest("base64url")}&state=${state}` };
}
/** The size and place the window had last time, unless that screen is gone. */
function lastPlace(saved, screens) {
  const { x, y, width, height } = saved ?? {};
  if (![x, y, width, height].every(Number.isInteger) || width < 380 || height < 560) return {};
  const seen = screens.some((s) => x + width > s.x + 80 && x < s.x + s.width - 80 && y >= s.y - 10 && y < s.y + s.height - 80);
  return seen ? { x, y, width, height } : { width, height };
}
/** The parts of the site worth a menu line and a shortcut. */
const PLACES = [["Home", "/dashboard"], ["Classes", "/classes"], ["Exams", "/exams"], ["Community", "/community"], ["Messages", "/messages"], ["Courses", "/learn"], ["Practice", "/problems"], ["Labs", "/labs"], ["Notes", "/notes"]];
/** The code from codecitadel://auth, when it answers the sign-in this app began. */
function codeFrom(link, state) {
  const u = parse(link);
  if (!state || u?.protocol !== "codecitadel:" || u.host !== "auth" || u.searchParams.get("state") !== state) return null;
  return u.searchParams.get("code");
}
/** A page of ours, as the notch may ask for it: a path and nothing that could lead elsewhere. */
const isPage = (page) => typeof page === "string" && /^\/(?![\/\\])/.test(page) && isOurs(`${SITE}${page}`);
/** What hasn't been told yet. */
const isNew = (news, seen) => (seen ? news.filter((n) => !seen.includes(n.key)) : []);
/** The next thing on the plan. A class's reminder comes a quarter of an hour early, so its real time is given back. */
const EARLY = 15 * 60_000;
const nextUp = (later, now) => { const r = later.filter((x) => x.at > now).sort((a, b) => a.at - b.at)[0]; return r ? { title: r.title, body: r.body === "See you in 15 minutes." ? "" : r.body, href: r.href, at: r.key?.startsWith("c:") ? r.at + EARLY : r.at } : null; };
/** A first window that suits the screen: roomy on a 16 inch Mac, and never larger than a 13 inch one. */
const firstSize = ({ width, height }) => ({ width: Math.round(Math.min(1520, Math.max(380, width * 0.9))), height: Math.round(Math.min(1000, Math.max(560, height * 0.94))) });
module.exports = { isPage, isNew, nextUp, EARLY, firstSize, SITE, isOurs, isSignIn, isSignOut, mayOpenOutside, mayUse, newSignIn, codeFrom, lastPlace, PLACES };
