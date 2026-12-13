import { tidy } from "./checks";

/** The languages the workbook can mark. */
export const LOGIC_LANGS = ["python", "c", "cpp", "java", "javascript"] as const;
export type LogicLang = (typeof LOGIC_LANGS)[number];
export const isLogicLang = (k: unknown): k is LogicLang => LOGIC_LANGS.includes(k as LogicLang);

/** A level opens when enough of the one before it is solved, so nobody meets two new ideas at once. */
export const PART = 0.6;
export const needed = (count: number) => Math.ceil(count * PART);
/** Someone who already knows a level can prove it by solving its last question, the hardest one. */
export const passes = (solved: boolean[]) => solved.at(-1) === true || solved.filter(Boolean).length >= needed(solved.length);

/**
 * 20, 20.0 and 20.00 are the same answer, and languages round the last decimal differently. Words, spaces inside a line and whole numbers must match.
 */
export function fairOutput(got: string, want: string) {
  const a = tidy(got).split("\n"), b = tidy(want).split("\n");
  return a.length === b.length && a.every((line, i) => {
    const x = line.split(/(\s+)/), y = b[i]!.split(/(\s+)/), num = (s: string) => (/^-?\d+(\.\d+)?$/.test(s) ? Number(s) : NaN);
    return x.length === y.length && x.every((w, j) => w === y[j] || ((w.includes(".") || y[j]!.includes(".")) && Math.abs(num(w) - num(y[j]!)) <= 0.0101));
  });
}

type Kind = "number" | "list" | "text";
/** What each input line holds, or null when the number of lines changes or there are too many to read one by one. */
export function shapeOf(inputs: string[]): { kinds: Kind[]; more: boolean } {
  const all = inputs.filter(Boolean).map((t) => t.split("\n"));
  if (!all.length) return { kinds: [], more: false };
  const same = all.every((l) => l.length === all[0]!.length) && all[0]!.length <= 4, nums = /^-?\d+( -?\d+)*$/;
  const kinds = all[0]!.slice(0, same ? undefined : 1).map((_, i): Kind => { const col = all.map((l) => l[i]!); return !col.every((c) => nums.test(c)) ? "text" : col.some((c) => c.includes(" ")) ? "list" : "number"; });
  return { kinds, more: !same };
}
const NAMES: Record<Kind, string[]> = { number: ["a", "b", "c", "d"], list: ["numbers", "others", "third"], text: ["text", "other", "last"] };
/** The first lines of a program: everything the question gives is already read, so a beginner starts with the thinking. */
export function starter(lang: LogicLang, inputs: string[]) {
  const { kinds, more } = shapeOf(inputs), seen: Record<string, number> = {}, vars = kinds.map((k) => { const i = (seen[k] = (seen[k] ?? -1) + 1); return { k, v: NAMES[k][i]! }; });
  const has = (k: Kind) => kinds.includes(k), hash = lang === "python" ? "#" : "//", note = more ? [`${hash} More lines follow. Read them the same way, in a loop.`] : [], write = `${hash} Write your program here`;
  if (lang === "python") return [...vars.map(({ k, v }) => (k === "number" ? `${v} = int(input())` : k === "list" ? `${v} = list(map(int, input().split()))` : `${v} = input()`)), ...note, ...(vars.length ? [""] : []), write, ""].join("\n");
  if (lang === "javascript") return [...(vars.length ? [`// Each input() gives you the next line of what was typed in.`, `const lines = require("fs").readFileSync(0, "utf8").split("\\n");`, `const input = () => (lines.shift() ?? "").trimEnd();`, ""] : []),
    ...vars.map(({ k, v }) => `const ${v} = ${k === "number" ? "Number(input())" : k === "list" ? `input().split(" ").map(Number)` : "input()"};`), ...note, ...(vars.length ? [""] : []), write, ""].join("\n");
  const pad = (n: number, l: string[]) => l.map((s) => (s ? " ".repeat(n) + s : s));
  if (lang === "java") return ["import java.util.*;", "", "public class Main {", ...(has("list") ? pad(4, ["static int[] readList(Scanner in) {", "    return Arrays.stream(in.nextLine().trim().split(\" \")).mapToInt(Integer::parseInt).toArray();", "}", ""]) : []), "    public static void main(String[] args) {",
    ...pad(8, [...(vars.length ? ["Scanner in = new Scanner(System.in);"] : []), ...vars.map(({ k, v }) => (k === "number" ? `int ${v} = Integer.parseInt(in.nextLine().trim());` : k === "list" ? `int[] ${v} = readList(in);` : `String ${v} = in.nextLine();`)), ...note, ...(vars.length ? [""] : []), write]), "    }", "}", ""].join("\n");
  if (lang === "cpp") return ["#include <bits/stdc++.h>", "using namespace std;", "", ...(has("list") ? ["vector<int> readList() {", "    string line;", "    getline(cin >> ws, line);", "    stringstream s(line);", "    vector<int> list;", "    for (int x; s >> x;) list.push_back(x);", "    return list;", "}", ""] : []), "int main() {",
    ...pad(4, [...vars.flatMap(({ k, v }) => (k === "number" ? [`int ${v};`, `cin >> ${v};`] : k === "list" ? [`vector<int> ${v} = readList();`] : [`string ${v};`, `getline(cin >> ws, ${v});`])), ...note, ...(vars.length ? [""] : []), write, "", "return 0;"]), "}", ""].join("\n");
  return ["#include <stdio.h>", "#include <string.h>", ...(has("list") ? ["#include <stdlib.h>"] : []), "", ...(has("list") ? ["// Reads one line of numbers into list and gives back how many there were.", "int readList(int list[]) {", "    char line[2000];", "    int count = 0;", "    scanf(\" %1999[^\\n]\", line);", "    for (char *p = strtok(line, \" \"); p; p = strtok(NULL, \" \")) list[count++] = atoi(p);", "    return count;", "}", ""] : []), "int main() {",
    ...pad(4, [...vars.flatMap(({ k, v }) => (k === "number" ? [`int ${v};`, `scanf("%d", &${v});`] : k === "list" ? [`int ${v}[500];`, `int ${v}Count = readList(${v});`] : [`char ${v}[500];`, `scanf(" %499[^\\n]", ${v});`])), ...note, ...(vars.length ? [""] : []), write, "", "return 0;"]), "}", ""].join("\n");
}

/** A stage as a student sees it. */
export interface ProblemRow { id: string; title: string; solved: boolean; tried: boolean }
export interface LevelView { name: string; tip: string; open: boolean; done: number; problems: ProblemRow[] }
export interface StageBrief { n: number; name: string; goal: string; done: number; total: number; open: boolean }
/** What someone has done in the workbook, for the report card, teachers and the phone app. */
export interface LogicSummary { solved: number; total: number; first: number; tries: number; week: number; stages: { name: string; done: number; total: number }[]; langs: [string, number][]; days: string[] }
