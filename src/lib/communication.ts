import type { Lang, Voice } from "./career";

export type CommMode = "english" | "explain";

export interface CommFeedback {
  /** Spoken reply to continue the conversation. */
  reply: string;
  /** Devanagari + English text for the Hindi voice when speaking Hinglish; empty in English. */
  say: string;
  /** What the student did right (clarity, grammar, accuracy, or structure). */
  right: string;
  /** What was wrong, unclear, or missing. */
  wrong: string;
  /** A cleaner, more confident way to say the exact same idea. */
  nicer: string;
  /** 1 to 10, for how clear and correct this one answer was. */
  score: number | null;
}

export interface CommTurn {
  id: string;
  role: "coach" | "student";
  text: string;
  say?: string;
  feedback?: Omit<CommFeedback, "reply" | "say">;
}

/** Everyday & workplace conversation prompts for Tab 1 (Fluent English Talk). */
export const ENGLISH_TOPICS: string[] = [
  "Tell me about a project or assignment you enjoyed working on recently.",
  "If you could build one useful app for your college or city, what would it do?",
  "Do you learn better by watching videos, reading notes, or building things yourself? Why?",
  "Describe a time you got stuck on a tough problem and how you finally solved it.",
  "What does a productive study day look like for you?",
  "If you had to explain what you are studying to your grandparents, how would you describe it?",
  "Is remote work better than working from an office for fresh graduates?",
  "What is one skill outside coding that every developer should learn?",
  "Tell me about a mistake that taught you something valuable.",
  "How has AI changed the way students learn and prepare for jobs?",
  "If you had 2 minutes to introduce yourself to a hiring manager, what would you say?",
  "What motivates you to stay consistent when a subject feels difficult?",
];

export interface CoreSubject {
  id: string;
  name: string;
  topics: string[];
}

/** Core syllabus topics for Tab 2 (Explain & Present a Topic). */
export const CORE_TOPICS: CoreSubject[] = [
  {
    id: "python",
    name: "Python",
    topics: [
      "Difference between a list, a tuple, and a dictionary in Python",
      "How functions and return values work (and why print is not return)",
      "What a virtual environment (venv) is and why every project uses one",
      "How recursion works and why a base case is mandatory",
      "Mutable vs immutable objects in Python with a simple example",
    ],
  },
  {
    id: "sql",
    name: "SQL & Data",
    topics: [
      "Difference between INNER JOIN and LEFT JOIN with a real example",
      "Primary Key vs Foreign Key and how two tables stay connected",
      "Difference between WHERE and HAVING in a SQL query",
      "Why database indexes speed up SELECT queries and their trade-off",
      "Why cleaning messy data matters before building a Power BI dashboard",
    ],
  },
  {
    id: "ai",
    name: "AI & ML",
    topics: [
      "Supervised vs Unsupervised Machine Learning in plain words",
      "Overfitting vs Underfitting and how Cross-Validation catches it",
      "Why Accuracy can be misleading on imbalanced data (Precision vs Recall)",
      "How a Neural Network learns using forward pass and backpropagation",
      "Why feature scaling matters for KNN and Linear Regression but not Decision Trees",
    ],
  },
  {
    id: "genai",
    name: "GenAI & LLMs",
    topics: [
      "Why Transformers replaced RNNs and LSTMs for language models",
      "What tokens, embeddings, and Cosine Similarity are in simple words",
      "How RAG (Retrieval-Augmented Generation) reduces hallucinations",
      "RAG vs Fine-Tuning: when to choose which",
      "What an AI Agent and MCP (Model Context Protocol) do",
    ],
  },
  {
    id: "web",
    name: "Web Dev",
    topics: [
      "What happens between typing a URL and seeing a webpage in your browser",
      "Difference between Flexbox and CSS Grid and when to use each",
      "How a REST API works (GET, POST, status codes 200, 401, 404, 500)",
      "Why API keys must stay on the backend and never in React frontend code",
      "Cookies vs Tokens: how a website remembers that you are logged in",
    ],
  },
  {
    id: "java",
    name: "Java & OOP",
    topics: [
      "The four pillars of OOP (Encapsulation, Inheritance, Polymorphism, Abstraction)",
      "Difference between an Abstract Class and an Interface in Java",
      "How ArrayList differs from HashMap and when to use each",
      "What Spring Boot does and how Controller -> Service -> Repository layers work",
    ],
  },
];

export const DEFAULT_VOICE: Voice = "kavita";
export const DEFAULT_LANG: Lang = "english";

/** As much of the talk as the coach needs to follow it, kept inside what the server accepts. */
export const recent = (turns: CommTurn[]) => turns.slice(-8).map((t) => ({ role: t.role, text: t.text.slice(0, 900) }));
/** What is worth keeping from a talk. A better way to say something only counts when something was wrong, or the list gets too long to use. */
export interface TalkNotes { answers: number; /** Out of 10, the average of every answer. */ score: number | null; good: string[]; fixes: { id: string; said: string; wrong: string; nicer: string }[] }
export interface PastTalk { id: string; mode: CommMode; topic: string; at: string; notes: TalkNotes }
/** How one kind of talk has gone so far. */
export function standing(talks: PastTalk[], mode: CommMode) {
  const scores = talks.flatMap((t) => (t.mode === mode && t.notes.score !== null ? [t.notes.score] : []));
  return { talks: talks.filter((t) => t.mode === mode).length, last: scores[0] ?? null, best: scores.length ? Math.max(...scores) : null };
}
export function notesOf(turns: CommTurn[]): TalkNotes {
  const mine = turns.filter((t) => t.role === "student" && t.feedback), scores = mine.flatMap((t) => (t.feedback!.score === null ? [] : [t.feedback!.score]));
  return { answers: mine.length, score: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 10) / 10 : null, good: [...new Set(mine.map((t) => t.feedback!.right).filter(Boolean))].slice(-3), fixes: mine.filter((t) => t.feedback!.wrong).map((t) => ({ id: t.id, said: t.text, wrong: t.feedback!.wrong, nicer: t.feedback!.nicer })) };
}
/** The same first question for everyone on a day, so a class can talk about it together. */
export const topicOfTheDay = (day: string) => ENGLISH_TOPICS[[...day].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % ENGLISH_TOPICS.length]!;
