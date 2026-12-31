/** What people can answer a comment with, in the order they are offered. Includes classic emojis plus CodeCitadel's own custom logo reactions. */
export const REACTIONS = {
  like: ["👍", "Like"],
  love: ["❤️", "Love"],
  haha: ["😂", "Funny"],
  clap: ["👏", "Well done"],
  idea: ["💡", "Helpful"],
  wow: ["😮", "Wow"],
  citadel: ["🏰", "Citadel"],
  aethria: ["✨", "Aethria"],
  rocket: ["🚀", "Shipped"],
  trophy: ["🏆", "Champion"],
} as const satisfies Record<string, readonly [emoji: string, name: string]>;
export type Reaction = keyof typeof REACTIONS;
export const REACTION_KEYS = Object.keys(REACTIONS) as [Reaction, ...Reaction[]];
/** Maps custom CodeCitadel reactions to their custom emoji shortcode in community-emojis.ts. */
export const CUSTOM_REACTION_EMOJI: Partial<Record<Reaction, string>> = {
  like: "thumb",
  love: "heart",
  haha: "aethria_hop",
  clap: "clap",
  idea: "bulb",
  wow: "aethria_wow",
  citadel: "citadel",
  aethria: "aethria_star",
  rocket: "rocket",
  trophy: "trophy",
};

export interface Reacted { /** How many chose each one. Those nobody chose are left out. */ counts: Partial<Record<Reaction, number>>; mine: Reaction | null }
/** Counts what is saved by person. Anything that isn't on the list any more is passed over. */
export function tally(saved: Record<string, string> | undefined, me: string): Reacted {
  const counts: Reacted["counts"] = {}, known = (k?: string): k is Reaction => k !== undefined && Object.hasOwn(REACTIONS, k);
  for (const k of Object.values(saved ?? {})) if (known(k)) counts[k] = (counts[k] ?? 0) + 1;
  return { counts, mine: known(saved?.[me]) ? (saved![me] as Reaction) : null };
}
/** The same comment after this person picks `next`, or takes theirs back. Everyone has one at most. */
export function reactWith({ counts, mine }: Reacted, next: Reaction | null): Reacted {
  const after = { ...counts };
  if (mine) { after[mine] = (after[mine] ?? 1) - 1; if (!after[mine]) delete after[mine]; }
  if (next) after[next] = (after[next] ?? 0) + 1;
  return { counts: after, mine: next };
}
/** The most chosen ones first, and how many people that is in all. */
export function summary(counts: Reacted["counts"]) {
  const list = REACTION_KEYS.filter((k) => counts[k]).sort((a, b) => counts[b]! - counts[a]!);
  return { list, total: list.reduce((n, k) => n + counts[k]!, 0) };
}

/** Puts comments that just came in with the ones on the screen, each once and the oldest first. `fresh` replaces everything from its first comment on, so what was deleted meanwhile goes. */
export function joinComments<T extends { id: string; under?: string }>(old: T[], fresh: T[]): T[] {
  const first = fresh[0]?.id ?? "~";
  return [...new Map([...old.filter((r) => (r.under ?? r.id) < first), ...fresh].map((r) => [r.id, r])).values()].sort((a, b) => (a.id < b.id ? -1 : 1));
}

/** Comments with their answers, one level deep. An answer whose comment this person can't see stands on its own, so nobody's words get lost. */
export function threads<T extends { id: string; under?: string }>(all: T[]): { top: T; answers: T[] }[] {
  const tops = new Map(all.filter((r) => !r.under).map((r) => [r.id, { top: r, answers: [] as T[] }]));
  const alone = all.filter((r) => r.under && !tops.get(r.under)?.answers.push(r)).map((r) => ({ top: r, answers: [] }));
  const place = new Map(all.map((r, i) => [r.id, i]));
  return [...tops.values(), ...alone].sort((a, b) => place.get(a.top.id)! - place.get(b.top.id)!);
}
