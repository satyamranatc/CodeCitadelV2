/**
 * How ideas lean on each other, across every course. Each one names only what comes right before it, and the rest is worked out:
 * what a student knows, what is open to them now, and what a thing opens later.
 */
export type Proof = { from: "logic"; stages: number[] } | { from: "sql" | "python" | "javascript" | "react"; levels: number[] } | { from: "design"; groups: string[] };
export interface Concept { id: string; name: string; /** What it is, for someone who has never heard of it. */ plain: string; needs: string[]; learn: { label: string; href: string }[]; /** The practice that shows somebody knows it. Without one, they say so themselves. */ proof?: Proof }
/** Solved and total, by concept. */
export type Evidence = Record<string, { done: number; total: number }>;
export type State = "known" | "going" | "open" | "later";

const go = (label: string, href: string) => ({ label, href });
const c = (id: string, name: string, needs: string[], plain: string, learn: Concept["learn"], proof?: Proof): Concept => ({ id, name, needs, plain, learn, ...(proof && { proof }) });
export const CONCEPTS: Concept[] = [
  c("basics", "First programs", [], "Printing, variables, input and simple sums. Everything else is built from these.", [go("Practise", "/problems?stage=0"), go("Read", "/notes/python/variables-and-data-types")], { from: "logic", stages: [0] }),
  c("flow", "Decisions and loops", ["basics"], "Choosing with if and else, and repeating a job without writing it twice.", [go("Practise", "/problems?stage=1"), go("Read", "/notes/python/control-flow-and-loops")], { from: "logic", stages: [1, 2, 3] }),
  c("lists", "Lists and text", ["flow"], "Keeping many values together, and working through words letter by letter.", [go("Practise", "/problems?stage=5"), go("Read", "/notes/python/data-structures-and-collections")], { from: "logic", stages: [4, 5, 7] }),
  c("functions", "Functions", ["flow"], "A recipe with a name. Write it once, use it anywhere.", [go("Practise", "/problems?stage=8"), go("Read", "/notes/python/functions-and-functional-programming")], { from: "logic", stages: [8] }),
  c("solving", "Problem solving", ["lists", "functions"], "Grids, nested loops and recursion: the questions interviews like to ask.", [go("Practise", "/problems?stage=6")], { from: "logic", stages: [6, 9] }),
  c("python", "Python", ["lists", "functions"], "Files, errors, classes and modules. This is where small programs become useful ones.", [go("Read", "/notes/python"), go("Open a lab", "/labs/new?lang=python")]),
  c("numpy", "NumPy", ["python"], "Fast lists for numbers. It adds up a million values in one line.", [go("Practise", "/data-lab/python"), go("Read", "/notes/pandas/numpy-arrays")], { from: "python", levels: [3] }),
  c("pandas", "Pandas", ["numpy"], "A spreadsheet you control with code: open a file, pick rows, sort and filter.", [go("Practise", "/data-lab/python"), go("Read", "/notes/pandas/dataframes-and-files")], { from: "python", levels: [1, 2] }),
  c("cleaning", "Cleaning data", ["pandas"], "Real files have blanks, repeats and spelling mistakes. Here you make them fit to trust.", [go("Practise", "/data-lab/python"), go("Read", "/notes/pandas/cleaning-messy-data")], { from: "python", levels: [4, 5] }),
  c("analysis", "Finding answers", ["cleaning"], "Grouping, merging and comparing, until the table answers a question.", [go("Practise", "/data-lab/python"), go("Read", "/notes/pandas/grouping-and-counting")], { from: "python", levels: [6, 7] }),
  c("charts", "Charts", ["pandas"], "Turning numbers into a picture that somebody understands in five seconds.", [go("Practise", "/data-lab/python"), go("Read", "/notes/pandas/first-charts")], { from: "python", levels: [8, 9] }),
  c("tables", "Tables and keys", [], "Where a company keeps its facts: rows, columns, and an id that ties them together.", [go("Practise", "/data-lab/sql"), go("Read", "/notes/sql/relational-dbms-basics")], { from: "sql", levels: [1, 2] }),
  c("sql", "SQL questions", ["tables"], "Asking a database for exactly what you want, then counting and grouping it.", [go("Practise", "/data-lab/sql"), go("Read", "/notes/sql/first-queries")], { from: "sql", levels: [3, 4] }),
  c("joins", "SQL joins", ["sql"], "Bringing two tables together by the id they share.", [go("Practise", "/data-lab/sql"), go("Read", "/notes/sql/relational-joins")], { from: "sql", levels: [5] }),
  c("sqlpro", "Advanced SQL", ["joins"], "Questions inside questions, rankings and running totals.", [go("Practise", "/data-lab/sql"), go("Read", "/notes/sql/ctes-and-window-functions")], { from: "sql", levels: [6] }),
  c("powerbi", "Power BI", ["joins", "charts"], "Dashboards people can click, with DAX doing the sums behind them.", [go("Read", "/notes/power-bi-dax")]),
  c("stats", "Statistics", ["charts"], "Averages, spread and chance, so a lucky number doesn't fool you.", [go("Read", "/notes/ai/the-maths-you-need"), go("With SQL", "/notes/sql/statistics-with-sql")]),
  c("ml", "Machine learning", ["stats", "analysis"], "Showing a computer many examples until it can guess the next one.", [go("Read", "/notes/ai/your-first-model")]),
  c("testing", "Testing a model", ["ml"], "Finding out whether the guesses are good, or only look good.", [go("Read", "/notes/ai/measuring-a-classifier")]),
  c("deep", "Deep learning", ["ml"], "Many small sums in layers, which is how computers see pictures and read text.", [go("Read", "/notes/ai/deep-learning-and-neural-networks")]),
  c("llm", "Language models", ["deep"], "What a chatbot really does: it picks the next piece of a word, again and again.", [go("Read", "/notes/genai/understanding-llms")]),
  c("prompt", "Prompting", ["llm"], "Asking a model clearly, and getting an answer your program can use.", [go("Read", "/notes/genai/prompt-engineering")]),
  c("aiapps", "AI apps", ["prompt", "api"], "Your own program talking to a model, with history, streaming and limits.", [go("Read", "/notes/genai/building-genai-applications-using-python")]),
  c("rag", "RAG", ["aiapps"], "Letting a model look things up in your own notes before it answers.", [go("Read", "/notes/genai/rag-retrieval-augmented-generation")]),
  c("agents", "AI agents", ["rag"], "A model that can use tools, check what happened and try again.", [go("Read", "/notes/genai/ai-agents-and-agentic-ai")]),
  c("html", "HTML", [], "The words, pictures and forms of a page, and what each part means.", [go("Practise", "/design")], { from: "design", groups: ["html"] }),
  c("css", "CSS", ["html"], "Colours, spacing and layout, on a phone as well as a big screen.", [go("Practise", "/design")], { from: "design", groups: ["css"] }),
  c("js", "JavaScript", ["css", "functions"], "What makes a page answer when somebody presses a button.", [go("Practise", "/javascript"), go("Open a lab", "/labs/new?lang=html")], { from: "javascript", levels: [1, 2, 3, 4, 5, 6, 7, 8, 9] }),
  c("react", "React", ["js"], "Building a page from small pieces that look after themselves.", [go("Practise", "/react"), go("Read", "/notes/react"), go("Project ideas", "/projects")], { from: "react", levels: [1, 2, 3, 4, 5, 6, 7, 8] }),
  c("api", "Web APIs", ["python"], "How two programs talk over the internet: one asks, the other answers.", [go("Read", "/notes/webdev-internals/what-is-an-api")]),
  c("backend", "Backend", ["api", "sql"], "The part nobody sees: it checks, saves and sends back data.", [go("Read", "/notes/webdev-internals/designing-rest-apis")]),
  c("auth", "Sign-in and security", ["backend"], "Knowing who somebody is, and keeping their data safe.", [go("Read", "/notes/networking/authentication-and-jwt")]),
  c("git", "Git", [], "A save button for a whole project, with every earlier version kept.", [go("Take the course", "/course/git"), go("Read", "/notes/git")]),
  c("linux", "Servers", ["git"], "Moving around a computer that has no screen, only commands.", [go("Read", "/notes/devops/linux-on-a-server")]),
  c("cloud", "Docker and cloud", ["linux"], "Packing your program so it runs the same anywhere, then putting it online.", [go("Read", "/notes/devops/containers")]),
  c("spark", "PySpark", ["analysis", "sqlpro"], "Pandas and SQL ideas on data too big for one computer. Many share the work.", [go("Read", "/notes/pyspark")]),
  c("pipelines", "Data pipelines", ["spark", "cloud"], "Jobs that fetch, clean and store data every night, and tell you when one fails.", [go("Build one", "/notes/pyspark/build-a-payments-pipeline"), go("Read", "/notes/devops/ci-cd")]),
  c("java", "Java", ["lists", "functions"], "A strict language that big companies trust, built around classes.", [go("Open a lab", "/labs/new?lang=java"), go("Read", "/notes/java/what-java-is")]),
  c("collections", "Collections and streams", ["java"], "Java's ready-made lists, sets and maps, and when to pick which.", [go("Read", "/notes/java-advanced/lists-and-how-they-work")]),
  c("rest", "REST services", ["collections"], "A Java program that answers requests from a website or an app.", [go("Read", "/notes/webdev-internals/designing-rest-apis")]),
  c("spring", "Spring Boot", ["rest", "joins"], "The toolkit most Java jobs use to connect requests, rules and a database.", [go("Read", "/notes/java-advanced/dependency-injection-and-proxies")]),
];
/** Where each path is heading, by the id of its road. */
export const GOALS: Record<string, string[]> = { da: ["powerbi", "sqlpro", "analysis"], ds: ["testing", "joins"], ai: ["agents", "testing"], de: ["pipelines"], "web-py": ["react", "auth", "cloud"], "java-swe": ["spring", "solving", "cloud"] };

