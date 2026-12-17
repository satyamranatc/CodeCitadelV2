/** One language in Labs. `key` is the compiler's own name for it, so it must match exactly. */
export interface LabLang { key: string; name: string; short: string; about: string; tint: string; files: LabFile[] }
export interface LabFile { name: string; content: string }
const one = (key: string, name: string, short: string, tint: string, about: string, file: string, content: string): LabLang => ({ key, name, short, about, tint, files: [{ name: file, content: `${content}\n` }] });

export const LANGS: LabLang[] = [
  one("python", "Python", "Py", "#2b699c", "Great first language", "main.py", `name = input("What is your name? ")\nprint("Hello,", name)`),
  one("java", "Java", "Ja", "#b45309", "Used in big companies", "Main.java", `import java.util.Scanner;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner in = new Scanner(System.in);\n        System.out.print("What is your name? ");\n        String name = in.nextLine();\n        System.out.println("Hello, " + name);\n    }\n}`),
  one("javascript", "JavaScript", "JS", "#8a6a00", "Runs the web", "index.js", `const name = "Asha";\nconsole.log(\`Hello, \${name}\`);`),
  { key: "html", name: "Web page", short: "</>", about: "HTML, CSS and JavaScript", tint: "#c2410c", files: [
    { name: "index.html", content: `<!DOCTYPE html>\n<html>\n  <head>\n    <link rel="stylesheet" href="styles.css" />\n  </head>\n  <body>\n    <h1>My first page</h1>\n    <button id="hi">Say hello</button>\n    <script src="script.js"></script>\n  </body>\n</html>\n` },
    { name: "styles.css", content: `body {\n  font-family: sans-serif;\n  text-align: center;\n  padding: 40px;\n}\n` },
    { name: "script.js", content: `document.getElementById("hi").onclick = () => {\n  document.querySelector("h1").textContent = "Hello!";\n};\n` }] },
  one("c", "C", "C", "#475569", "How computers work", "main.c", `#include <stdio.h>\n\nint main() {\n    printf("Hello, world\\n");\n    return 0;\n}`),
  one("cpp", "C++", "C++", "#0369a1", "Fast programs and contests", "main.cpp", `#include <iostream>\nusing namespace std;\n\nint main() {\n    cout << "Hello, world" << endl;\n    return 0;\n}`),
  one("mysql", "SQL", "SQL", "#0f766e", "Ask questions of data", "queries.sql", `CREATE TABLE students (name VARCHAR(50), marks INT);\nINSERT INTO students VALUES ('Asha', 82), ('Ravi', 67), ('Meera', 91);\n\nSELECT * FROM students WHERE marks > 70 ORDER BY marks DESC;`),
  one("typescript", "TypeScript", "TS", "#1d4ed8", "JavaScript with types", "index.ts", `const name: string = "Asha";\nconsole.log(\`Hello, \${name}\`);`),
  one("csharp", "C#", "C#", "#7e22ce", "Games and Windows apps", "Program.cs", `using System;\n\npublic class Program {\n    public static void Main() {\n        Console.WriteLine("Hello, world");\n    }\n}`),
  one("go", "Go", "Go", "#0e7490", "Simple and quick", "main.go", `package main\n\nimport "fmt"\n\nfunc main() {\n    fmt.Println("Hello, world")\n}`),
  one("kotlin", "Kotlin", "Kt", "#9333ea", "Android apps", "Main.kt", `fun main() {\n    println("Hello, world")\n}`),
  one("php", "PHP", "PHP", "#4f46e5", "Websites and servers", "index.php", `<?php\n$name = "Asha";\necho "Hello, $name\\n";`),
  one("rust", "Rust", "Rs", "#9a3412", "Fast and careful", "main.rs", `fn main() {\n    println!("Hello, world");\n}`),
  one("ruby", "Ruby", "Rb", "#b91c1c", "Easy to read", "main.rb", `name = "Asha"\nputs "Hello, #{name}"`),
  one("swift", "Swift", "Sw", "#c2410c", "iPhone apps", "main.swift", `let name = "Asha"\nprint("Hello, \\(name)")`),
  one("r", "R", "R", "#1e40af", "Numbers and charts", "main.r", `marks <- c(82, 67, 91)\nprint(mean(marks))`),
  one("dart", "Dart", "Da", "#0369a1", "Flutter apps", "main.dart", `void main() {\n  print("Hello, world");\n}`),
  one("bash", "Bash", "$_", "#3f6212", "Terminal commands", "main.sh", `name="Asha"\necho "Hello, $name"`),
];
/** Written in exams only. Nothing outside Power BI can run it, so it is never offered in Labs. */
export const DAX = one("dax", "DAX", "DAX", "#8a6a00", "Formulas in Power BI", "measure.dax", "Total = ");
export const langOf = (key: string) => LANGS.find((l) => l.key === key);
/** The language to practise a ready syllabus in. */
export const PLAN_LANG: Record<string, string> = { python: "python", java: "java", html: "html", css: "html", javascript: "html", web: "html" };

