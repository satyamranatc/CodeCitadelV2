/** Builds and runs the starter of every question in every language with its first test, so no student meets a starter that doesn't work: `npx tsx scripts/logic/try.ts`. Needs python3, node, gcc, g++ and java. */
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import book from "../../src/lib/logic/workbook.json";
import { LOGIC_LANGS, shapeOf, starter } from "../../src/lib/logic";

const at = mkdtempSync(join(tmpdir(), "logic-")), FILE = { python: "main.py", javascript: "index.js", java: "Main.java", c: "main.c", cpp: "main.cpp" }, seen = new Set<string>();
for (const p of book.flatMap((s) => s.levels.flatMap((l) => l.problems))) for (const lang of LOGIC_LANGS) {
  const inputs = p.tests.map((t) => t.input), { kinds, more } = shapeOf(inputs), shape = `${lang} ${kinds.join(",")} ${more}`;
  // Values printed back prove that they were read, one for each line that isn't in a loop.
  if (seen.has(shape)) continue; seen.add(shape);
  const names = { number: ["a", "b", "c", "d"], list: ["numbers", "others", "third"], text: ["text", "other", "last"] }, used: Record<string, number> = {}, vars = kinds.map((k) => ({ k, v: names[k][(used[k] = (used[k] ?? -1) + 1)]! }));
  const show = vars.map(({ k, v }) => lang === "python" ? (k === "list" ? `print(*${v})` : `print(${v})`) : lang === "javascript" ? (k === "list" ? `console.log(${v}.join(" "));` : `console.log(${v});`)
    : lang === "java" ? (k === "list" ? `for (int x : ${v}) System.out.print(x + " "); System.out.println();` : `System.out.println(${v});`) : lang === "cpp" ? (k === "list" ? `for (int x : ${v}) cout << x << " "; cout << endl;` : `cout << ${v} << endl;`)
    : k === "list" ? `for (int i = 0; i < ${v}Count; i++) printf("%d ", ${v}[i]); printf("\\n");` : `printf("${k === "number" ? "%d" : "%s"}\\n", ${v});`).join("\n") || (lang === "python" ? "pass" : "");
  const code = starter(lang, inputs).replace(/(#|\/\/) Write your program here/, show); writeFileSync(join(at, FILE[lang]), code);
  const opt = { cwd: at, encoding: "utf8" as const };
  if (lang === "c") execFileSync("gcc", ["main.c", "-o", "c"], opt); if (lang === "cpp") execFileSync("sh", ["-c", "mkdir -p bits && printf '#include <iostream>\\n#include <sstream>\\n#include <vector>\\n#include <string>\\n' > bits/stdc++.h && g++ -std=c++17 -I. main.cpp -o cpp"], opt);
  const [cmd, args] = ({ python: ["python3", ["main.py"]], javascript: ["node", ["index.js"]], java: ["java", ["Main.java"]], c: ["./c", []], cpp: ["./cpp", []] } as const)[lang];
  for (const t of inputs) {
    const r = spawnSync(cmd, [...args], { ...opt, input: t ? `${t}\n` : "" }), want = t.split("\n").slice(0, vars.length).join("\n").trim(), got = r.stdout.split("\n").map((l) => l.trimEnd()).join("\n").trim();
    if (r.status !== 0 || got !== want) { console.error(`${p.title} in ${lang}\n${code}\nwanted ${JSON.stringify(want)}\ngot ${JSON.stringify(got)}\n${r.stderr}`); process.exitCode = 1; break; }
  }
}
console.log(seen.size, "kinds of starter tried");
