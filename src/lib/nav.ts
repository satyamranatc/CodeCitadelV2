/** Pages that need the width: editors, chats, boards and big tables. The menu folds to icons there. */
const WIDE = [
  /^\/(labs|problems|data-lab|design|messages|question-bank|students)(\/|$)/,
  /^\/exams\/(new$|[^/]+\/(monitor|questions|results)$)/,
  /^\/classes\/[^/]+\/(live|grades|attendance|labs)(\/|$)/,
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
