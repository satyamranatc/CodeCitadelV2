/** Finds code in what somebody posted, also when it was pasted among the words and not into the code box. */

const LINE = [
  /^\s*(?:for|if|elif|while|def|class|with|except|try|else|finally)\b[^.?!]*:\s*(?:#.*)?$/, /^\s*(?:from\s+[\w.]+\s+)?import\s+[\w.*{]/, /^\s*(?:const|let|var|int|float|double|char|String|boolean|public|private|static)\s+[\w<>[\]]+/,
  /^\s*[\w.[\]"']+\s*(?:[-+*/%]|\*\*|\/\/)?=\s*\S/, /\b(?:print|input|range|len|printf|scanf|console\.log|System\.out\.print(?:ln)?)\s*\(/, /^\s*(?:return|break|continue|pass)\b\s*[\w"'([{-]*.*;?$/, /[;{}]\s*(?:\/\/.*)?$/,
  /^\s*#include\b/, /\b(?:SELECT|INSERT INTO|UPDATE|CREATE TABLE)\b.*\b(?:FROM|VALUES|SET)?\b/, /^\s*<\/?[a-z][\w-]*(?:\s[^>]*)?>/, /\bcout\s*<<|\bcin\s*>>/,
];
export const hasCode = (text: string, code = "") => code.trim().length >= 8 || /```/.test(text) || text.split("\n").filter((l) => LINE.some((r) => r.test(l))).length >= 2;

/**
 * Python that surely doesn't start: a line ends with ":" and nothing under it is moved in. The first such line, or null.
 * Counted here because an AI often reads code the way it was meant and doesn't notice the missing spaces.
 */
export function flatBlock(source: string): string | null {
  const lines = source.replace(/\t/g, "    ").split("\n").filter((l) => l.trim() && !/^\s*#/.test(l)), depth = (l: string) => l.length - l.trimStart().length;
  // Curly brackets mean another language, where spaces don't matter.
  if (lines.some((l) => /[{;]\s*$/.test(l))) return null;
  for (const [i, l] of lines.entries()) if (/^\s*(?:for\s.+\sin\s.+|while\s.+|if\s.+|elif\s.+|else|def\s+\w+\(.*\).*|class\s+\w+.*|try|except.*|finally|with\s.+):\s*(?:#.*)?$/.test(l) && lines[i + 1] !== undefined && depth(lines[i + 1]!) <= depth(l)) return l.trim();
  return null;
}
