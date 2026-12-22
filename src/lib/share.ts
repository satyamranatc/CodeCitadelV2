import type { ArtName } from "./roadmaps";

/** Something on CodeCitadel that staff can hand to a student. `href` is its address here, and also its id. */
export interface Resource { href: string; title: string; about: string; kind: Kind; art: ArtName; /** Found by searching, so the list stays short. */ deep?: true }
export const KINDS = ["Notes", "Interview", "Practice", "Courses", "Career"] as const;
export type Kind = (typeof KINDS)[number];

/** The most that fits in one message, along with a few kind words. */
export const MOST_SHARED = 5;
export const MOST_PEOPLE = 10;
/** What the student reads: the note first, then each thing with its address. */
export const shareText = (note: string, items: { title: string; href: string }[], site: string) => [note.trim() || "Something useful for you:", ...items.map((i) => `${i.title}\n${i.href.startsWith("https://") ? i.href : site + i.href}`)].join("\n\n");
