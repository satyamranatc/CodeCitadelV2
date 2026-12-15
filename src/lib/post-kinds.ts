import type { PostKind } from "./types";
export const KINDS = ["talk", "built", "found", "help", "win"] as const satisfies readonly PostKind[];
/** What a post is about: its name while writing, the same thing in the filter, and what the empty box asks. */
export const KIND: Record<PostKind, { name: string; many: string; ask: string; none: string }> = {
  talk: { name: "Update", many: "Updates", ask: "What did you learn, build or get stuck on today?", none: "No updates yet. Share what you learnt today." },
  built: { name: "I built this", many: "Builds", ask: "What did you build, and what was the hard part?", none: "Finished a page or a program? Show it here." },
  found: { name: "Look what I found", many: "Finds", ask: "A tool, a trick or a video worth sharing?", none: "Found a useful tool, trick or video? Share the link." },
  help: { name: "I’m stuck", many: "Doubts", ask: "What did you try, and what happened instead?", none: "No open doubts. Ask the first one." },
  win: { name: "Small win", many: "Wins", ask: "What finally worked today?", none: "Something finally worked? Tell everyone." },
};

/** Suggested hashtags shown when composing a post: tech/languages plus research, self learning, life, and casual. */
export const SUGGESTED_TAGS = [
  "python", "javascript", "java", "cpp", "react", "html", "css", "sql", "ai", "devops", "git", "dsa", "webdev", "powerbi",
  "research", "selflearning", "life", "casual",
] as const;
