/** One question: name, what to do, the answer worked out from the input lines, then the inputs ("|" starts a new line). The first two inputs are shown to students. */
export type Q = [title: string, ask: string, solve: (L: string[]) => string | number | (string | number)[], ...inputs: string[]];
export interface Level { name: string; tip: string; list: Q[] }
export interface Stage { name: string; goal: string; levels: Level[] }
export const n = (L: string[], i = 0) => Number(L[i]), a = (L: string[], i = 0) => (L[i] ?? "").split(" ").filter(Boolean).map(Number);
export const yes = (b: unknown) => (b ? "Yes" : "No"), up = (from: number, to: number, f = (i: number) => i as number | string) => Array.from({ length: Math.max(0, to - from + 1) }, (_, i) => f(from + i));
export const sum = (l: number[]) => l.reduce((x, y) => x + y, 0), r2 = (x: number) => String(Math.round(x * 100) / 100);
export const vowel = (c: string) => /[aeiou]/i.test(c), letter = (c: string) => /[a-z]/i.test(c), prime = (x: number) => x > 1 && up(2, Math.floor(Math.sqrt(x))).every((d) => x % Number(d) !== 0);
export const count = <T,>(l: T[]) => { const m = new Map<T, number>(); for (const x of l) m.set(x, (m.get(x) ?? 0) + 1); return m; };
export const grid = (L: string[], at = 0) => { const [r] = a(L, at); return up(1, r!).map((i) => a(L, at + Number(i))); };
export const list = (l: (string | number)[]) => (l.length ? l.join(" ") : "None");
