/** One stream out of two: the first card leads, then a card after every `every` posts. No posts means cards only. */
export function mix<P, C>(posts: P[], cards: C[], every = 2): ({ post: P; card?: undefined } | { card: C; post?: undefined })[] {
  const out: ({ post: P } | { card: C })[] = [], rest = [...cards];
  const lead = rest.shift();
  if (lead !== undefined) out.push({ card: lead });
  posts.forEach((post, i) => { out.push({ post }); const next = (i + 1) % every ? undefined : rest.shift(); if (next !== undefined) out.push({ card: next }); });
  return [...out, ...rest.map((card) => ({ card }))];
}
