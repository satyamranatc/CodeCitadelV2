import "server-only";
import { cache } from "react";
import { TOPICS } from "@/lib/dsa";
import { Journey } from "./path";

/** Kept beside the courses: one record for each person, so a phone and a laptop show the same ticks. */
export const dsaId = (user: string) => `${user}:dsa`;
export const dsaProgress = cache(async (user: string) => {
  const done = (await Journey.findById(dsaId(user)).select("done").lean())?.done ?? {}, known = new Set(TOPICS.filter((t) => done[t.slug]).map((t) => t.slug));
  return { known, next: TOPICS.find((t) => !known.has(t.slug)) ?? null };
});
