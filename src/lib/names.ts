const TITLE = /^(?:dr|mr|mrs|ms|miss|er|prof|shri|smt)\.?$/i;
/** What somebody is called by: the first real word of their name, without a title or a single letter. */
export const firstName = (name: string) => name.trim().split(/\s+/).find((w) => w.replace(/[^\p{L}]/gu, "").length > 1 && !TITLE.test(w)) ?? name.trim();
/** A teacher's name with the respect it is owed. "Ji" is right for everybody, so nothing has to be guessed about them. */
export const withJi = (name: string) => `${firstName(name)} ji`;
