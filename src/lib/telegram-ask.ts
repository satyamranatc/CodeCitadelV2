/** When a student who hasn't connected Telegram is asked to. It comes back again and again, and only connecting ends it. The window itself is in telegram-ask.tsx. */

/** The page is looked at for a moment first. After it was closed, it is back this much later. */
export const FIRST_MS = 2500, AGAIN_MS = 5 * 60_000;
/** Pages where a window in the way costs something: marks, a battle, a voice being recorded, a live class. Taking an exam and a live class itself lie outside the menu, and the server also says no while an exam is running. */
const NEVER = /^\/(exams\/.|problems\/battle|career\/interview\/.|communication\/[^/]+\/.|companion|join\/|classes\/[^/]+\/live)/;
export const mayAskHere = (path: string) => !NEVER.test(path);
/** How long until it may come. `closed` is when it was last closed in this browser, so another tab or a reload doesn't bring it back sooner. A clock that was turned back doesn't keep it away. */
export const waitFor = (closed: number, now: number) => { const left = closed + AGAIN_MS - now; return left > 0 && left <= AGAIN_MS ? Math.max(FIRST_MS, left) : FIRST_MS; };
