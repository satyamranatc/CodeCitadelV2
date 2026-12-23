import type { ArtName } from "@/lib/roadmaps";
import type { Point } from "./maths";
import type { Pic } from "./pics";

/** Courses: worlds with levels, levels with chapters, and chapters made of scenes, one idea on each. They have nothing to do with the notes. */
export type PathId = "networking" | "git" | "coa" | "vscode" | "shortcuts" | "ai-maths";
type Step = [from: number, to: number, label: string, say: string, how?: "lost" | "lock"];
/** The part of a scene you can touch. */
export type Stage =
  | { v: "wire"; actors: [name: string, icon: string][]; steps: Step[] }
  | { v: "net"; nodes: [id: string, name: string, icon: string, x: number, y: number][]; links: [string, string, string?][]; zones?: [number, number, number, number, string][]; routes: { name: string; path: string[]; say: string; stop?: boolean; back?: boolean }[] }
  | { v: "envelope" } | { v: "speed" } | { v: "subnet"; ip?: string; prefix?: number }
  | { v: "order"; items: string[] }
  | { v: "lanes"; max: number; unit: string; lanes: { name: string; note?: string; blocks: [string, number, number, number][] }[] }
  /** Lines of text as they are sent or typed, and what each one means. */
  | { v: "lines"; title?: string; rows: [code: string, say?: string][] }
  /** Cards that are turned over with a tap: a question or a name in front, the answer behind. */
  | { v: "cards"; items: [front: string, back: string][] }
  /** A terminal with a small Git. `start` runs first, `goal` is checked after every command, and `tips` is one way to get there. */
  | { v: "git"; start?: string[]; task: string; goal: string[]; tips: string[] }
  | { v: "bits"; from?: number; signed?: boolean; targets: number[] }
  | { v: "gates"; only?: ("AND" | "OR" | "XOR" | "NAND" | "NOR" | "NOT")[] } | { v: "adder" } | { v: "float"; from?: number }
  | { v: "cpu"; program: (string | number)[]; names?: Record<number, string> }
  | { v: "cache" }
  /** Pictures of a screen, one for each thing to do, on Windows and on a Mac. */
  | { v: "pics"; win: Pic[]; mac: Pic[] }
  /** A keyboard that lights up the shortcuts with these names. */
  | { v: "keys"; ids: string[] }
  | { v: "pipe"; ways: { name: string; say: string; rows: [name: string, start: number, stages: string[]][] }[] }
  /** The maths of AI. `fit` is a line somebody turns by hand until its loss is at most `goal`. */
  | { v: "fit"; points: Point[]; x: string; y: string; start: [w: number, b: number]; w: [min: number, max: number, step: number]; b: [min: number, max: number, step: number]; goal: number }
  | { v: "slope" } | { v: "descent"; rates: number[] } | { v: "curve" } | { v: "wall" } | { v: "squash" } | { v: "matrix" } | { v: "mini" } | { v: "race" } | { v: "filter" } | { v: "focus" }
  | { v: "heat"; before: string; words: [word: string, score: number][] }
  /** A sum worked out line by line. Each line is calculated again by a test, so `sum` holds only numbers and signs, or is empty. */
  | { v: "work"; rows: [what: string, sum: string, is: string, why?: string][] }
  /** Python with what it prints. scripts/check-ai-maths.ts runs every one of them. */
  | { v: "code"; code: string; out: string; task?: string; answer?: string; prints?: string }
  /** How long things take, stretched so that the shortest lasts one second. */
  | { v: "times"; items: [name: string, real: string, felt: string, seconds: number][] };
export interface Scene { kind: "scene"; title: string; say: string[]; stage?: Stage; /** The one line worth keeping. */ keep?: string }
/** `a[0]` is the right answer. They are mixed before anyone sees them. */
export interface Check { kind: "check"; q: string; a: string[]; why: string }
export interface Chapter { slug: string; title: string; hook: string; steps: (Scene | Check)[]; test: Check[] }
export interface Level { name: string; goal: string; art: ArtName; chapters: Chapter[] }
export interface Path { id: PathId; name: string; line: string; about: string; art: ArtName; levels: Level[] }

/** Short to write: a scene, its paragraphs split by an empty line. */
export const scene = (title: string, say: string, stage?: Stage, keep?: string): Scene => ({ kind: "scene", title, say: say.trim().split(/\n\s*\n/).map((p) => p.trim().replace(/\s*\n\s*/g, " ")), ...(stage && { stage }), ...(keep && { keep }) });
export const ask = (q: string, a: string[], why: string): Check => ({ kind: "check", q, a, why });