const BY = new Map(CONCEPTS.map((x) => [x.id, x]));
export const conceptOf = (id: string) => BY.get(id);
/** Everything that has to come before these, and the things themselves. */
export function before(ids: string[]) { const all = new Set<string>(), add = (id: string) => { if (all.has(id)) return; all.add(id); BY.get(id)?.needs.forEach(add); }; ids.forEach(add); return all; }
/** What leans on this one, near or far, inside one path. */
export const opens = (id: string, inside: Set<string>) => [...inside].filter((x) => x !== id && before([x]).has(id));

/** The same share that opens the next level in Practice. */
const ENOUGH = 0.6;
export const proven = (id: string, e: Evidence) => { const x = e[id]; return Boolean(x && x.total && x.done / x.total >= ENOUGH); };
/** Knowing something means knowing what it stands on, so nobody has to tick the easy things one by one. */
export const known = (e: Evidence, ticked: Record<string, boolean>) => before(CONCEPTS.filter((x) => ticked[x.id] || proven(x.id, e)).map((x) => x.id));
export const stateOf = (id: string, have: Set<string>, e: Evidence): State => (have.has(id) ? "known" : e[id]?.done ? "going" : BY.get(id)!.needs.every((n) => have.has(n)) ? "open" : "later");
/** What to learn next: something begun and reachable, or else the open one that leads to the most. */
export function nextUp(inside: Set<string>, have: Set<string>, e: Evidence) {
  const ready = [...inside].filter((id) => !have.has(id) && BY.get(id)!.needs.every((n) => have.has(n)));
  return ready.sort((a, b) => Number(Boolean(e[b]?.done)) - Number(Boolean(e[a]?.done)) || opens(b, inside).length - opens(a, inside).length)[0] ?? null;
}

