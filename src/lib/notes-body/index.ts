import type { Body } from "@/lib/notes-types";
import { minutesOf } from "@/lib/reading-time";
import ai from "./ai.json";
import css from "./css.json";
import devops from "./devops.json";
import excel from "./excel.json";
import genai from "./genai.json";
import git from "./git.json";
import html from "./html.json";
import java from "./java.json";
import javaAdvanced from "./java-advanced.json";
import networking from "./networking.json";
import powerBiDax from "./power-bi-dax.json";
import pandas from "./pandas.json";
import pyspark from "./pyspark.json";
import python from "./python.json";
import react from "./react.json";
import sql from "./sql.json";
import tally from "./tally.json";
import webdevInternals from "./webdev-internals.json";

/** The written chapters, kept apart from the chapter list so that only a chapter's own page loads them. */
const BODIES: Record<string, Body> = { ai: ai as unknown as Body, css: css as unknown as Body, html: html as unknown as Body, react: react as unknown as Body, devops: devops as unknown as Body, git: git as unknown as Body, excel: excel as unknown as Body, genai: genai as unknown as Body, java: java as unknown as Body, "java-advanced": javaAdvanced as unknown as Body, networking: networking as unknown as Body, "power-bi-dax": powerBiDax as unknown as Body, sql: sql as unknown as Body, tally: tally as unknown as Body, python: python as unknown as Body, pandas: pandas as unknown as Body, pyspark: pyspark as unknown as Body, "webdev-internals": webdevInternals as unknown as Body };
export function bodyFor(subject: string, chapter: string) {
  const b = BODIES[subject], blocks = b?.chapters[chapter];
  return b && blocks ? { blocks, setup: b.setup, updated: b.updated, minutes: minutesOf(blocks) } : null;
}
