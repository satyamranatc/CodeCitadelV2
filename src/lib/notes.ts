import type { ArtName } from "./roadmaps";
import data from "./subjects.json";

/**
 * Notes anyone can read, by subject and chapter. The chapter lists are each subject's own roadmap; the DevOps one follows
 * Satyam Rana's Deploybook. To publish a chapter, give it a `body`: "Coming soon" goes away and Google may list the page.
 */
export interface Chapter { slug: string; title: string; about: string; covers: string[]; guides?: [name: string, url: string][]; body?: true }
export interface NotesSubject { slug: string; name: string; chapters: Chapter[] }
export const SUBJECTS = data as unknown as NotesSubject[];
export const GROUPS: [name: string, slugs: string[]][] = [
  ["Programming languages", ["python", "java", "java-advanced", "c", "cpp"]],
  ["Building for the web", ["html", "css", "javascript", "react", "spring-boot"]],
  ["Data and AI", ["sql", "power-bi", "power-bi-dax", "ai", "genai"]],
  ["Shipping and foundations", ["devops", "git", "api-testing", "computer-architecture"]],
];
/** The little drawing each subject goes by, and what it is in words a beginner knows. */
export const LOOKS: Record<string, [art: ArtName, plain: string]> = {
  python: ["snake", "The friendliest first language. It reads almost like English."], java: ["cup", "The steady one that banks and big companies run on."], "java-advanced": ["rocket", "Everything between OOP and Spring Boot: strings, collections, threads and the web."], c: ["gear", "How a computer really works, one small step at a time."], cpp: ["blocks", "C with building blocks. Games and fast programs love it."],
  html: ["browser", "The bones of every web page."], css: ["palette", "The colours, the spacing and the beauty of a page."], javascript: ["bolt", "What makes a page move, answer and react."], react: ["network", "Build a big website out of small pieces you can use again."], "spring-boot": ["plant", "Java for the part of a website nobody sees."],
  sql: ["database", "Ask a database a question and get the exact answer."], "power-bi": ["chart", "Turn a boring sheet into a picture your boss understands."], "power-bi-dax": ["table", "The formulas behind Power BI: totals, shares and growth, in plain words."], ai: ["robot", "How a machine learns from examples, without magic."], genai: ["bubble", "What happens inside ChatGPT, and how to build with it."],
  devops: ["server", "Take an app from your laptop to the whole world."], git: ["tree", "Save every version of your work, and never lose one."], "api-testing": ["target", "Check that two programs really understand each other."], "computer-architecture": ["chip", "What sits inside the box, and what each part does."],
};
export const notesFor = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
export const isReady = (s: NotesSubject) => s.chapters.some((c) => c.body);
export const DEPLOYBOOK = "https://satyamranatc.github.io/DevOpsGuide/";
