/**
 * The Java notes show only the lines that matter. This puts them into a complete Main.java: statements go inside main, methods next to it,
 * and classes, records, interfaces and enums below it. Code that already has a main is left alone.
 */
const TYPE = /^(?:(?:public|final|abstract|sealed|non-sealed|static) )*(?:class|record|interface|enum|@interface) /, METHOD = /^static /, NOTES = /^(?:@(?!interface)\w+(?:\([^)]*\))?\s*)+/;
export const hasMain = (code: string) => /\bvoid main\s*\(/.test(code);
export function javaMain(code: string) {
  if (hasMain(code)) return code;
  const imports: string[] = [], types: string[] = [], methods: string[] = [], main: string[] = [], L = code.split("\n");
  for (let i = 0; i < L.length; i++) {
    const l = L[i]!;
    if (l.startsWith("import ")) { imports.push(l); continue; }
    // Annotations and notes belong to whatever stands below them.
    const bare = (s = "") => s.replace(NOTES, "");
    let from = i; while (L[from] !== undefined && (/^\/\//.test(L[from]!) || (L[from]!.startsWith("@") && !bare(L[from])))) from++;
    const head = bare(L[from]), type = TYPE.test(head);
    if (!type && !METHOD.test(head)) { main.push(l); continue; }
    // It ends on its own line, or at the first bracket in the first column.
    let to = from; if (!/[;}]\s*(?:\/\/.*)?$/.test(head)) do to++; while (to < L.length && !/^}/.test(L[to]!));
    (type ? types : methods).push(L.slice(i, to + 1).join("\n")); i = to;
  }
  const inside = (s: string, by: string) => s.replace(/\n{3,}/g, "\n\n").replace(/^(?=.)/gm, by);
  const text = main.join("\n").trim(), tidy = text.includes('"""') ? text : inside(text, "        ");
  return `${["import java.util.*;", "import java.util.function.*;", "import java.util.stream.*;", ...imports].join("\n")}\n\npublic class Main {\n${methods.map((m) => `${inside(m, "    ")}\n\n`).join("")}    public static void main(String[] args) throws Exception {\n${tidy}\n    }\n}\n${types.map((t) => `\n${t}\n`).join("")}`;
}
/** The one line of an error worth reading: what the compiler or the program said, without the place in a file the reader doesn't see. */
export function javaError(err: string) {
  const lines = err.trim().split("\n"), hit = lines.find((l) => /\.java:\d+: error: /.test(l)) ?? lines.find((l) => /^Exception in thread/.test(l)) ?? lines.at(-1) ?? "";
  return hit.replace(/^.*?\.java:\d+: /, "").trim();
}
