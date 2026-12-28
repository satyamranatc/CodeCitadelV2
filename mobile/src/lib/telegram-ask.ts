/** When the app asks a student to connect Telegram. The website keeps the same times in its own telegram-ask.ts, and a test there compares the two. The window itself is in components/telegram.tsx. */

/** The screen is looked at for a moment first. After it was closed, it is back this much later. */
export const FIRST_MS = 2500, AGAIN_MS = 5 * 60_000;
/** Never over an exam, or over a class, where the live class is one of the tabs. Never where somebody writes, either. */
const NEVER = /^\/(exams\/.|classes\/[^/]+$|messages\/.|community\/new)/;
export const mayAskHere = (path: string) => !NEVER.test(path);
/** How long until it may come. `closed` is when it was last closed on this phone. A clock that was turned back doesn't keep it away. */
export const waitFor = (closed: number, now: number) => { const left = closed + AGAIN_MS - now; return left > 0 && left <= AGAIN_MS ? left : 0; };
