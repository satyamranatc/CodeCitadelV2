import "server-only";

/** How many live connections one person may hold on one server. A laptop, a phone and a few tabs need two each. */
export const MOST_STREAMS = 12;
// Pages and API routes can each load their own copy of this file. The list must be shared between them.
const shared = globalThis as typeof globalThis & { liveDoors?: Map<string, { tab: string; close: () => void }[]> };
const doors = (shared.liveDoors ??= new Map<string, { tab: string; close: () => void }[]>());

/**
 * Counts a new connection. A tab that connects again replaces its own old one, because a phone that changed networks leaves
 * it hanging. Past the limit the oldest is closed, never the new one: that is the one somebody is looking at. Gives back the way out.
 */
export function comeIn(user: string, tab: string, close: () => void) {
  const mine = doors.get(user) ?? [], me = { tab, close };
  doors.set(user, mine);
  for (const old of tab ? mine.filter((d) => d.tab === tab) : []) old.close();
  mine.push(me);
  while (mine.length > MOST_STREAMS) mine[0]!.close();
  return () => { const i = mine.indexOf(me); if (i >= 0) mine.splice(i, 1); if (!mine.length && doors.get(user) === mine) doors.delete(user); };
}
