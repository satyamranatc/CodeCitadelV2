import type { LabFile } from "./labs";

/** Runs a student's program against each test's input. Nothing here runs on our servers: it becomes a small program for the same compiler Labs uses. */
export interface LabTest { input: string; output: string; hidden: boolean }
export interface RunResult { out: string; err: string; ended: "ok" | "failed" | "slow" }
/** One test's result as it is stored and shown. Students never get the input or expected output of a hidden one. */
/** `worth` is the points this test carries, on a problem that has points. */
export interface CheckRow { pass: boolean; hidden: boolean; input: string; expected: string; got: string; err: string; ended: RunResult["ended"]; worth?: number }
export interface CodeTask { lang: string; starter: string; solution: string; tests: LabTest[] }

/** How each language builds and runs. The first file is the one that starts. */
const HOW: Record<string, { start: string; build?: string; run: string; wrap: [string, string] }> = {
  python: { start: "main.py", // Beginners write input("Enter a number: "). The words in it aren't part of their answer.
    run: `python3 -c "import builtins, runpy; ask = input; builtins.input = lambda *a: ask(); runpy.run_path('main.py', run_name='__main__')"`, wrap: ["main.py", `import subprocess\nsubprocess.run(["sh", "check.txt"])`] },
  javascript: { start: "index.js", run: "node index.js", wrap: ["index.js", `require("child_process").spawnSync("sh", ["check.txt"], { stdio: "inherit" });`] },
  java: { start: "Main.java", build: "java -m jdk.compiler/com.sun.tools.javac.Main -g *.java", run: "java -Xshare:auto -XX:TieredStopAtLevel=1 Main", wrap: ["Main.java", `public class Main { public static void main(String[] a) throws Exception { new ProcessBuilder("sh", "check.txt").inheritIO().start().waitFor(); } }`] },
  c: { start: "main.c", build: "gcc -w *.c -o program -lm", run: "./program", wrap: ["main.c", `#include <stdlib.h>\nint main() { return system("sh check.txt") ? 1 : 0; }`] },
  cpp: { start: "main.cpp", build: "g++ -w *.cpp -o program 2>&1 || gcc -w *.cpp -o program -lstdc++ -lm", run: "./program", wrap: ["main.cpp", `#include <cstdlib>\nint main() { return system("sh check.txt") ? 1 : 0; }`] },
};
export const CHECKED = Object.keys(HOW);
export const canCheck = (lang: string) => lang in HOW;
const SECONDS = 4, KEEP = 4000;

/** A Java file has to carry the name of its public class, and the class with main is the one to start. Students shouldn't lose time to either. */
export function javaNames(code: string) {
  const bare = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:[^"\\\n]|\\.)*"/g, (m) => " ".repeat(m.length)), kinds = [...bare.matchAll(/\b(?:class|record|enum|interface)\s+([A-Za-z_$][\w$]*)/g)], main = bare.search(/\bstatic\s+(?:final\s+)?void\s+main\s*\(/);
  // The outermost class whose braces are still open where main begins.
  const open = (from: number) => { let n = 0; for (const c of bare.slice(from, main)) if (c === "{") n++; else if (c === "}" && --n === 0) return false; return n > 0; }, holds = main < 0 ? undefined : kinds.find((k) => k.index < main && open(k.index));
  return { file: /\bpublic\s+(?:(?:final|abstract)\s+)*(?:class|record|enum|interface)\s+([A-Za-z_$][\w$]*)/.exec(bare)?.[1] ?? "Main", start: holds?.[1] ?? "Main" };
}
const encode = (s: string) => { const b = new TextEncoder().encode(s); let r = ""; for (const x of b) r += String.fromCharCode(x); return btoa(r); };
const decode = (s: string) => { try { return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0))); } catch { return ""; } };
const safe = (name: string) => /^[\w.-]{1,80}$/.test(name) && !name.startsWith(".");