export interface Placed { id: string; row: number; /** From the left, out of 100. */ x: number }
/** Rows from the first ideas down to the goal. Each idea stands just above what needs it, and near what it is joined to, so the lines stay short. */
export function layout(goal: string[]) {
  const inside = before(goal), under = (id: string) => [...inside].filter((x) => BY.get(x)!.needs.includes(id)), depth = new Map<string, number>();
  const deep = (id: string): number => { if (!depth.has(id)) depth.set(id, Math.max(0, ...under(id).map((x) => deep(x) + 1))); return depth.get(id)!; };
  const last = Math.max(...[...inside].map(deep)), rows: string[][] = Array.from({ length: last + 1 }, () => []);
  for (const { id } of CONCEPTS) if (inside.has(id)) rows[last - deep(id)]!.push(id);
  const x = new Map<string, number>(), place = (row: string[]) => row.forEach((id, i) => x.set(id, ((i + 0.5) / row.length) * 100)), middle = (ids: string[], own: number) => (ids.length ? ids.reduce((n, id) => n + x.get(id)!, 0) / ids.length : own);
  rows.forEach(place);
  for (let turn = 0; turn < 4; turn++) for (const row of turn % 2 ? rows : [...rows].reverse()) { const want = new Map(row.map((id) => [id, middle(turn % 2 ? BY.get(id)!.needs : under(id), x.get(id)!)])); row.sort((a, b) => want.get(a)! - want.get(b)!); place(row); }
  return { inside, rows: rows.length, placed: rows.flatMap((row, r) => row.map((id): Placed => ({ id, row: r, x: x.get(id)! }))), lines: [...inside].flatMap((to) => BY.get(to)!.needs.map((from) => ({ from, to }))) };
}
