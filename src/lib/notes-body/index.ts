import type { Block, Body } from "@/lib/notes-types";
import ai from "./ai.json";
import genai from "./genai.json";
import javaAdvanced from "./java-advanced.json";
import powerBiDax from "./power-bi-dax.json";
import python from "./python.json";
import sql from "./sql.json";

/** The written chapters, kept apart from the chapter list so that only a chapter's own page loads them. */
const BODIES: Record<string, Body> = { ai: ai as unknown as Body, genai: genai as unknown as Body, "java-advanced": javaAdvanced as unknown as Body, "power-bi-dax": powerBiDax as unknown as Body, sql: sql as unknown as Body, python: python as unknown as Body };
export function bodyFor(subject: string, chapter: string) {
  const b = BODIES[subject], blocks = b?.chapters[chapter];
  return b && blocks ? { blocks, setup: b.setup, updated: b.updated, minutes: Math.max(1, Math.round(words(blocks) / 170)) } : null;
}
/** Reading time counts the words and the code, because code is read too, only not the result tables. */
const words = (blocks: Block[]): number => blocks.reduce((n, b) => n + ("blocks" in b ? words(b.blocks) : 0) + ("text" in b ? count(b.text) : "items" in b ? b.items.reduce((m, x) => m + count(x), 0) : b.t === "code" ? count(b.sql) : b.t === "table" ? count(b.rows.flat().join(" ")) : 0), 0);
const count = (s: string) => s.split(/\s+/).length;
