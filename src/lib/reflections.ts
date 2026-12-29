import { badWord } from "./clean-words";
import type { PickType } from "./picks";

export const REFLECTION_DOMAINS = ["engineering", "philosophy", "science", "civilization", "human"] as const;
export type ReflectionDomain = (typeof REFLECTION_DOMAINS)[number];

export const DOMAIN_META: Record<
  ReflectionDomain,
  { name: string; short: string; focus: string; tags: readonly string[]; keywords: readonly string[] }
> = {
  engineering: {
    name: "Engineering Wisdom",
    short: "Engineering",
    focus: "software architecture, engineering trade-offs, debugging, abstraction, complexity, maintainability, technical debt, distributed systems, first-principles engineering",
    tags: ["engineering", "architecture", "systems"],
    keywords: [
      "code", "clean code", "pragmatic", "data-intensive", "mythical", "sicp", "computer", "program",
      "software", "architecture", "system", "database", "sql", "python", "java", "react", "javascript",
      "algorithm", "compiler", "network", "distributed", "petzold", "debugging", "design", "linux", "git", "devops",
    ],
  },
  philosophy: {
    name: "Philosophy & Consciousness",
    short: "Philosophy",
    focus: "nature of the self, consciousness and perception, knowledge and truth, identity and existence, Advaita and non-duality, logic and reasoning",
    tags: ["philosophy", "thinking"],
    keywords: [
      "gita", "ashtavakra", "upanishad", "vedanta", "advaita", "meditations", "marcus aurelius", "republic",
      "plato", "philosophy", "consciousness", "self", "mind", "perception", "truth", "reality", "man from earth",
      "inception", "meaning", "stoic", "exist", "logic", "gödel", "godel", "escher", "bach", "hofstadter",
    ],
  },
  science: {
    name: "Science & Mathematics",
    short: "Science & Math",
    focus: "scientific reasoning, mathematical intuition, physics and cosmology, information theory, evidence and uncertainty, fundamental principles",
    tags: ["science", "mathematics", "research"],
    keywords: [
      "infinity", "deutsch", "interstellar", "martian", "physics", "math", "mathematics", "cosmology",
      "quantum", "relativity", "information", "entropy", "evidence", "science", "experiment", "proof",
      "theorem", "probability", "statistics", "turing", "imitation game", "feynman", "calculus", "gödel", "godel",
    ],
  },
  civilization: {
    name: "Technology & Civilization",
    short: "Tech & Society",
    focus: "artificial intelligence, human-machine relationships, automation and society, technological ethics, future of computing, simulation and reality",
    tags: ["ai", "technology", "society"],
    keywords: [
      "matrix", "ex machina", "her", "alphago", "devs", "westworld", "black mirror", "ghost in the shell",
      "terminator", "social network", "ai", "artificial intelligence", "machine", "robot", "automation",
      "simulation", "ethics", "society", "internet", "cyber", "privacy", "surveillance", "llm", "neural",
    ],
  },
  human: {
    name: "Human Understanding",
    short: "Humanity",
    focus: "intellectual humility, independent thinking, learning and knowledge, human behaviour, decision-making, meaning and existence",
    tags: ["thinking", "selflearning", "life"],
    keywords: [
      "search for meaning", "frankl", "psychology", "thinking", "habit", "learning", "decision", "bias",
      "human", "humility", "history", "biography", "career", "leadership", "communication", "writing",
      "focus", "attention", "behavior", "behaviour", "story", "mentor",
    ],
  },
};

export const ATTRIBUTION_LABELS = [
  "Original Reflection",
  "Inspired By",
  "Direct Quotation",
  "Research Insight",
] as const;
export type AttributionLabel = (typeof ATTRIBUTION_LABELS)[number];

export interface ReflectionMeta {
  title: string;
  domain: ReflectionDomain;
  label: AttributionLabel;
  sourceTitle: string;
  sourceType: PickType | "resource";
  /** Post ID of the teacher / Architect recommendation this reflection drew from. */
  sourcePostId?: string;
  sourceLink?: string;
  connection: string;
  question?: string;
}

