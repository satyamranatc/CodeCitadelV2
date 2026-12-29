import { hasMinRole, isStaffRole, type Role } from "./rbac";
import type { PostKind } from "./types";
export const PUBLIC_KINDS = ["talk", "built", "found", "help", "win"] as const satisfies readonly PostKind[];
/** Everything the post box can write. A recommendation has its own small form, so it isn't one of these. */
export const KINDS = ["talk", "built", "found", "help", "win", "placement"] as const satisfies readonly PostKind[];
/** What a post is about: its name while writing, the same thing in the filter, and what the empty box asks. */
export const KIND: Record<PostKind, { name: string; many: string; ask: string; none: string }> = {
  talk: { name: "Update", many: "Updates", ask: "What did you learn, build or get stuck on today?", none: "No updates yet. Share what you learnt today." },
  built: { name: "I built this", many: "Builds", ask: "What did you build, and what was the hard part?", none: "Finished a page or a program? Show it here." },
  found: { name: "Look what I found", many: "Finds", ask: "A tool, a trick or a video worth sharing?", none: "Found a useful tool, trick or video? Share the link." },
  help: { name: "I’m stuck", many: "Doubts", ask: "What did you try, and what happened instead?", none: "No open doubts. Ask the first one." },
  win: { name: "Small win", many: "Wins", ask: "What finally worked today?", none: "Something finally worked? Tell everyone." },
  placement: { name: "Placement", many: "Placements", ask: "Share an official placement drive, hiring update, or student selection...", none: "No placement updates yet. Official drives and selection news from The Prime Step will appear here." },
  pick: { name: "Recommendation", many: "Recommendations", ask: "Why is it worth it?", none: "Movies, videos, books and PDFs your teachers like will collect here." },
  reflection: { name: "Idea Worth Thinking About", many: "Ideas Worth Thinking About", ask: "An idea worth sitting with.", none: "Aethria’s thoughtful reflections inspired by teacher recommendations will appear here." },
};

/** Suggested hashtags shown when composing a post: tech/languages plus research, self learning, life, and casual. */
export const SUGGESTED_TAGS = [
  "python", "javascript", "java", "cpp", "react", "html", "css", "sql", "ai", "devops", "git", "dsa", "webdev", "powerbi",
  "research", "selflearning", "life", "casual",
] as const;

/** The words above speak to a student. The same kinds, said the way a teacher or the office would use them; whatever isn't here fits everyone. */
type Words = Partial<Record<PostKind, Partial<(typeof KIND)[PostKind]>>>;
const STAFF: Words = {
  built: { ask: "What did you make, and who is it for?", none: "Made something for your students? Show it here." },
  help: { name: "Question", ask: "What would you like to ask everyone?", none: "No open doubts right now." },
  win: { ask: "What went well? Tell everyone." },
};
const TEACHER: Words = { ...STAFF, talk: { ask: "Share a tip, news or something useful for your students", none: "No updates yet. Share a tip or some news with your students." } };
const OFFICE: Words = { ...STAFF, talk: { ask: "Share news or an announcement with everyone", none: "No updates yet. Share some news with everyone." }, built: { ask: "What did you or your team make, and who is it for?", none: "Made something for the institute? Show it here." } };
const office = (role?: Role | null) => hasMinRole(role, "management");
/** A kind in the words that fit the person: the one writing, or for a post's label, its writer. */
export const kindFor = (kind: PostKind, role?: Role | null) => ({ ...KIND[kind], ...(office(role) ? OFFICE : isStaffRole(role) ? TEACHER : {})[kind] });
/** What the closed post box says. */
export const inviteFor = (role?: Role | null) => (office(role) ? "Share something with everyone" : isStaffRole(role) ? "Share something with your students" : "Share what you're learning");
/** Topics offered while writing. Anyone can still type any topic. */
export const tagsFor = (role?: Role | null): readonly string[] => (isStaffRole(role) ? ["news", "event", "workshop", ...SUGGESTED_TAGS.filter((t) => t !== "selflearning")] : SUGGESTED_TAGS);
