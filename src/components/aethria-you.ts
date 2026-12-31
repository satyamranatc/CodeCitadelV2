import { known } from "./signed-in";
import type { You } from "@/server/aethria-you";

export type { You };
export const NOBODY: You = { you: "", ask: false, jokes: [] };
/** Kept in this page only: signing in as somebody else loads a new one, so nobody is ever called by another person's name. */
let had: { at: number; you: You } | null = null, coming: Promise<You> | null = null;
/** `sure` is for a page only somebody signed in can see. Elsewhere a stranger is never asked about. */
export function aboutYou(sure = false): Promise<You> {
  if (!sure && !known()) return Promise.resolve(NOBODY);
  if (had && Date.now() - had.at < 600_000) return Promise.resolve(had.you);
  return (coming ??= fetch("/api/aethria/you", { signal: AbortSignal.timeout(5000), priority: "low" }).then(async (r) => { if (!r.ok) return NOBODY; had = { at: Date.now(), you: (await r.json()) as You }; return had.you; }).catch(() => NOBODY).finally(() => { coming = null; }));
}
/** They have just said how they want to be called. */
export const calledNow = (you: string) => { had = { at: had?.at ?? Date.now(), you: { ...(had?.you ?? NOBODY), you, ask: false } }; };