export interface ReflectionConfigView {
  enabled: boolean;
  maxPerDay: number;
  minGapHours: number;
  moderationMode: boolean;
  enabledDomains: ReflectionDomain[];
  updatedAt?: string;
}

export const DEFAULT_REFLECTION_CONFIG: ReflectionConfigView = {
  enabled: true,
  maxPerDay: 1,
  minGapHours: 18,
  moderationMode: false,
  enabledDomains: [...REFLECTION_DOMAINS],
};

export const REFLECTION_LIMITS = {
  titleMin: 6,
  titleMax: 110,
  wordsMin: 55,
  wordsMax: 145,
  connectionMin: 15,
  connectionMax: 240,
  questionMax: 220,
} as const;

/** Clichés and motivational-influencer phrasing forbidden by Aethria's editorial constitution. */
const BANNED_CLICHES: RegExp[] = [
  /\bbelieve in yourself\b/i,
  /\bnever give up\b/i,
  /\bdream big\b/i,
  /\bsuccess is a journey\b/i,
  /\bkeep pushing (?:your )?limits\b/i,
  /\bunlock your (?:true |full )?potential\b/i,
  /\bevery failure is a (?:lesson|stepping stone)\b/i,
  /\bhustle (?:harder|culture|every day)\b/i,
  /\bgrind (?:harder|never stops|every day)\b/i,
  /\bsky is the limit\b/i,
  /\bchase your dreams\b/i,
  /\byou(?:'ve| have)? got this\b/i,
  /\blevel up your (?:mindset|life)\b/i,
  /\bthe secret to success\b/i,
  /\bstay hungry,?\s*stay foolish\b/i,
  /\bin today'?s fast[- ]paced world\b/i,
  /\bgame[- ]?changer\b/i,
];

/** Patterns suggesting fabricated quotations or fiction misrepresented as scientific proof. */
const FALSE_QUOTE_PATTERNS: RegExp[] = [
  /\b(?:wrote|said|stated|famously said|reminds us)\s*[:,-]?\s*["“][^"”]{12,}["”]/i,
  /["“][^"”]{140,}["”]/,
];

const FICTION_SCIENCE_OVERCLAIM = /\b(?:movie|film|series|show|matrix|interstellar|inception|westworld|ex machina|black mirror|terminator)\b[^.?!]{0,90}\b(?:scientifically proves?|proves? scientifically|is scientific proof)\b/i;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export interface ReflectionDraftInput {
  title: string;
  reflection: string;
  domain: string;
  label: string;
  sourceTitle: string;
  sourceType: PickType | "resource";
  connection: string;
  question?: string;
}

export interface ValidationResult {
  ok: boolean;
  issues: string[];
  wordCount: number;
}

/** Validates a generated reflection against length, editorial tone, clichés, and source-integrity rules. */
export function validateReflection(
  draft: ReflectionDraftInput,
  opts?: { expectedSourceTitle?: string; allowedDomains?: readonly ReflectionDomain[] },
): ValidationResult {
  const issues: string[] = [];
  const title = draft.title.trim();
  const body = draft.reflection.trim();
  const connection = draft.connection.trim();
  const question = (draft.question ?? "").trim();
  const combined = `${title}\n${body}\n${connection}\n${question}`;
  const words = countWords(body);

  if (title.length < REFLECTION_LIMITS.titleMin || title.length > REFLECTION_LIMITS.titleMax) {
    issues.push(`Title must be ${REFLECTION_LIMITS.titleMin}–${REFLECTION_LIMITS.titleMax} characters.`);
  }
  if (words < REFLECTION_LIMITS.wordsMin || words > REFLECTION_LIMITS.wordsMax) {
    issues.push(`Reflection body must be ${REFLECTION_LIMITS.wordsMin}–${REFLECTION_LIMITS.wordsMax} words (got ${words}).`);
  }
  if (!REFLECTION_DOMAINS.includes(draft.domain as ReflectionDomain)) {
    issues.push(`Unknown domain "${draft.domain}".`);
  } else if (opts?.allowedDomains && !opts.allowedDomains.includes(draft.domain as ReflectionDomain)) {
    issues.push(`Domain "${draft.domain}" is currently disabled.`);
  }
  if (!ATTRIBUTION_LABELS.includes(draft.label as AttributionLabel)) {
    issues.push(`Invalid attribution label "${draft.label}".`);
  }
  if (draft.label === "Direct Quotation") {
    // Only allow Direct Quotation if explicitly verified; generated reflections should stay original.
    issues.push("Automated reflections must not claim Direct Quotation to avoid fabricated quotes.");
  }
  if (!draft.sourceTitle.trim()) {
    issues.push("Source title is required.");
  } else if (
    opts?.expectedSourceTitle &&
    draft.sourceTitle.trim().toLowerCase() !== opts.expectedSourceTitle.trim().toLowerCase()
  ) {
    issues.push("Source title does not match the selected recommendation.");
  }
  if (connection.length < REFLECTION_LIMITS.connectionMin || connection.length > REFLECTION_LIMITS.connectionMax) {
    issues.push(`Connection must be ${REFLECTION_LIMITS.connectionMin}–${REFLECTION_LIMITS.connectionMax} characters.`);
  }
  if (question.length > REFLECTION_LIMITS.questionMax) {
    issues.push(`Question must be at most ${REFLECTION_LIMITS.questionMax} characters.`);
  }
  if (badWord(combined)) {
    issues.push("Contains disallowed language.");
  }
  for (const rx of BANNED_CLICHES) {
    if (rx.test(combined)) {
      issues.push("Contains generic motivational cliché forbidden by editorial guidelines.");
      break;
    }
  }
  for (const rx of FALSE_QUOTE_PATTERNS) {
    if (rx.test(body)) {
      issues.push("Appears to fabricate a direct quotation or copy a long passage.");
      break;
    }
  }
  if (FICTION_SCIENCE_OVERCLAIM.test(combined)) {
    issues.push("Presents a fictional work as scientific proof.");
  }
  // Reject exclamation-heavy influencer tone (more than 1 exclamation mark in a calm reflection).
  if ((body.match(/!/g) ?? []).length > 1) {
    issues.push("Tone is overly exclamatory; reflections should stay calm and measured.");
  }

  return { ok: issues.length === 0, issues, wordCount: words };
}

/** Plain-text representation stored in `Post.text` so mobile apps, notifications, search, and activity feeds work seamlessly. */
export function reflectionWords(meta: ReflectionMeta, reflectionBody: string): string {
  const parts = [
    meta.title.trim(),
    reflectionBody.trim(),
    meta.question?.trim() ? meta.question.trim() : "",
  ].filter(Boolean);
  const full = parts.join("\n\n");
  return full.length <= 1000 ? full : `${full.slice(0, 997).trimEnd()}…`;
}

/** Extracts the reflection body paragraphs from `Post.text` without duplicating the title or optional question. */
export function extractReflectionBody(text: string, meta: Pick<ReflectionMeta, "title" | "question">): string {
  let out = text.trim();
  const title = meta.title.trim();
  if (title && out.startsWith(title)) out = out.slice(title.length).trim();
  const question = meta.question?.trim();
  if (question && out.endsWith(question)) out = out.slice(0, -question.length).trim();
  return out || text.trim();
}

export interface RecommendationSource {
  postId: string;
  title: string;
  type: PickType;
  why: string;
  link: string;
  authorId: string;
  authorName: string;
  fromArchitect: boolean;
}

export interface RecentReflectionRecord {
  sourcePostId?: string | null;
  sourceTitle: string;
  domain: ReflectionDomain;
  createdAt: Date | string;
}

/** Infers which intellectual domains best fit a recommendation based on its title and notes. */
export function inferDomainsForSource(
  source: Pick<RecommendationSource, "title" | "why" | "type">,
  enabledDomains: readonly ReflectionDomain[],
): ReflectionDomain[] {
  const haystack = `${source.title} ${source.why}`.toLowerCase();
  const scored = enabledDomains.map((d) => {
    let score = 0;
    for (const kw of DOMAIN_META[d].keywords) {
      if (haystack.includes(kw)) score += kw.includes(" ") ? 3 : 2;
    }
    return { domain: d, score };
  });
  const matched = scored.filter((s) => s.score > 0).sort((a, b) => b.score - a.score);
  return matched.length ? matched.map((m) => m.domain) : [...enabledDomains];
}

/**
 * Picks the next (source, domain) pair from the actual recommendation library:
 * - Prioritizes The Architect's recommendations first, then other teachers' recommendations.
 * - Avoids recently used sources until the pool rotates.
 * - Balances diversity across the 5 enabled intellectual domains by preferring the least-recently-used domain.
 */
export function selectReflectionCandidate(
  sources: RecommendationSource[],
  history: RecentReflectionRecord[],
  enabledDomains: readonly ReflectionDomain[],
): { source: RecommendationSource; domain: ReflectionDomain } | null {
  if (!sources.length || !enabledDomains.length) return null;

  const lastUsedSource = new Map<string, number>();
  const lastUsedTitle = new Map<string, number>();
  const lastUsedDomain = new Map<ReflectionDomain, number>();

  for (const h of history) {
    const ts = +new Date(h.createdAt);
    if (h.sourcePostId) {
      lastUsedSource.set(h.sourcePostId, Math.max(lastUsedSource.get(h.sourcePostId) ?? 0, ts));
    }
    const key = h.sourceTitle.trim().toLowerCase();
    if (key) {
      lastUsedTitle.set(key, Math.max(lastUsedTitle.get(key) ?? 0, ts));
    }
    lastUsedDomain.set(h.domain, Math.max(lastUsedDomain.get(h.domain) ?? 0, ts));
  }

  // Rank domains from least-recently-used (0 = never used) to most-recently-used.
  const domainRank = new Map(
    [...enabledDomains]
      .sort((a, b) => (lastUsedDomain.get(a) ?? 0) - (lastUsedDomain.get(b) ?? 0))
      .map((d, idx) => [d, idx]),
  );

  // Deduplicate identical titles (preferring Architect's recommendation if both exist).
  const byTitle = new Map<string, RecommendationSource>();
  for (const s of sources) {
    const k = s.title.trim().toLowerCase();
    const prev = byTitle.get(k);
    if (!prev || (s.fromArchitect && !prev.fromArchitect)) byTitle.set(k, s);
  }
  const uniqueSources = [...byTitle.values()];

  const ranked = uniqueSources.map((source) => {
    const usedAt = Math.max(
      lastUsedSource.get(source.postId) ?? 0,
      lastUsedTitle.get(source.title.trim().toLowerCase()) ?? 0,
    );
    const fits = inferDomainsForSource(source, enabledDomains);
    // Among fitting domains, pick the one least recently published for strong cross-domain diversity.
    const domain = fits.slice().sort((a, b) => (domainRank.get(a) ?? 99) - (domainRank.get(b) ?? 99))[0]!;
    return { source, domain, usedAt, domOrder: domainRank.get(domain) ?? 99 };
  });

  ranked.sort(
    (a, b) =>
      // 1. Never-used sources come strictly before previously-used ones; among used ones, oldest first.
      (a.usedAt === 0 ? 0 : 1) - (b.usedAt === 0 ? 0 : 1) ||
      a.usedAt - b.usedAt ||
      // 2. Prioritize The Architect's recommendations first.
      Number(b.source.fromArchitect) - Number(a.source.fromArchitect) ||
      // 3. Favor the least-recently-covered intellectual domain.
      a.domOrder - b.domOrder ||
      a.source.title.localeCompare(b.source.title),
  );

  const best = ranked[0];
  return best ? { source: best.source, domain: best.domain } : null;
}

/** True when a student comment under a reflection post looks substantive enough for Aethria to consider engaging. */
export function isSubstantiveDiscussion(text: string): boolean {
  const clean = text.trim();
  if (clean.length < 18) return false;
  const words = countWords(clean);
  if (words < 4) return false;
  if (/^(nice|great|awesome|cool|true|agreed|thanks|thank you|good one|love this|wow|interesting|so true|facts|real|same|op|fire)[!. ]*$/i.test(clean)) {
    return false;
  }
  return true;
}
