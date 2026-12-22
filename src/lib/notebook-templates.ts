import type { ArtName } from "./roadmaps";

export type NotebookTheme = "classic" | "cream" | "grid" | "sky";

export interface NotebookConfig {
  topics: string[];
  criteria: string[];
  templateId?: string;
  theme?: NotebookTheme;
}

export interface NotebookAiReview {
  marks: number;
  maxMarks: number;
  summary: string;
  strengths: string[];
  improvements: string[];
  criteriaScores: { name: string; score: number; max: number; note: string }[];
  at: Date | string;
}

/** The shelves of the gallery, each with its own little friend. */
export const NOTEBOOK_SHELVES = {
  web: ["Web development", "browser"], python: ["Python", "snake"], java: ["Java", "cup"], data: ["Databases and data", "database"], ai: ["AI", "robot"],
  cloud: ["Cloud and security", "server"], marketing: ["Digital marketing", "chart"], career: ["Career", "trophy"],
} as const satisfies Record<string, readonly [string, ArtName]>;
export type NotebookShelf = keyof typeof NOTEBOOK_SHELVES;

export interface NotebookTemplate {
  id: string;
  shelf: NotebookShelf;
  title: string;
  /** One line for the teacher: what students end up with. */
  about: string;
  theme: NotebookTheme;
  points: number;
  /** About how long a student writes, in minutes. */
  minutes: number;
  /** What the student reads first. */
  instructions: string;
  /** "Name: what to cover". The name becomes the heading in the notebook. */
  topics: string[];
  criteria: string[];
}

export const DEFAULT_CRITERIA = [
  "Every topic is covered",
  "The idea is understood, not copied",
  "The facts are right",
  "Real examples are given",
  "Neat headings and lists",
];

const t = (id: string, shelf: NotebookShelf, title: string, about: string, theme: NotebookTheme, points: number, minutes: number, instructions: string, topics: string[], criteria: string[] = [...DEFAULT_CRITERIA]): NotebookTemplate =>
  ({ id, shelf, title, about, theme, points, minutes, instructions, topics, criteria });

