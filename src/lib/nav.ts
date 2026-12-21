/** Pages that need the width: editors, chats, boards and big tables. The menu folds to icons there. */
const WIDE = [
  /^\/(labs|lectures|problems|data-lab|design|messages|question-bank|students)(\/|$)/,
  /^\/exams\/(new$|[^/]+\/(monitor|questions|results)$)/,
  /^\/classes\/[^/]+\/(live|lectures|grades|attendance|labs)(\/|$)/,
  /^\/learn\/[^/]+\/./,
  /^\/career\/resume\/./,
];
export const isWide = (path: string) => WIDE.some((p) => p.test(path));

/** What someone chose with the arrow, kept apart for wide pages and the rest: "1" is folded, "0" is open. */
export const MENU_COOKIE = "menu";
export interface MenuChoice { wide: boolean; rest: boolean }
const FIRST: MenuChoice = { wide: true, rest: false };
export const readMenu = (saved?: string): MenuChoice => (/^[01]{2}$/.test(saved ?? "") ? { wide: saved![0] === "1", rest: saved![1] === "1" } : FIRST);
export const writeMenu = (c: MenuChoice) => `${Number(c.wide)}${Number(c.rest)}`;

const AUTH_PREFIXES = ["/login", "/onboarding", "/name", "/verify-email", "/pending", "/auth"];

/** Validates an internal redirect target so open-redirect and auth-loop paths are rejected. */
export function safeReturnTo(raw?: string | null, fallback = "/dashboard"): string {
  // A browser drops tabs and reads "\" as "/", so "/<tab>/evil.com" would leave this website. None of these belong in an address of ours.
  if (!raw || !raw.startsWith("/") || /[\u0000-\u0020\u007f\\]/.test(raw)) return fallback;
  const path = raw.split(/[?#]/)[0]!;
  if (path.includes("//") || new URL(raw, "https://here.invalid").pathname !== path) return fallback;
  if (AUTH_PREFIXES.some((p) => path === p || path.startsWith(`${p}/`))) return fallback;
  return raw;
}

/** Appends a validated `returnTo` query parameter to an internal auth route. */
export function withReturnTo(path: string, returnTo?: string | null): string {
  const safe = safeReturnTo(returnTo, "");
  if (!safe) return path;
  return `${path}${path.includes("?") ? "&" : "?"}returnTo=${encodeURIComponent(safe)}`;
}

/** The two halves of the Exams page. */
export const EXAM_TABS = [{ href: "/exams", label: "Exams" }, { href: "/exams/lectures", label: "Lectures" }];
