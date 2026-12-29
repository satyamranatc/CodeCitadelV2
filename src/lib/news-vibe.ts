import type { Domain } from "./news";

export interface NewsVibe {
  /** Stable key identifying the matched company or topic (e.g. "openai", "nvidia", "ai"). */
  key: string;
  /** Short friendly label shown subtly during the vibe transform (e.g. "OpenAI vibe", "AI news vibe"). */
  label: string;
  /** Primary rich AA-contrast gradient (white text stays crisp & legible). */
  gradient: string;
  /** Alternate harmonious gradient variation for subsequent Aethria taps. */
  gradientAlt: string;
  /** Luminous ripple / sparkle accent color when Aethria taps the card. */
  spark: string;
  /** Matching story headline snippet for tooltip/accessibility. */
  storyTitle: string;
}

interface VibeSpec {
  key: string;
  label: string;
  match?: RegExp;
  gradient: string;
  gradientAlt: string;
  spark: string;
}

/** Company & flagship technology vibes (checked against title, source, and summary). All gradients keep WCAG AA contrast with white text. */
const COMPANY_VIBES: readonly VibeSpec[] = [
  {
    key: "openai",
    label: "OpenAI vibe",
    match: /\b(openai|chatgpt|gpt-?\d|sora|dall-?e)\b/i,
    gradient: "linear-gradient(132deg, #064e3b 0%, #0f766e 48%, #0e7490 100%)",
    gradientAlt: "linear-gradient(148deg, #022c22 0%, #0d9488 52%, #155e75 100%)",
    spark: "#5eead4",
  },
  {
    key: "anthropic",
    label: "Anthropic vibe",
    match: /\b(anthropic|claude)\b/i,
    gradient: "linear-gradient(132deg, #7c2d12 0%, #b45309 50%, #9a3412 100%)",
    gradientAlt: "linear-gradient(148deg, #431407 0%, #c2410c 48%, #92400e 100%)",
    spark: "#fde68a",
  },
  {
    key: "google",
    label: "Google vibe",
    match: /\b(google|gemini|deepmind|android|chrome|chromium|youtube)\b/i,
    gradient: "linear-gradient(132deg, #1e3a8a 0%, #1d4ed8 46%, #0f766e 100%)",
    gradientAlt: "linear-gradient(148deg, #172554 0%, #2563eb 50%, #0d9488 100%)",
    spark: "#93c5fd",
  },
  {
    key: "nvidia",
    label: "NVIDIA vibe",
    match: /\b(nvidia|geforce|cuda|blackwell|rtx|jensen huang)\b/i,
    gradient: "linear-gradient(132deg, #14532d 0%, #15803d 52%, #3f6212 100%)",
    gradientAlt: "linear-gradient(148deg, #052e16 0%, #166534 50%, #4d7c0f 100%)",
    spark: "#bef264",
  },
  {
    key: "apple",
    label: "Apple vibe",
    match: /\b(apple|iphone|ipad|macos|ios|macbook|vision pro|swift)\b/i,
    gradient: "linear-gradient(132deg, #1e293b 0%, #334155 48%, #4338ca 100%)",
    gradientAlt: "linear-gradient(148deg, #0f172a 0%, #475569 50%, #3730a3 100%)",
    spark: "#e2e8f0",
  },
  {
    key: "microsoft",
    label: "Microsoft vibe",
    match: /\b(microsoft|azure|windows|copilot|vs code|typescript)\b/i,
    gradient: "linear-gradient(132deg, #0c4a6e 0%, #0369a1 50%, #1d4ed8 100%)",
    gradientAlt: "linear-gradient(148deg, #082f49 0%, #0284c7 48%, #1e40af 100%)",
    spark: "#7dd3fc",
  },
  {
    key: "github",
    label: "GitHub vibe",
    match: /\b(github|git\b)\b/i,
    gradient: "linear-gradient(132deg, #1e1b4b 0%, #4c1d95 52%, #6d28d9 100%)",
    gradientAlt: "linear-gradient(148deg, #0f172a 0%, #3b0764 50%, #5b21b6 100%)",
    spark: "#d8b4fe",
  },
  {
    key: "meta",
    label: "React & Meta vibe",
    match: /\b(meta|react|llama|instagram|whatsapp|pytorch)\b/i,
    gradient: "linear-gradient(132deg, #1e3a8a 0%, #0369a1 50%, #0e7490 100%)",
    gradientAlt: "linear-gradient(148deg, #172554 0%, #0284c7 52%, #155e75 100%)",
    spark: "#67e8f9",
  },
  {
    key: "amazon",
    label: "AWS vibe",
    match: /\b(amazon|aws|bedrock)\b/i,
    gradient: "linear-gradient(132deg, #1e293b 0%, #92400e 52%, #b45309 100%)",
    gradientAlt: "linear-gradient(148deg, #0f172a 0%, #78350f 48%, #d97706 100%)",
    spark: "#fcd34d",
  },
  {
    key: "space-agency",
    label: "Space mission vibe",
    match: /\b(nasa|isro|spacex|starship|chandrayaan|gaganyaan|artemis)\b/i,
    gradient: "linear-gradient(132deg, #0f172a 0%, #1e1b4b 50%, #4338ca 100%)",
    gradientAlt: "linear-gradient(148deg, #020617 0%, #312e81 52%, #6d28d9 100%)",
    spark: "#a5b4fc",
  },
  {
    key: "node",
    label: "Node.js vibe",
    match: /\b(node\.?js|npm|deno|bun)\b/i,
    gradient: "linear-gradient(132deg, #064e3b 0%, #15803d 52%, #047857 100%)",
    gradientAlt: "linear-gradient(148deg, #052e16 0%, #047857 50%, #166534 100%)",
    spark: "#86efac",
  },
  {
    key: "amd-intel",
    label: "Silicon vibe",
    match: /\b(amd|intel|tsmc|qualcomm|arm|raspberry pi)\b/i,
    gradient: "linear-gradient(132deg, #7f1d1d 0%, #991b1b 48%, #1e3a8a 100%)",
    gradientAlt: "linear-gradient(148deg, #450a0a 0%, #b91c1c 50%, #1d4ed8 100%)",
    spark: "#fca5a5",
  },
  {
    key: "cisa",
    label: "Security alert vibe",
    match: /\b(cisa|ransomware|zero-?day|cve-|breach|malware|phishing)\b/i,
    gradient: "linear-gradient(132deg, #881337 0%, #9f1239 50%, #581c87 100%)",
    gradientAlt: "linear-gradient(148deg, #4c0519 0%, #be123c 48%, #4c1d95 100%)",
    spark: "#fda4af",
  },
];

