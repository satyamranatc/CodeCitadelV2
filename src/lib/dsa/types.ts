import type { Given } from "./steps";

export type Ask = "list" | "target" | "text" | "place";
export interface Topic {
  slug: string; name: string; group: string;
  /** The everyday thing it is like. `hook` is that in a few words, for the card. */ hook: string; like: string;
  /** How it works, in three short lines. */ idea: [string, string, string];
  /** What it is shown with first. */ start: Given;
  /** What a student may change, with its label and limits. */ asks: { what: Ask; label: string; most?: number; min?: number; max?: number; hint?: string }[];
  /** A line ends with ~name when a step can point at it. */ code: { python: string; java: string };
  costs: [job: string, big: string, why: string][];
  slip: [wrong: string, right: string]; use: string;
  quiz: { q: string; options: string[]; right: number; why: string }[];
}
