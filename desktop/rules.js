const { createHash, randomBytes } = require("node:crypto");

/** The one website this app shows. */
const SITE = "https://www.codecitadel.in";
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
module.exports = { SITE, isOurs, isSignIn, isSignOut, mayOpenOutside, mayUse, newSignIn, codeFrom, lastPlace, PLACES };