export const NOTEBOOK_TEMPLATES: NotebookTemplate[] = [
  t("how-web-works", "web", "What happens when you open a website", "The journey from a typed address to a page on the screen.", "cream", 30, 40,
    "Type an address in your browser and press Enter. Explain everything that happens next, as if you were telling a younger cousin.",
    ["The address: what each part of a URL means", "Finding the server: DNS in simple words", "Asking and answering: requests, responses and status codes", "Drawing the page: what HTML, CSS and JavaScript each do", "Staying safe: what the lock and HTTPS mean"]),
  t("html-css-basics", "web", "HTML and CSS: my page builder's notes", "Notes a beginner can keep open while building a first page.", "classic", 30, 45,
    "Write the notes you wish you had on day one. Add a small piece of code for every topic and say what it does.",
    ["Page structure: head, body and meaningful tags", "Selectors: tag, class, id and which one wins", "The box model: content, padding, border and margin", "Flexbox and grid: when to use which", "Phone screens: media queries and flexible sizes"]),
  t("react-modern-js", "web", "JavaScript and React: why it works that way", "The ideas behind hooks, promises and re-rendering.", "cream", 50, 60,
    "Don't stop at what each thing is. For every topic, write why it exists and one bug you would get without it.",
    ["Closures and scope: how a function remembers", "Async code: promises, async and await, and catching errors", "Rendering: what makes React draw again, and why keys matter", "State and refs: useState, useRef and when each fits", "Effects: what belongs in useEffect, and cleaning up", "Speed: memo, useMemo and useCallback, and when to skip them"]),
  t("system-design-case-study", "web", "Design an app on paper", "A full plan for a real app: screens, data, API and safety.", "grid", 50, 75,
    "Pick an app you use, such as food delivery, a classroom or a shop. Plan how you would build it, and give a reason for every choice.",
    ["The problem: who uses it and what they come to do", "The data: tables or collections, and how they connect", "The API: five main endpoints with their status codes", "Who can do what: sign-in, roles and checks", "When it grows: caching, pages of results and slow spots"]),
  t("python-first-steps", "python", "Python basics in my own words", "Variables, loops and functions, explained by the student.", "classic", 30, 40,
    "Explain each topic simply, then type one small example and write what it prints.",
    ["Variables and types: names, numbers, text and True or False", "Decisions: if, elif and else", "Loops: for, while, break and continue", "Functions: inputs, return, and why we write them", "Lists and dictionaries: when to use which"]),
  t("python-oop-notes", "python", "Classes and objects in Python", "OOP with one running example, from class to inheritance.", "classic", 40, 50,
    "Choose one example, such as a bank, a school or a game, and use it for every topic so the ideas connect.",
    ["Classes and objects: the plan and the thing built from it", "The constructor: what __init__ and self do", "Hiding details: _name, __name and why it helps", "Inheritance: sharing code, overriding and super()", "Kinds of methods: instance, class and static", "Special methods: __str__, __repr__ and __eq__"]),
  t("pandas-notes", "python", "Cleaning messy data with pandas", "A step by step routine for any untidy file.", "grid", 40, 50,
    "Imagine a file of student fees with gaps, repeats and wrong dates. Write how you would clean it, step by step.",
    ["First look: head, info and describe", "Missing values: find them, then fill or drop with a reason", "Repeats and wrong types: duplicates, dates and numbers stored as text", "Picking rows: loc, iloc and conditions", "Groups: groupby, with one question it answers"]),
  t("java-collections-concurrency", "java", "Java collections and threads", "Interview-ready notes on what to use and why.", "classic", 50, 60,
    "Write notes you could read ten minutes before an interview. Say how each thing works inside, not only how to call it.",
    ["Strings: why they never change, the pool and StringBuilder", "HashMap: buckets, equals and hashCode", "Choosing a collection: ArrayList, LinkedList, HashSet and TreeSet", "Streams: map, filter, collect and Optional", "Threads: synchronized, volatile and ExecutorService"]),
  t("java-oop-notes", "java", "The four ideas of OOP in Java", "Encapsulation, inheritance, polymorphism and abstraction with real examples.", "cream", 40, 50,
    "Use something from daily life for each idea first, and only then show it in Java.",
    ["Encapsulation: private fields, getters and setters", "Inheritance: extends, super and what not to inherit", "Polymorphism: overloading and overriding", "Abstraction: abstract classes and interfaces compared", "Putting it together: one small design that uses all four"]),
  t("sql-joins-indexing", "data", "SQL joins, groups and ranking", "The questions asked in every data interview.", "grid", 40, 50,
    "Draw two small tables at the top, such as customers and orders. Use the same two tables in every example.",
    ["Joins: inner, left and self join", "Order of work: WHERE, GROUP BY and HAVING", "Ranking: ROW_NUMBER, RANK and DENSE_RANK", "Queries inside queries: CTEs and subqueries", "Indexes: how they speed a search, and when they don't help"]),
  t("dbms-roadmap-web-dev", "data", "Databases, from first table to big app", "A long project notebook. Give it two weeks.", "grid", 100, 240,
    "<p>This is your database handbook. Take one app, such as a classroom or a shop, and grow its database topic by topic.</p><ul><li><strong>First:</strong> tables, keys and simple queries.</li><li><strong>Then:</strong> a clean design with no repeated data.</li><li><strong>Last:</strong> speed, safety and many users.</li></ul>",
    ["Database basics: DBMS and RDBMS, SQL and NoSQL, types and keys", "SQL basics: reading, adding, changing, filtering and grouping", "Relationships: one to one, one to many, many to many", "Normal forms: 1NF, 2NF, 3NF and BCNF, with one messy table fixed", "Joins: every kind, on your own tables", "Transactions: ACID, commit, rollback and isolation", "Indexes and speed: B-trees, EXPLAIN and the N+1 problem", "Advanced SQL: views, triggers, CTEs and window functions", "Working with a backend: connections, ORMs, migrations and backups", "Safety and size: SQL injection, roles, replicas and sharding"],
    ["All ten topics are covered", "The design is sound: keys, relationships and normal forms", "The SQL is right", "Safety and speed are understood", "Explained in your own words", "Neat headings and lists"]),
  t("powerbi-dax-modeling", "data", "Power BI: models and measures", "Star schema, filter context and time, made simple.", "sky", 40, 50,
    "Use one shop's sales data as your example all the way through.",
    ["Star schema: facts, dimensions and why one flat table hurts", "Getting data: import, DirectQuery and mixed", "Columns and measures: where each is worked out", "Context: row context, filter context and CALCULATE", "Time: a date table, year to date and last year"]),
  t("statistics-basics", "data", "Statistics a data analyst uses daily", "Averages, spread and correlation without fear.", "sky", 30, 45,
    "For each topic, make up a tiny set of numbers and work it out by hand once.",
    ["Averages: mean, median and mode, and which one lies", "Spread: range, variance and standard deviation", "Odd values: finding them and what to do", "Correlation: moving together is not causing", "Samples: why size and choice matter"]),
  t("genai-web-dev", "ai", "Where AI helps a web developer", "Five real uses, with the limits of each.", "cream", 50, 50,
    "Find one real product for each topic. Write what the AI does there, and one thing that can go wrong.",
    ["Building screens: AI while writing HTML, CSS and React", "Chat helpers: how a chatbot sits inside a website", "Writing and fixing code: what to trust and what to check", "Made for you: recommendations and personal pages", "Real examples: three websites that use AI well"]),
  t("ai-terminology-web-dev-2026", "ai", "The AI dictionary", "Thirteen groups of AI words every developer hears.", "sky", 100, 240,
    "<p>Build your own dictionary of AI. Explain each word in one or two lines a friend would understand, then give one example from a web app.</p><p>Go in order. The later words use the earlier ones.</p>",
    ["The big picture: AI, machine learning, deep learning and generative AI", "Kinds of models: large, small, open, closed and multimodal", "Inside a model: tokens, context window, attention and temperature", "Prompts: system prompts, examples and structured answers", "Using an API: keys, streaming and tool calling", "Memory and search: embeddings, vector databases and RAG", "Agents: planning, using tools and working together", "MCP: clients, servers, tools and resources", "Frameworks: SDKs, LangChain, LangGraph and LlamaIndex", "Safety: made-up answers, guardrails and prompt injection", "Teaching a model: fine-tuning, LoRA and RLHF", "Running a model: GPUs, quantization, Ollama and vLLM", "Measuring: evals, speed, cost and quality"],
    ["All thirteen groups are covered", "The meanings are right and simple", "Examples come from real web apps", "Safety and measuring are understood", "Close ideas are compared, such as RAG and fine-tuning", "Neat headings and lists"]),
  t("ml-first-model", "ai", "My first machine learning model", "The full path from a question to a tested model.", "grid", 40, 60,
    "Choose a question, such as guessing house rent. Follow it through every topic.",
    ["The question: what goes in and what comes out", "The data: features, labels and cleaning", "Training and testing: why we split the data", "Choosing a model: regression or classification", "Checking it: accuracy, precision, recall and overfitting"]),
  t("docker-deploy-notes", "cloud", "From my laptop to the internet", "Docker, CI and deployment in plain words.", "grid", 40, 50,
    "Tell the story of one small app going live. Add the commands you would type.",
    ["Images and containers: the recipe and the dish", "A Dockerfile: every line explained", "Many containers: Compose, networks and volumes", "Automatic checks: what CI does on every push", "Going live: servers, domains and reading the logs"]),
  t("cyber-safety-notes", "cloud", "How attacks work, and how to stop them", "Common attacks explained so students can defend.", "classic", 40, 50,
    "For each topic write how the attack works, who gets hurt, and the defence. Never try these on a system that isn't yours.",
    ["Phishing: how people are fooled, and the signs", "Passwords: hashing, salt and two-step sign-in", "SQL injection: the mistake and the fix", "Scripts in pages: what XSS is and how to clean input", "Good habits: updates, backups and least access"]),
  t("seo-notes", "marketing", "How Google finds a page", "SEO basics with one local business as the example.", "cream", 30, 45,
    "Choose a real shop or institute in your city. Write how you would help people find it.",
    ["How search works: crawling, indexing and ranking", "Keywords: what people really type, and why", "On the page: titles, headings, pictures and speed", "Links and trust: who points to you", "Local search: maps, reviews and opening hours"]),
  t("campaign-plan", "marketing", "Plan a campaign for a small business", "Audience, message, budget and what to measure.", "sky", 40, 50,
    "You have 10,000 rupees and one month. Plan it so the owner could follow it without you.",
    ["The people: who they are and where they spend time", "The message: one promise in one line", "The channels: which two you choose, and why", "The money: week by week", "The result: the three numbers you would watch"]),
  t("interview-stories", "career", "My interview answers", "Honest stories students can tell with confidence.", "cream", 30, 45,
    "Use true things from your own life and projects. Short and honest beats long and grand.",
    ["About me: who you are in five lines", "My best project: the problem, what you did and what changed", "A mistake: what went wrong and what you do now", "Working with others: one time it was hard", "My questions: three to ask the interviewer"],
    ["Every question is answered", "The stories are real and clear", "What you did yourself is easy to see", "Short, honest sentences"]),
];