/** The files to hand the compiler. `mark` is new each time, so a program can't print a result of its own making. */
export function checkProgram(lang: string, files: LabFile[], inputs: string[], mark: string): LabFile[] {
  let how = HOW[lang]!;
  if (lang === "java" && files.length === 1) {
    const { file, start } = javaNames(files[0]!.content);
    files = [{ name: `${file}.java`, content: files[0]!.content.replace(/^(\s*)package\s+[\w.]+\s*;/, "$1") }];
    how = { ...how, run: how.run.replace(/Main$/, start) };
  }
  const put = files.filter((f) => safe(f.name)).map((f) => `echo ${encode(f.content)} | base64 -d > work/${f.name}`);
  const tell = (n: string | number, code: string, out: string, err: string) => `echo "${mark} ${n} ${code} o$(head -c ${KEEP} ${out} | base64 | tr -d '\\n') e$(tail -c 1500 ${err} | base64 | tr -d '\\n')"`;
  const script = [
    "mkdir -p work", ...put, "cd work", "touch /tmp/none",
    // After one endless loop the rest get less time, so nobody waits a minute to hear it.
    `T=${SECONDS}`,
    ...(how.build ? [`if ! { ${how.build}; } > /tmp/built 2>&1; then ${tell("build", "1", "/tmp/none", "/tmp/built")}; exit 0; fi`] : []),
    ...inputs.flatMap((t, i) => [`echo ${encode(t && !t.endsWith("\n") ? `${t}\n` : t)} | base64 -d > /tmp/in`, `{ timeout $T ${how.run} < /tmp/in 2> /tmp/err; echo $? > /tmp/code; } | head -c 100000 > /tmp/out`, `[ "$(cat /tmp/code)" = 124 ] && T=1`, tell(i, "$(cat /tmp/code)", "/tmp/out", "/tmp/err")]),
  ].join("\n");
  return [{ name: how.wrap[0], content: how.wrap[1] }, { name: "check.txt", content: script }];
}
/** Reads what the check program printed. Null means it never finished, so nobody loses marks for a bad connection. */
export function readResults(stdout: string, mark: string, count: number): RunResult[] | null {
  const rows = new Map<string, RunResult>();
  for (const line of stdout.split("\n")) {
    const [m, n, code, out, err] = line.trim().split(" ");
    if (m === mark && n) rows.set(n, { out: decode(out?.slice(1) ?? ""), err: decode(err?.slice(1) ?? ""), ended: code === "0" ? "ok" : code === "124" || code === "143" || code === "137" ? "slow" : "failed" });
  }
  const build = rows.get("build");
  if (build) return Array.from({ length: count }, () => build);
  const all = Array.from({ length: count }, (_, i) => rows.get(String(i)));
  return all.every((r) => r) ? (all as RunResult[]) : null;
}
/** Spaces at the end of a line and blank lines at the end don't matter. Everything else does. */
export const tidy = (s: string) => s.replace(/\r/g, "").split("\n").map((l) => l.trimEnd()).join("\n").trimEnd();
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

/**
 * What each test is worth, so the parts always add up to the whole. Points are cut into halves where that gives every test some,
 * and smaller where it doesn't. Anything left over goes to the last tests, which are usually the harder ones: 10 over 3 is 3, 3.5 and 3.5.
 */
export function shares(points: number, tests: number): number[] {
  const unit = [2, 4, 10, 20].find((u) => Number.isInteger(points * u) && points * u >= tests) ?? 100, all = Math.round(points * unit), each = Math.floor(all / tests), extra = all % tests;
  return Array.from({ length: tests }, (_, i) => (each + (i >= tests - extra ? 1 : 0)) / unit);
}
/** The points earned: every passed test gives exactly what it is worth. */
export const earned = (rows: CheckRow[]) => Math.round(rows.reduce((n, r) => n + (r.pass ? (r.worth ?? 0) : 0), 0) * 100) / 100;

/** A right answer followed by a crash isn't a pass. A C program that only forgot “return 0” says nothing went wrong, so that one is let through. */
export const gradeRows = (tests: LabTest[], results: RunResult[], points: number | null = null): CheckRow[] => {
  const worth = points === null ? null : shares(points, tests.length);
  return tests.map((t, i) => {
    const r = results[i]!, crashed = r.ended === "failed" && Boolean(r.err.trim());
    return { pass: r.ended !== "slow" && !crashed && fairOutput(r.out, t.output), hidden: t.hidden, input: t.input, expected: t.output, got: r.out, err: r.err, ended: r.ended, ...(worth && { worth: worth[i]! }) };
  });
};
export const forStudent = (rows: CheckRow[]): CheckRow[] => rows.map((r) => (r.hidden ? { pass: r.pass, hidden: true, input: "", expected: "", got: "", err: "", ended: r.ended, ...(r.worth !== undefined && { worth: r.worth }) } : r));
/** Changes when the tests do, so results from an old copy of the page aren't marked against new tests. */
export function testsKey(tests: LabTest[]) { let h = 5381; for (const c of JSON.stringify(tests.map((t) => [t.input, t.output]))) h = ((h * 33) ^ c.codePointAt(0)!) >>> 0; return h.toString(36); }
