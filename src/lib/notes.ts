import type { ArtName } from "./roadmaps";
import data from "./subjects.json";

/**
 * Notes anyone can read, by subject and chapter. The chapter lists are each subject's own roadmap. To publish a chapter, give it a `body`: "Coming soon" goes away and Google may list the page.
 */
export interface Chapter { slug: string; title: string; about: string; covers: string[]; guides?: [name: string, url: string][]; /** A long subject is split into parts. The name stands above the first chapter of each. */ part?: string; body?: true }
export interface NotesSubject { slug: string; name: string; chapters: Chapter[]; /** Reading time of all that is written. `npm run notes` fills it in. */ minutes?: number }
export const SUBJECTS = data as unknown as NotesSubject[];
/** What every developer needs, whichever language they write. Courses shows these as coming soon until they are written. */
export const FOUNDATIONS = ["command-line", "networking", "git", "computer-architecture", "operating-system"];
export const GROUPS: [name: string, slugs: string[]][] = [
  ["Programming languages", ["python", "java", "java-advanced", "c", "cpp"]],
  ["Building for the web", ["html", "css", "javascript", "react", "webdev-internals", "spring-boot"]],
  ["Data and AI", ["sql", "power-bi", "power-bi-dax", "pandas", "pyspark", "ai", "genai"]],
  ["For every programmer", FOUNDATIONS],
  ["Shipping and testing", ["devops", "api-testing"]],
  ["Office and accounts", ["excel", "tally"]],
];
/** The little drawing each subject goes by, and what it is in words a beginner knows. */
export const LOOKS: Record<string, [art: ArtName, plain: string]> = {
  excel: ["table", "From \"what is a cell?\" to finding out why a shop loses money. With real screenshots and a file to practise on."],
  tally: ["books", "From \"why write it down?\" to a full month of a shop: accounts, vouchers, stock, GST and the balance sheet."],
  python: ["snake", "The friendliest first language. It reads almost like English."], java: ["cup", "The steady one that banks and big companies run on."], "java-advanced": ["rocket", "Everything between OOP and Spring Boot: strings, collections, threads and the web."], c: ["gear", "How a computer really works, one small step at a time."], cpp: ["blocks", "C with building blocks. Games and fast programs love it."],
  html: ["browser", "The bones of every web page, in examples you can change right here."], css: ["palette", "From the first colour to real design taste: layout, phones, a trained eye, and Tailwind."], javascript: ["bolt", "What makes a page move, answer and react."], react: ["network", "Build apps from small pieces. Start with JavaScript, press every example, and end with your own project."], "webdev-internals": ["server", "What really happens behind fetch(): APIs, the network under them, and the server inside."], "spring-boot": ["plant", "Java for the part of a website nobody sees."],
  pandas: ["panda", "From a messy file to an answer people trust: NumPy, pandas, charts, statistics and the modern tools."], pyspark: ["bolt", "Too much data for one computer? Let many of them share the work."], sql: ["database", "Ask a database a question and get the exact answer."], "power-bi": ["chart", "Turn a boring sheet into a picture your boss understands."], "power-bi-dax": ["table", "The formulas behind Power BI: totals, shares and growth, in plain words."], ai: ["robot", "How a machine learns from examples, without magic."], genai: ["bubble", "What happens inside ChatGPT, and how to build with it."],
  devops: ["server", "Take an app from your laptop to the whole world."], git: ["tree", "Save every version of your work, and never lose one."], "api-testing": ["target", "Check that two programs really understand each other."], "computer-architecture": ["chip", "Computer Organisation and Architecture: what sits inside the box, and why it makes your code fast or slow."],
  "command-line": ["bolt", "The black window, without fear. Work faster than any mouse."], networking: ["network", "What really happens between your app and the server, one packet at a time."], "operating-system": ["gear", "Processes, threads and memory: what runs underneath your program."],
};
/** Something to search for in each subject, shown in the empty search field. */
const EXAMPLES: Record<string, string> = { python: "slicing", java: "constructor", "java-advanced": "HashMap", html: "forms", css: "flexbox", react: "useEffect", "webdev-internals": "cookies", sql: "left join", "power-bi-dax": "CALCULATE", pandas: "groupby", pyspark: "partitions", ai: "overfitting", genai: "embeddings", devops: "docker", git: "merge conflict", networking: "DNS", excel: "XLOOKUP", tally: "GST" };
export const exampleOf = (s: NotesSubject) => EXAMPLES[s.slug];
export const notesFor = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
export const isReady = (s: NotesSubject) => s.chapters.some((c) => c.body);
/** Subjects for people who don't write programs. They have their own tab at NON_IT_PATH, which shows only once one of them is written. */
export const NON_IT = ["excel", "tally"], NON_IT_PATH = "/notes/non-it";
export const isNonIt = (s: NotesSubject) => NON_IT.includes(s.slug);
export const NON_IT_READY = SUBJECTS.some((s) => isNonIt(s) && isReady(s));
/** The list a subject stands in, for the way back from it. */
export const listOf = (s: NotesSubject) => (isNonIt(s) && NON_IT_READY ? NON_IT_PATH : "/notes");