const ALLOWED_TAGS = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s", "strike", "h1", "h2", "h3", "h4",
  "ul", "ol", "li", "blockquote", "code", "pre", "hr", "mark", "div", "span",
]);

/** Strips scripts, event handlers, and unsafe tags from rich-text notebook HTML so it is safe to store and render. */
export function sanitizeNotebookHtml(raw: string): string {
  if (!raw) return "";
  let clean = raw.replace(/\u200b/g, "")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<(script|style|iframe|object|embed|form|input|button|meta|link)[^>]*\/?>/gi, "");

  // One pass over every "<". What is left is a bare allowed tag or the plain sign, so no attribute or half-written tag can get through.
  clean = clean.replace(/<(\/?)([a-z][a-z0-9]*)\b[^<>]*>|</gi, (_, end: string | undefined, name: string | undefined) => {
    const tag = name?.toLowerCase();
    if (!tag) return "&lt;";
    if (!ALLOWED_TAGS.has(tag)) return "";
    if (tag === "br" || tag === "hr") return end ? "" : `<${tag} />`;
    return `<${end}${tag}>`;
  });
  // Browsers put a new list inside a paragraph, which breaks into empty lines when it is read back.
  return clean.replace(/<p>(?=<(?:ul|ol|h[1-4]|blockquote|pre)>)/g, "").replace(/(<\/(?:ul|ol|h[1-4]|blockquote|pre)>)<\/p>/g, "$1").replace(/<p>\s*<\/p>/g, "").trim();
}

