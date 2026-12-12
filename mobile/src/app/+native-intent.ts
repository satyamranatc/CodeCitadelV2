/** Android also hands the sign-in link to the router. lib/auth.tsx finishes that sign-in, so here it just means "home". */
export function redirectSystemPath({ path }: { path: string; initial: boolean }) {
  return /^(codecitadel:\/\/)?\/?auth(\?|#|$)/.test(path) ? "/" : path;
}
