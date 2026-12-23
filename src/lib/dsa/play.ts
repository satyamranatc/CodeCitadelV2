import { arrayInsert, bfs, binarySearch, brackets, bubbleSort, dfs, dijkstra, factorial, greedyChange, hashing, insertionSort, linearSearch, linkedReverse, mergeSort, minHeap, quickSort, roundRobin, searchTree, slidingWindow, stairs, trie, twoPointers, PLACES, type Given, type Step } from "./steps";
import type { Ask, Topic } from "./types";

/** What the page needs to play a topic. The lessons themselves stay on the server, so the browser downloads only this. */
export const RUNS: Record<string, (g: Given) => Step[]> = {
  "arrays": arrayInsert,
  "linked-lists": linkedReverse,
  "stacks": brackets,
  "queues": roundRobin,
  "hash-tables": hashing,
  "search-trees": searchTree,
  "heaps": minHeap,
  "tries": trie,
  "breadth-first-search": bfs,
  "depth-first-search": dfs,
  "dijkstra": dijkstra,
  "linear-search": linearSearch,
  "binary-search": binarySearch,
  "bubble-sort": bubbleSort,
  "insertion-sort": insertionSort,
  "merge-sort": mergeSort,
  "quick-sort": quickSort,
  "two-pointers": twoPointers,
  "sliding-window": slidingWindow,
  "recursion": factorial,
  "greedy": greedyChange,
  "dynamic-programming": stairs,
};
export type Toy = Pick<Topic, "slug" | "start" | "asks">;

/** What a student typed, made safe to run, or what is wrong with it in plain words. */
export function readGiven(t: Toy, typed: Partial<Record<Ask, string>>): { given: Given } | { problem: string } {
  const given: Given = { ...t.start };
  for (const { what, label, most = 10, min = 0, max = 99 } of t.asks) {
    const s = (typed[what] ?? "").trim();
    if (what === "place") { if (!(s in PLACES)) return { problem: "Choose a place on the map." }; given.place = s; continue; }
    if (what === "text") {
      if (t.slug === "stacks") { if (!s || /[^()[\]{}]/.test(s)) return { problem: "Use only brackets: ( ) [ ] { }" }; if (s.length > most) return { problem: `Use at most ${most} brackets.` }; }
      else { const w = s.toLowerCase().split(/[^a-z]+/).filter(Boolean); if (w.length < 2) return { problem: "Write at least one word, and then a beginning such as \"ca\"." }; if (w.length > 6 || w.some((x) => x.length > 6)) return { problem: "Use at most 5 words with up to 6 letters, and then a beginning." }; }
      given.text = s; continue;
    }
    const parts = s.split(/[\s,]+/).filter(Boolean), nums = parts.map(Number);
    if (!nums.length || parts.some((p) => !/^\d+$/.test(p)) || nums.some((n) => n < min || n > max)) return { problem: `${label}: use whole numbers from ${min} to ${max}.` };
    if (what === "target") { if (nums.length > 1) return { problem: `${label}: one number is enough.` }; if (t.slug === "greedy" && nums[0]! % 10) return { problem: "The smallest note is ₹10, so use an amount in tens." }; given.target = nums[0]!; continue; }
    if (nums.length < 2 || nums.length > most) return { problem: `Use 2 to ${most} numbers, with commas between them.` };
    given.list = nums;
  }
  return { given };
}
export const written = (t: Toy): Partial<Record<Ask, string>> => ({ list: t.start.list.join(", "), target: String(t.start.target), text: t.start.text, place: t.start.place });
/** New numbers of the same kind and count. `dice` gives 0 up to 1, so a test can hold it still. */
export function shuffled(t: Toy, dice = Math.random): Partial<Record<Ask, string>> {
  const out = written(t), pick = (lo: number, hi: number) => lo + Math.floor(dice() * (hi - lo + 1));
  const rule = (w: Ask) => t.asks.find((a) => a.what === w), l = rule("list"), n = rule("target");
  if (l) { const set = new Set<number>(), lo = l.min ?? 1, hi = l.max ?? 99; while (set.size < Math.min(t.start.list.length, hi - lo + 1)) set.add(pick(lo, hi)); out.list = [...set].join(", "); }
  if (n) {
    const nums = out.list!.split(", ").map(Number);
    out.target = String(t.slug === "greedy" ? pick(3, 130) * 10 : t.slug === "two-pointers" ? nums[0]! + nums[1]! : n.max !== undefined || !l ? pick(n.min ?? 1, n.max ?? 99) : t.slug === "arrays" ? pick(1, 99) : dice() < 0.8 ? nums[pick(0, nums.length - 1)]! : pick(1, 99));
  }
  if (rule("text") && t.slug === "stacks") out.text = ["([]{})", "({[]})", "([)]", "(()[]", "{[()()]}", "())("][pick(0, 5)]!;
  if (rule("place")) out.place = Object.keys(PLACES)[pick(0, 6)]!;
  return out;
}