/** Converts notebook HTML into clean structured plain text for AI evaluation and word counting. */
export function notebookHtmlToText(html: string): string {
  return html
    .replace(/<\/(p|div|h[1-4]|li|blockquote|pre|tr)>/gi, "\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/\u200b/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&amp;/g, "&")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function countWords(text: string): number {
  const t = text.trim();
  return t ? t.split(/\s+/).filter((w) => w !== "•").length : 0;
}

/** "Keys: primary and foreign" is the heading "Keys", with the rest as a hint. Older topics use a dash and a number. */
export function topicParts(topic: string): { name: string; hint: string } {
  const [, name, hint] = topic.replace(/^\s*\d+[.)]\s*/, "").match(/^(.{2,70}?)(?::\s+|\s+—\s+)([\s\S]+)$/) ?? [];
  return name ? { name: name.trim(), hint: hint!.trim() } : { name: topic.trim(), hint: "" };
}
const plainWords = (x: string) => x.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
/** Few enough that a short, honest answer counts, and too many for one line. */
export const ENOUGH_WORDS = 25;

/** How much is written under each topic's heading. */
export function topicProgress(html: string, topics: string[]): { name: string; hint: string; words: number; done: boolean }[] {
  const under = new Map<string, number>();
  for (const part of html.split(/(?=<h2[^>]*>)/i)) {
    const head = part.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/i);
    if (!head) continue;
    const key = plainWords(notebookHtmlToText(head[1]!));
    under.set(key, (under.get(key) ?? 0) + countWords(notebookHtmlToText(part.slice(head[0].length))));
  }
  return topics.map((topic) => {
    const { name, hint } = topicParts(topic), words = under.get(plainWords(name)) ?? under.get(plainWords(topic)) ?? 0;
    return { name, hint, words, done: words >= ENOUGH_WORDS };
  });
}
