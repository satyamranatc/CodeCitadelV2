import type { ClassNewsItem } from "@/server/class-news";
import type { NewsItem } from "@/server/community";

/**
 * What slides in on an open page waits in one line, so a busy minute never covers the screen. One card shows at a time, things that
 * belong together share a card, and after a few cards the rest stays under Activity, where all of it is anyway.
 */
export interface Bunch { key: string; /** The newest of them. */ n: NewsItem; /** Everybody in it, once each. */ people: string[] }
export type Card = Bunch | { key: "class"; lesson: ClassNewsItem };
/** Cards in one go. */
export const IN_A_ROW = 5;
/** "4", or "10+" when it is more than anybody counts. */
export const upTo10 = (n: number) => (n > 10 ? "10+" : String(n));

const RANK: Record<NewsItem["kind"], number> = { praise: 0, praise_cheer: 1, reply: 2, mention: 3, follow: 4, repost: 5, react: 6, praise_like: 7, like: 8 };
/** Puts new ones with those that wait: five likes on one post are one card, which keeps its place. Words to read come first, likes last. */
export function bunch(line: Bunch[], news: NewsItem[]): Bunch[] {
  const all = new Map(line.map((b) => [b.key, b]));
  for (const n of news) { const key = `${n.kind}:${n.post}`; all.set(key, { key, n, people: [n.from.id, ...(all.get(key)?.people ?? []).filter((p) => p !== n.from.id)] }); }
  return [...all.values()].sort((a, b) => RANK[a.n.kind] - RANK[b.n.kind]);
}

/** The line itself. `show` puts one card on the screen, and says when it is gone. */
export function newsLine(show: (card: Card, gone: () => void) => void) {
  let line: Bunch[] = [], lesson: ClassNewsItem | null = null, on = false, held = false, shown = 0;
  const watchers = new Set<() => void>(), say = () => watchers.forEach((f) => f());
  function next() {
    on = false;
    if (held) return;
    const card: Card | undefined = lesson ? { key: "class", lesson } : shown < IN_A_ROW ? line[0] : undefined;
    if (!card) { shown = 0; line = []; say(); return; }
    if ("lesson" in card) lesson = null; else line = line.slice(1);
    on = true; shown++; say();
    let over = false; show(card, () => { if (!over) { over = true; next(); } });
  }
  return {
    /** A class announcement goes to the front. */
    add(news: NewsItem[], first: ClassNewsItem | null = null) { line = bunch(line, news); lesson = first ?? lesson; if (on) say(); else next(); },
    /** Nobody wants the rest: they went to Activity, or an exam began. */
    clear() { line = []; lesson = null; say(); },
    /** While somebody waits for a yes to a battle, everything else does too. */
    hold(yes: boolean) { held = yes; if (!yes && !on) next(); },
    left: () => line.length,
    watch(f: () => void) { watchers.add(f); return () => { watchers.delete(f); }; },
  };
}