/** Topic/domain fallback vibes when a story isn't centered on a single flagship company. */
const DOMAIN_VIBES: Record<Domain, VibeSpec> = {
  ai: {
    key: "ai",
    label: "AI news vibe",
    gradient: "linear-gradient(132deg, #4c1d95 0%, #6d28d9 48%, #0369a1 100%)",
    gradientAlt: "linear-gradient(148deg, #3b0764 0%, #7c3aed 50%, #0e7490 100%)",
    spark: "#c4b5fd",
  },
  web: {
    key: "web",
    label: "Web dev vibe",
    gradient: "linear-gradient(132deg, #1d4ed8 0%, #0369a1 52%, #0f766e 100%)",
    gradientAlt: "linear-gradient(148deg, #1e3a8a 0%, #0284c7 48%, #0d9488 100%)",
    spark: "#7dd3fc",
  },
  security: {
    key: "security",
    label: "Cyber security vibe",
    gradient: "linear-gradient(132deg, #881337 0%, #9f1239 50%, #4c1d95 100%)",
    gradientAlt: "linear-gradient(148deg, #4c0519 0%, #be123c 52%, #581c87 100%)",
    spark: "#fda4af",
  },
  jobs: {
    key: "jobs",
    label: "Careers vibe",
    gradient: "linear-gradient(132deg, #92400e 0%, #b45309 48%, #0f766e 100%)",
    gradientAlt: "linear-gradient(148deg, #78350f 0%, #a16207 50%, #047857 100%)",
    spark: "#fde68a",
  },
  hardware: {
    key: "hardware",
    label: "Hardware vibe",
    gradient: "linear-gradient(132deg, #065f46 0%, #0f766e 50%, #1e40af 100%)",
    gradientAlt: "linear-gradient(148deg, #064e3b 0%, #047857 48%, #1d4ed8 100%)",
    spark: "#6ee7b7",
  },
  space: {
    key: "space",
    label: "Space vibe",
    gradient: "linear-gradient(132deg, #0f172a 0%, #312e81 52%, #581c87 100%)",
    gradientAlt: "linear-gradient(148deg, #020617 0%, #1e1b4b 48%, #6b21a8 100%)",
    spark: "#c4b5fd",
  },
  marketing: {
    key: "marketing",
    label: "Growth & SEO vibe",
    gradient: "linear-gradient(132deg, #86198f 0%, #a21caf 50%, #4338ca 100%)",
    gradientAlt: "linear-gradient(148deg, #701a75 0%, #9333ea 52%, #3730a3 100%)",
    spark: "#f0abfc",
  },
};

/** Picks a dedicated gradient vibe matching the company or topic of the News of the Hour. */
export function vibeForNews(story: { domain: Domain; title: string; summary: string; from: string }): NewsVibe {
  const haystack = `${story.title} ${story.from} ${story.summary}`;
  const spec = COMPANY_VIBES.find((v) => v.match?.test(haystack)) ?? DOMAIN_VIBES[story.domain] ?? DOMAIN_VIBES.ai;
  return {
    key: spec.key,
    label: spec.label,
    gradient: spec.gradient,
    gradientAlt: spec.gradientAlt,
    spark: spec.spark,
    storyTitle: story.title,
  };
}