export interface LabDay { day: string; seconds: number; runs: number; lines: number; langs: Record<string, number> }
/** A day counts once someone has coded for a minute, so just opening the page isn't coding. */
export const COUNTS = 60;
const DAY = 86_400_000, at = (day: string) => Date.parse(`${day}T00:00:00Z`), name = (ms: number) => new Date(ms).toISOString().slice(0, 10);
/** The day `n` days after this one. */
export const shiftDay = (day: string, n: number) => name(at(day) + n * DAY);

/** Everything the Labs page says about someone's coding. `days` can be in any order and have gaps. */
export function labStats(days: LabDay[], today: string) {
  const by = new Map(days.map((d) => [d.day, d])), coded = (d: string) => (by.get(d)?.seconds ?? 0) >= COUNTS;
  // Today hasn't ended, so not having coded yet doesn't break a run of days.
  let streak = 0;
  for (let d = coded(today) ? today : shiftDay(today, -1); coded(d); d = shiftDay(d, -1)) streak++;
  const sum = (list: LabDay[], k: "seconds" | "runs" | "lines") => list.reduce((n, d) => n + d[k], 0);
  const since = (n: number) => days.filter((d) => d.day > shiftDay(today, -n) && d.day <= today), langs: Record<string, number> = {};
  for (const d of days) for (const [k, v] of Object.entries(d.langs ?? {})) langs[k] = (langs[k] ?? 0) + v;
  return {
    today: by.get(today)?.seconds ?? 0, week: sum(since(7), "seconds"), total: sum(days, "seconds"), runs: sum(days, "runs"), lines: sum(days, "lines"), streak,
    month: since(30).filter((d) => d.seconds >= COUNTS).length, langs: Object.entries(langs).sort((a, b) => b[1] - a[1]),
  };
}
/** Whole weeks, Monday first, ending with this one. Days still to come are null. */
export function labWeeks(days: LabDay[], today: string, weeks: number) {
  const by = new Map(days.map((d) => [d.day, d.seconds])), monday = shiftDay(today, -((new Date(at(today)).getUTCDay() + 6) % 7));
  return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => { const day = shiftDay(monday, (w - weeks + 1) * 7 + d); return day > today ? null : { day, seconds: by.get(day) ?? 0 }; }));
}
export const shade = (seconds: number) => (seconds < COUNTS ? 0 : seconds < 15 * 60 ? 1 : seconds < 40 * 60 ? 2 : 3);
/** "25 min" or "1 h 5 min", without the seconds nobody needs here. */
export const spent = (s: number) => (s < 60 ? (s ? "Under 1 min" : "0 min") : s < 3600 ? `${Math.floor(s / 60)} min` : `${Math.floor(s / 3600)} h${Math.floor((s % 3600) / 60) ? ` ${Math.floor((s % 3600) / 60)} min` : ""}`);
/** Lines that have something on them. */
export const countLines = (files: LabFile[]) => files.reduce((n, f) => n + f.content.split("\n").filter((l) => l.trim()).length, 0);
