/** The address of a page as it may be counted: which page it is, never whose. Ids, codes and everything after the ? are left out. */
export function plainAddress(url: string) {
  const u = new URL(url), path = u.pathname.replace(/[\da-f]{24}/gi, "[id]").replace(/^\/(verify|join)\/.+/, "/$1/[code]");
  return u.origin + path;
}
