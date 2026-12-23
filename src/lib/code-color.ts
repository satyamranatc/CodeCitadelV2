/** Light colouring for code people only read, such as a classmate's or teacher's screen in a live lab. The real editor does its own. */
export type Kind = "word" | "text" | "number" | "note" | "call" | "";
export type Piece = [kind: Kind, text: string];

const WORDS = new Set("abstract and as async await bool boolean break case catch char class const continue def default del do done double echo elif else end enum except export extends false False final finally fi float fn for foreach from func function fun go if impl implements import in include int interface is lambda let long match mut namespace new nil None not null NULL or package pass private protected pub public raise return self static string struct switch then this throw True true try type typeof undefined using val var void while with yield byte short record sealed permits throws synchronized volatile instanceof transient".split(" "));
const SQL = new Set("select from where and or not null insert into values create table update set delete drop alter add primary key foreign references join left right inner outer on as group by order having limit distinct union all count sum avg min max int varchar text date decimal auto_increment default like in between is desc asc case when then else end with recursive over partition rows preceding current row offset exists using view procedure function trigger before after each begin start transaction commit rollback savepoint to grant revoke call explain describe show column modify rename constraint check unique decimal char datetime boolean enum cast truncate full cross intersect except index analyze prepare execute delimiter returns return use database".split(" "));
const DAX = new Set("var return evaluate define measure column table order by asc desc in not true false".split(" "));
const HASH = new Set(["python", "ruby", "r", "bash", "nginx", "yaml", "dockerfile", "hcl", "promql", "ignore"]);
const STRING = String.raw`"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?`, NUMBER = String.raw`\b\d[\d._]*\b`, NAME = String.raw`[A-Za-z_$][\w$]*`;
const C_NOTE = String.raw`\/\/[^\n]*|\/\*[\s\S]*?(?:\*\/|$)`;

function rules(lang: string, file: string) {
  if (file.endsWith(".html")) return new RegExp(String.raw`(<!--[\s\S]*?(?:-->|$))|("[^"\n]*")|($^)|(<\/?[\w-]+|\/?>)`, "g");
  if (file.endsWith(".css")) return new RegExp(String.raw`(\/\*[\s\S]*?(?:\*\/|$))|(${STRING})|(-?\b\d[\w.%]*)|([\w-]+(?=\s*:))`, "g");
  // In DAX a column or a measure stands in square brackets, and they are what you look for first.
  if (lang.startsWith("dax")) return new RegExp(String.raw`(\/\/[^\n]*|--[^\n]*)|('[^'\n]*'(?:\[[^\]\n]*\])?|[A-Za-z_]\w*\[[^\]\n]*\]|\[[^\]\n]*\])|("[^"\n]*"|${NUMBER})|([A-Za-z_][\w.]*)`, "g");
  // A cell or a range is what you look for first in an Excel formula.
  if (lang === "excel") return new RegExp(String.raw`($^)|([A-Za-z_]\w*\[[^\n]*?\](?!\])|\$?[A-Z]{1,3}\$?\d+(?::\$?[A-Z]{1,3}\$?\d+)?|\$?[A-Z]{1,3}:\$?[A-Z]{1,3})|("[^"\n]*"|${NUMBER})|([A-Za-z_][\w.]*)`, "g");
  // Output and plain text have no comments, and a // in them is part of an address.
  if (lang === "text") return new RegExp(`($^)|("[^"\\n]*")|(${NUMBER})|($^)`, "g");
  // In JSX an apostrophe is usually part of a sentence. The words between two tags are only words, and a tag is what you look for first.
  if (lang === "jsx" || lang === "tsx") return new RegExp(`(${C_NOTE})|("[^"\\n]*"|\`(?:[^\`\\\\]|\\\\[\\s\\S])*\`?)|(${NUMBER})|((?<=[\\w"}/]>)[^<>{}=;()]*[a-z][^<>{}=;()]*(?=[<{])|(?<=})[^<>{}=;()\\n]*[a-z][^<>{}=;()\\n]*(?=<)|<\\/?[A-Za-z][\\w.]*(?=[\\s/>])|${NAME})`, "g");
  const note = HASH.has(lang) ? String.raw`#[^\n]*` : lang === "mysql" ? String.raw`--[^\n]*|\/\*[\s\S]*?(?:\*\/|$)` : lang === "php" ? `${C_NOTE}|#[^\\n]*` : C_NOTE;
  // An apostrophe in Rust is usually a lifetime, not the start of text.
  const text = lang === "python" ? String.raw`"""[\s\S]*?(?:"""|$)|'''[\s\S]*?(?:'''|$)|${STRING}` : lang === "rust" ? String.raw`"(?:[^"\\]|\\.)*"?` : ["javascript", "js", "typescript", "ts", "go", "html"].includes(lang) ? `\`(?:[^\`\\\\]|\\\\[\\s\\S])*\`?|${STRING}` : STRING;
  return new RegExp(`(${note})|(${text})|(${NUMBER})|(${NAME})`, "g");
}

/** The code line by line, each cut into coloured pieces. Joining every piece gives back exactly what went in. */
export function colorLines(code: string, lang: string, file = ""): Piece[][] {
  const lines: Piece[][] = [[]];
  const put = (kind: Kind, text: string) => text.split("\n").forEach((part, i) => { if (i) lines.push([]); if (part) lines.at(-1)!.push([kind, part]); });
  const markup = /\.(html|css)$/.test(file);
  let at = 0;
  for (const m of code.matchAll(rules(lang, file))) {
    const [all, note, text, number, name] = m;
    put("", code.slice(at, m.index));
    put(note ? "note" : text ? "text" : number ? "number" : name && (lang.startsWith("dax") ? name === name.toUpperCase() && DAX.has(name.toLowerCase()) : markup || /^<\/?\w/.test(name) || WORDS.has(name) || (lang === "mysql" && SQL.has(name.toLowerCase()))) ? "word" : name && !markup && /^\s*\(/.test(code.slice(m.index + all.length, m.index + all.length + 3)) ? "call" : "", all);
    at = m.index + all.length;
  }
  put("", code.slice(at));
  return lines;
}
