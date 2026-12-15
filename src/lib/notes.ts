import data from "./subjects.json";

/**
 * Notes anyone can read, by subject and chapter. The chapter lists are each subject's own roadmap; the DevOps one follows
 * Satyam Rana's Deploybook. To publish a chapter, give it a `body`: "Coming soon" goes away and Google may list the page.
 */
export interface Chapter { slug: string; title: string; about: string; covers: string[]; guides?: [name: string, url: string][]; body?: true }
export interface NotesSubject { slug: string; name: string; chapters: Chapter[] }
export const SUBJECTS = data as unknown as NotesSubject[];
export const GROUPS: [name: string, slugs: string[]][] = [
  ["Programming languages", ["python", "java", "c", "cpp"]],
  ["Building for the web", ["html", "css", "javascript", "react", "spring-boot"]],
  ["Data and AI", ["sql", "power-bi", "ai", "genai"]],
  ["Shipping and foundations", ["devops", "git", "api-testing", "computer-architecture"]],
];
export const notesFor = (slug: string) => SUBJECTS.find((s) => s.slug === slug);
export const isReady = (s: NotesSubject) => s.chapters.some((c) => c.body);
export const DEPLOYBOOK = "https://satyamranatc.github.io/DevOpsGuide/";
