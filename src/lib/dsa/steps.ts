/**
 * What the DSA pages draw. Each algorithm here really runs on the numbers given to it and writes down what it did, one step at a
 * time, so the picture can never show something the code wouldn't do. `line` is the mark of the code line that is running.
 */
export type Tone = "look" | "hit" | "done" | "off" | "new";
export interface Cell { id: string; v: string; tone?: Tone }
export interface Knot { id: string; v: string; x: number; y: number; tone?: Tone; /** Small words under it. */ note?: string }
export interface Edge { a: string; b: string; w?: number; tone?: Tone }
export type View =
  | { kind: "cells"; label?: string; cells: Cell[]; /** Names under a place, such as low and high. */ marks?: Record<number, string>; window?: [number, number]; /** Hides 0, 1, 2 under the boxes. */ plain?: boolean }
  | { kind: "stack"; label: string; cells: Cell[] }
  | { kind: "list"; cells: Cell[]; arrows: ("next" | "back" | "none")[]; marks?: Record<number, string> }
  | { kind: "buckets"; buckets: Cell[][]; on?: number }
  | { kind: "net"; label: string; height: number; knots: Knot[]; edges: Edge[] };
export interface Step { line: string; say: string; views: View[]; /** What the algorithm is remembering right now. */ vars?: [name: string, value: string][]; /** On the last step. */ answer?: string }
export interface Given { list: number[]; target: number; text: string; place: string }

const tape = () => { const steps: Step[] = []; return { steps, add: (line: string, say: string, views: View[], vars?: Step["vars"], answer?: string) => void steps.push({ line, say, views, vars, answer }) }; };
interface Item { id: string; v: number }
const items = (list: number[]): Item[] => list.map((v, i) => ({ id: `n${i}`, v }));
const cells = (a: Item[], tone: (i: number) => Tone | undefined = () => undefined): Cell[] => a.map((x, i) => ({ id: x.id, v: String(x.v), tone: tone(i) }));
const show = (list: (number | string)[]) => `[${list.join(", ")}]`;
const between = (i: number, a: number, b: number) => i >= a && i <= b;
/** Two names can point at one place. */
const at = (...pairs: [name: string, i: number][]) => { const m: Record<number, string> = {}; for (const [n, i] of pairs) m[i] = m[i] ? `${m[i]}, ${n}` : n; return m; };

export function arrayInsert({ list, target }: Given) {
  const t = tape(), a: (Item | null)[] = items(list), draw = (tone: (i: number) => Tone | undefined): View[] => [{ kind: "cells", cells: a.map((x, i) => ({ id: x?.id ?? `gap${i}`, v: x ? String(x.v) : "", tone: tone(i) })) }];
  t.add("start", `These ${list.length} numbers sit side by side in memory. We want ${target} at the very front.`, draw(() => undefined));
  a.push(null); t.add("grow", "First, make one empty place at the end.", draw((i) => (i === a.length - 1 ? "new" : undefined)));
  for (let i = a.length - 1; i > 0; i--) { a[i] = a[i - 1]!; a[i - 1] = null; t.add("shift", `Move ${a[i]!.v} one place to the right, from ${i - 1} to ${i}.`, draw((j) => (j === i ? "look" : j === i - 1 ? "new" : undefined)), [["i", String(i)]]); }
  a[0] = { id: "x", v: target }; t.add("put", `Place 0 is free now, so ${target} goes in. ${list.length} numbers had to move for one new one.`, draw((i) => (i === 0 ? "hit" : undefined)), [["moves", String(list.length)]], show(a.map((x) => x!.v)));
  return t.steps;
}

export function linkedReverse({ list }: Given) {
  const t = tape(), a = items(list), arrows: ("next" | "back" | "none")[] = a.map((_, i) => (i < a.length - 1 ? "next" : "none")), name = (i: number) => (between(i, 0, a.length - 1) ? String(a[i]!.v) : "None");
  const draw = (cur: number, tone?: Tone): View[] => [{ kind: "list", cells: cells(a, (i) => (i === cur ? tone ?? "look" : i < cur ? "done" : undefined)), arrows: [...arrows], marks: at(...([["prev", cur - 1], ["cur", cur]] as [string, number][]).filter(([, i]) => between(i, 0, a.length - 1))) }];
  t.add("start", "Every box knows only the next one. We walk along once and turn each arrow around.", draw(0), [["prev", "None"], ["cur", name(0)]]);
  for (let i = 0; i < a.length; i++) {
    t.add("save", i < a.length - 1 ? `Remember who comes after ${a[i]!.v}: it is ${name(i + 1)}. Without this the rest of the list would be lost.` : `${a[i]!.v} is the last one, so nothing comes after it.`, draw(i), [["prev", name(i - 1)], ["cur", name(i)], ["next", name(i + 1)]]);
    arrows[i] = i ? "back" : "none";
    t.add("turn", i ? `Turn the arrow: ${a[i]!.v} now points back at ${name(i - 1)}.` : `${a[i]!.v} will be the new end, so it points at nothing.`, draw(i, "hit"), [["prev", name(i - 1)], ["cur", name(i)], ["next", name(i + 1)]]);
  }
  t.add("end", `Every arrow points the other way. The list starts at ${a.at(-1)!.v} now.`, draw(a.length), [["prev", name(a.length - 1)], ["cur", "None"]], show(a.map((x) => x.v).reverse()));
  return t.steps;
}

const PAIR: Record<string, string> = { ")": "(", "]": "[", "}": "{" };
export function brackets({ text }: Given) {
  const t = tape(), s = [...text], stack: Cell[] = [], draw = (i: number, tone: Tone = "look", top?: Tone): View[] => [{ kind: "cells", cells: s.map((v, j) => ({ id: `c${j}`, v, tone: j === i ? tone : j < i ? "off" : undefined })) }, { kind: "stack", label: "Stack", cells: stack.map((c, j) => ({ ...c, tone: j === stack.length - 1 ? top : undefined })) }];
  t.add("start", "Read the brackets from left to right. Opened ones wait on the stack.", draw(-1));
  for (const [i, c] of s.entries()) {
    if (!PAIR[c]) { stack.push({ id: `s${i}`, v: c }); t.add("push", `${c} opens, so put it on top of the stack.`, draw(i, "look", "new")); continue; }
    const top = stack.at(-1);
    if (top?.v !== PAIR[c]) { t.add("bad", top ? `${c} wants ${PAIR[c]} on top, but ${top.v} is there. Not balanced.` : `${c} closes, but nothing is open. Not balanced.`, draw(i, "look", "look"), undefined, "False"); return t.steps; }
    t.add("match", `${c} closes, and its partner ${PAIR[c]} is right on top.`, draw(i, "hit", "hit")); stack.pop();
    t.add("pop", `They fit, so ${PAIR[c]} comes off.`, draw(i, "hit"));
  }
  t.add("end", stack.length ? `The text ended, but ${stack.length} still ${stack.length === 1 ? "waits" : "wait"} to be closed. Not balanced.` : "The stack is empty, so every bracket found its partner.", draw(s.length), undefined, stack.length ? "False" : "True");
  return t.steps;
}

export function roundRobin({ list, target }: Given) {
  const t = tape(), q = list.map((left, i) => ({ id: `j${i}`, name: String.fromCharCode(65 + i), left })), done: string[] = [];
  const draw = (tone?: Tone): View[] => [{ kind: "cells", label: "Queue, the front is on the left", plain: true, cells: q.map((j, i) => ({ id: j.id, v: `${j.name}${j.left}`, tone: i === 0 ? tone : undefined })) }];
  t.add("start", `Each app needs the processor for some time. A${list[0]} means app A needs ${list[0]} more. Everyone gets ${target} at a time.`, draw());
  while (q.length) {
    t.add("take", `${q[0]!.name} is at the front, so it goes first.`, draw("look"), [["finished", done.join(" ") || "none"]]);
    const j = q.shift()!; j.left -= target;
    if (j.left > 0) { q.push(j); t.add("back", `${j.name} worked for ${target} and still needs ${j.left}. It goes to the back of the queue.`, draw(), [["finished", done.join(" ") || "none"]]); }
    else { done.push(j.name); t.add("done", `${j.name} is finished and leaves the queue.`, draw(), [["finished", done.join(" ")]]); }
  }
  t.steps.at(-1)!.answer = done.join(" "); return t.steps;
}

const SIZE = 5;
export function hashing({ list, target }: Given) {
  const t = tape(), b: Cell[][] = Array.from({ length: SIZE }, () => []), draw = (on?: number, hot?: string, tone?: Tone): View[] => [{ kind: "buckets", on, buckets: b.map((x) => x.map((c) => ({ ...c, tone: c.v === hot ? tone : undefined }))) }];
  t.add("start", `${SIZE} empty boxes, numbered 0 to ${SIZE - 1}. The remainder after dividing by ${SIZE} says which box a number lives in.`, draw());
  for (const [i, x] of list.entries()) {
    const at = x % SIZE; t.add("hash", `${x} divided by ${SIZE} leaves ${at}, so ${x} belongs in box ${at}.`, draw(at), [["x", String(x)], ["spot", String(at)]]);
    if (b[at]!.some((c) => c.v === String(x))) { t.add("same", `${x} is in there already, so nothing changes.`, draw(at, String(x), "look")); continue; }
    const met = b[at]!.length; b[at]!.push({ id: `h${i}`, v: String(x) }); t.add("put", met ? `Somebody lives there already. That is a collision, so ${x} waits behind them.` : `The box is empty, so ${x} moves in.`, draw(at, String(x), "new"), [["x", String(x)], ["spot", String(at)]]);
  }
  const at = target % SIZE, found = b[at]!.some((c) => c.v === String(target));
  t.add("find", `Is ${target} here? Its remainder is ${at}, so we look only in box ${at}. ${found ? "There it is." : "It isn't there, so it is nowhere."}`, draw(at, String(target), "hit"), [["boxes opened", "1"]], found ? "True" : "False");
  return t.steps;
}

export function linearSearch({ list, target }: Given) {
  const t = tape(), a = items(list), draw = (i: number, tone: Tone = "look"): View[] => [{ kind: "cells", cells: cells(a, (j) => (j === i ? tone : j < i ? "off" : undefined)) }];
  t.add("start", `We look for ${target}. The numbers are in no order, so there is no clever way. Check each one.`, draw(-1));
  for (let i = 0; i < a.length; i++) {
    if (a[i]!.v === target) { t.add("found", `${a[i]!.v} is the one. Found at place ${i} after ${i + 1} ${i ? "looks" : "look"}.`, draw(i, "hit"), [["looks", String(i + 1)]], String(i)); return t.steps; }
    t.add("look", `${a[i]!.v} is not ${target}. Next.`, draw(i), [["looks", String(i + 1)]]);
  }
  t.add("none", `All ${a.length} were checked and ${target} isn't here, so the answer is -1.`, draw(a.length), [["looks", String(a.length)]], "-1");
  return t.steps;
}

export function binarySearch({ list, target }: Given) {
  const t = tape(), a = items([...list].sort((x, y) => x - y)); let low = 0, high = a.length - 1, looks = 0;
  const draw = (mid: number, tone: Tone = "look"): View[] => [{ kind: "cells", cells: cells(a, (i) => (i === mid ? tone : between(i, low, high) ? undefined : "off")), marks: low <= high ? at(["low", low], ...(mid >= 0 ? [["mid", mid] as [string, number]] : []), ["high", high]) : {} }];
  t.add("start", `The numbers are in order, and that is the whole trick. We look for ${target} between low and high.`, draw(-1), [["low", "0"], ["high", String(high)]]);
  while (low <= high) {
    const mid = Math.floor((low + high) / 2), v = a[mid]!.v, vars: [string, string][] = [["low", String(low)], ["high", String(high)], ["mid", String(mid)], ["looks", String(++looks)]];
    t.add("mid", `The middle place is ${mid}, and it holds ${v}.`, draw(mid), vars);
    if (v === target) { t.add("found", `That is it. Found in ${looks} ${looks === 1 ? "look" : "looks"}, out of ${a.length} numbers.`, draw(mid, "hit"), vars, String(mid)); return t.steps; }
    if (v < target) { low = mid + 1; t.add("right", `${v} is too small, so everything to its left is too small as well. Throw that half away.`, draw(-1), [["low", String(low)], ["high", String(high)], ["looks", String(looks)]]); }
    else { high = mid - 1; t.add("left", `${v} is too big, so everything to its right is too big as well. Throw that half away.`, draw(-1), [["low", String(low)], ["high", String(high)], ["looks", String(looks)]]); }
  }
  t.add("none", `Nothing is left between low and high. ${target} isn't here, so the answer is -1.`, draw(-1), [["looks", String(looks)]], "-1");
  return t.steps;
}

export function bubbleSort({ list }: Given) {
  const t = tape(), a = items(list), n = a.length; let swaps = 0;
  const draw = (j: number, end: number, tone?: Tone): View[] => [{ kind: "cells", cells: cells(a, (i) => (i >= end ? "done" : i === j || i === j + 1 ? tone : undefined)) }];
  t.add("start", "Compare neighbours. If the left one is bigger, they swap places.", draw(-9, n));
  for (let end = n; end > 1; end--) {
    let moved = false;
    for (let j = 0; j < end - 1; j++) {
      const x = a[j]!, y = a[j + 1]!; t.add("look", x.v > y.v ? `${x.v} is bigger than ${y.v}. They are the wrong way round.` : `${x.v} and ${y.v} are fine as they are.`, draw(j, end, "look"), [["swaps", String(swaps)]]);
      if (x.v > y.v) { a[j] = y; a[j + 1] = x; moved = true; swaps++; t.add("swap", `Swap them. ${x.v} moves towards the end.`, draw(j, end, "hit"), [["swaps", String(swaps)]]); }
    }
    if (!moved) { t.add("stop", "A whole round without one swap means everything is in order. We can stop early.", draw(-9, 0), [["swaps", String(swaps)]], show(a.map((x) => x.v))); return t.steps; }
    t.add("round", `The round is over, and ${a[end - 1]!.v} has bubbled up to its final place.`, draw(-9, end - 1), [["swaps", String(swaps)]]);
  }
  t.add("end", "Only the smallest is left, and it is already first. Sorted.", draw(-9, 0), [["swaps", String(swaps)]], show(a.map((x) => x.v)));
  return t.steps;
}

export function insertionSort({ list }: Given) {
  const t = tape(), a = items(list), draw = (hot: number, upto: number, tone: Tone = "look"): View[] => [{ kind: "cells", cells: cells(a, (i) => (i === hot ? tone : i <= upto ? "done" : undefined)) }];
  t.add("start", `Like sorting cards in your hand. The first card, ${a[0]!.v}, is in order by itself.`, draw(-1, 0));
  for (let i = 1; i < a.length; i++) {
    const card = a[i]!; let j = i; t.add("take", `Pick up ${card.v}. It has to find its place among the green ones.`, draw(i, i - 1), [["card", String(card.v)]]);
    while (j > 0 && a[j - 1]!.v > card.v) { a[j] = a[j - 1]!; a[j - 1] = card; j--; t.add("shift", `${a[j + 1]!.v} is bigger than ${card.v}, so it moves one place right.`, draw(j, i), [["card", String(card.v)]]); }
    t.add("put", j ? `${a[j - 1]!.v} is not bigger than ${card.v}, so ${card.v} stays here.` : `Nobody is left to compare with, so ${card.v} goes first.`, draw(j, i, "hit"), [["card", String(card.v)]]);
  }
  t.add("end", "Every card found its place. Sorted.", draw(-1, a.length), undefined, show(a.map((x) => x.v)));
  return t.steps;
}

export function mergeSort({ list }: Given) {
  const t = tape(), a = items(list);
  const draw = (lo: number, hi: number, out: Item[] = [], used = new Set<string>(), hot: string[] = []): View[] => [{ kind: "cells", cells: cells(a, (i) => (!between(i, lo, hi) ? "off" : used.has(a[i]!.id) ? "off" : hot.includes(a[i]!.id) ? "look" : undefined)), window: [lo, hi] }, { kind: "cells", label: "Merged so far", plain: true, cells: out.map((x) => ({ id: `o${x.id}`, v: String(x.v), tone: "done" })) }];
  // The second row is always there, so the picture keeps its height.
  const EMPTY: View = { kind: "cells", label: "Merged so far", plain: true, cells: [] };
  const sort = (lo: number, hi: number) => {
    if (lo === hi) return;
    const mid = Math.floor((lo + hi) / 2); t.add("split", `Cut places ${lo} to ${hi} into two halves: ${show(a.slice(lo, mid + 1).map((x) => x.v))} and ${show(a.slice(mid + 1, hi + 1).map((x) => x.v))}.`, draw(lo, hi));
    sort(lo, mid); sort(mid + 1, hi);
    let i = lo, j = mid + 1; const out: Item[] = [], used = new Set<string>();
    while (i <= mid || j <= hi) {
      const l = i <= mid ? a[i]! : null, r = j <= hi ? a[j]! : null, left = Boolean(l && (!r || l.v <= r.v)), pick = left ? l! : r!;
      const say = l && r ? `Look at the first of each half: ${l.v} and ${r.v}. ${pick.v} is ${l.v === r.v ? "taken from the left" : "smaller, so take it"}.` : `One half is empty, so ${pick.v} simply follows.`;
      if (left) i++; else j++; out.push(pick); used.add(pick.id); t.add(l && r ? "take" : "rest", say, draw(lo, hi, out, new Set([...used].filter((x) => x !== pick.id)), [pick.id]));
    }
    out.forEach((x, k) => { a[lo + k] = x; }); t.add("back", `Places ${lo} to ${hi} are in order now.`, [{ kind: "cells", cells: cells(a, (k) => (between(k, lo, hi) ? "done" : "off")), window: [lo, hi] }, EMPTY]);
  };
  t.add("start", "Cut the list in half again and again, until every piece is one number. One number is always sorted.", [{ kind: "cells", cells: cells(a) }, EMPTY]);
  sort(0, a.length - 1);
  t.add("end", "The last merge put everything together. Sorted.", [{ kind: "cells", cells: cells(a, () => "done") }, EMPTY], undefined, show(a.map((x) => x.v)));
  return t.steps;
}

export function quickSort({ list }: Given) {
  const t = tape(), a = items(list), fixed = new Set<string>();
  const draw = (lo: number, hi: number, wall: number, j = -1, tone: Tone = "look"): View[] => [{ kind: "cells", cells: cells(a, (i) => (fixed.has(a[i]!.id) ? "done" : !between(i, lo, hi) ? "off" : i === hi ? "new" : i === j ? tone : undefined)), window: [lo, hi], marks: at(["wall", wall], ["pivot", hi]) }];
  const swap = (i: number, j: number) => { [a[i], a[j]] = [a[j]!, a[i]!]; };
  t.add("start", "Choose one number, the pivot. Smaller ones go to its left, the others to its right. Then do the same on each side.", [{ kind: "cells", cells: cells(a) }]);
  const sort = (lo: number, hi: number) => {
    if (lo > hi) return;
    if (lo === hi) { fixed.add(a[lo]!.id); return; }
    const p = a[hi]!.v; let wall = lo; t.add("pivot", `The last number, ${p}, is the pivot. Everything left of the wall will be smaller than it.`, draw(lo, hi, wall), [["pivot", String(p)]]);
    for (let j = lo; j < hi; j++) {
      const v = a[j]!.v;
      if (v < p) { swap(j, wall); wall++; t.add("small", `${v} is smaller than ${p}. It goes left of the wall, and the wall moves up.`, draw(lo, hi, wall, wall - 1, "hit"), [["pivot", String(p)]]); }
      else t.add("look", `${v} is not smaller than ${p}. It stays on the right.`, draw(lo, hi, wall, j), [["pivot", String(p)]]);
    }
    swap(wall, hi); fixed.add(a[wall]!.id); t.add("place", `Put ${p} at the wall. This is its final place, and it never moves again.`, [{ kind: "cells", cells: cells(a, (i) => (fixed.has(a[i]!.id) ? "done" : between(i, lo, hi) ? undefined : "off")), window: [lo, hi] }], [["pivot", String(p)]]);
    sort(lo, wall - 1); sort(wall + 1, hi);
  };
  sort(0, a.length - 1);
  t.add("end", "Every number has been a pivot or stood alone. Sorted.", [{ kind: "cells", cells: cells(a, () => "done") }], undefined, show(a.map((x) => x.v)));
  return t.steps;
}

export function twoPointers({ list, target }: Given) {
  const t = tape(), a = items([...list].sort((x, y) => x - y)); let l = 0, r = a.length - 1;
  const draw = (tone: Tone = "look"): View[] => [{ kind: "cells", cells: cells(a, (i) => (i === l || i === r ? tone : between(i, l, r) ? undefined : "off")), marks: at(["left", l], ["right", r]) }];
  t.add("start", `The numbers are in order. Find two that add up to ${target}, starting from both ends.`, draw());
  while (l < r) {
    const x = a[l]!.v, y = a[r]!.v, sum = x + y, vars: [string, string][] = [["sum", `${x} + ${y} = ${sum}`]];
    if (sum === target) { t.add("found", `${x} + ${y} is exactly ${target}. Done, without trying every pair.`, draw("hit"), vars, show([x, y])); return t.steps; }
    t.add("sum", `${x} + ${y} = ${sum}, which is too ${sum < target ? "small" : "big"}.`, draw(), vars);
    if (sum < target) { l++; t.add("left", "We need more, so the left finger moves to a bigger number.", draw()); } else { r--; t.add("right", "We need less, so the right finger moves to a smaller number.", draw()); }
  }
  t.add("none", `The fingers met. No two numbers add up to ${target}.`, draw(), undefined, "None");
  return t.steps;
}

export function slidingWindow({ list, target }: Given) {
  const t = tape(), a = items(list), k = Math.min(Math.max(1, target), a.length); let sum = 0, best = 0, from = 0;
  const draw = (lo: number, came = -1, went = -1, win = false): View[] => [{ kind: "cells", cells: cells(a, (i) => (i === came ? "new" : i === went ? "off" : win && between(i, lo, lo + k - 1) ? "hit" : between(i, lo, lo + k - 1) ? "look" : undefined)), window: [lo, lo + k - 1] }];
  for (let i = 0; i < k; i++) sum += a[i]!.v;
  best = sum; t.add("start", `Which ${k} neighbours have the largest sum? Add up the first ${k}: ${sum}.`, draw(0), [["sum", String(sum)], ["best", String(best)]]);
  for (let i = k; i < a.length; i++) {
    const out = a[i - k]!.v, came = a[i]!.v, was = sum; sum += came - out;
    t.add("slide", `Slide by one. ${came} comes in and ${out} goes out: ${was} + ${came} - ${out} = ${sum}. Nothing is added up again.`, draw(i - k + 1, i, i - k), [["sum", String(sum)], ["best", String(best)]]);
    if (sum > best) { best = sum; from = i - k + 1; t.add("best", `${sum} is the best so far. Remember it.`, draw(from, -1, -1, true), [["sum", String(sum)], ["best", String(best)]]); }
  }
  t.add("end", `The window reached the end. The largest sum is ${best}.`, draw(from, -1, -1, true), [["best", String(best)]], String(best));
  return t.steps;
}

export function factorial({ target }: Given) {
  const t = tape(), n = target, calls: Cell[] = [], draw = (tone: Tone): View[] => [{ kind: "stack", label: "Calls waiting", cells: calls.map((c, i) => ({ ...c, tone: i === calls.length - 1 ? tone : undefined })) }];
  const go = (x: number): number => {
    calls.push({ id: `f${x}`, v: `fact(${x})` });
    if (x <= 1) { t.add("base", `fact(${x}) is known: it is 1. Here the calls stop.`, draw("hit")); calls.pop(); return 1; }
    t.add("call", `fact(${x}) needs fact(${x - 1}) first, so it waits.`, draw("look"));
    const below = go(x - 1); t.add("back", `fact(${x - 1}) gave back ${below}. Now ${x} × ${below} = ${x * below}.`, draw("new"), [["gives back", String(x * below)]]); calls.pop(); return x * below;
  };
  const all = go(n); t.add("end", `Everyone has answered. ${n}! is ${all}.`, draw("done"), undefined, String(all));
  return t.steps;
}

const NOTES = [500, 200, 100, 50, 20, 10];
export function greedyChange({ target }: Given) {
  const t = tape(), given: Cell[] = []; let left = target;
  const draw = (i: number): View[] => [{ kind: "cells", label: "Notes in the drawer", plain: true, cells: NOTES.map((v, j) => ({ id: `d${v}`, v: String(v), tone: j === i ? "look" : j < i ? "off" : undefined })) }, { kind: "cells", label: "Given back", plain: true, cells: given.map((c) => ({ ...c, tone: "done" })) }];
  t.add("start", `Give back ₹${target} with as few notes as possible. Always take the largest note that still fits.`, draw(-1), [["left", String(left)]]);
  for (const [i, v] of NOTES.entries()) {
    if (v > left) { t.add("skip", `₹${v} is more than the ₹${left} that is left. Skip it.`, draw(i), [["left", String(left)]]); if (!left) break; continue; }
    while (v <= left) { left -= v; given.push({ id: `g${given.length}`, v: String(v) }); t.add("take", `₹${v} fits. Give one, and ₹${left} is left.`, draw(i), [["left", String(left)]]); }
    if (!left) break;
  }
  t.add("end", `Done with ${given.length} notes.`, draw(NOTES.length), [["left", "0"]], show(given.map((c) => c.v)));
  return t.steps;
}

export function stairs({ target }: Given) {
  const t = tape(), n = target, ways: (number | null)[] = Array.from({ length: n + 1 }, () => null), draw = (i: number, from = false): View[] => [{ kind: "cells", label: "Ways to reach each stair", cells: ways.map((v, j) => ({ id: `w${j}`, v: v === null ? "" : String(v), tone: j === i ? "hit" : from && (j === i - 1 || j === i - 2) ? "look" : undefined })) }];
  ways[0] = 1; ways[1] = 1; t.add("start", "You climb 1 or 2 stairs at a time. There is one way to stand at the bottom, and one way to reach stair 1.", draw(-1));
  for (let i = 2; i <= n; i++) { ways[i] = ways[i - 1]! + ways[i - 2]!; t.add("fill", `You reach stair ${i} from stair ${i - 1} or stair ${i - 2}. Both answers are written down already: ${ways[i - 1]} + ${ways[i - 2]} = ${ways[i]}.`, draw(i, true), [["i", String(i)]]); }
  t.add("end", `There are ${ways[n]} ways to climb ${n} stairs, and nothing was worked out twice.`, draw(n), undefined, String(ways[n]));
  return t.steps;
}

interface Leaf { id: string; v: number; l?: Leaf; r?: Leaf }
const WIDE = 340;
/** Places a two-armed tree: left to right in order, and one row down for each level. `at` keeps every place fixed while the tree grows. */
function layTree(root: Leaf | undefined, tone: (x: Leaf) => Tone | undefined, at: (x: Leaf) => number, rows: number): View {
  const row: { x: Leaf; d: number; up?: Leaf }[] = [], walk = (x: Leaf | undefined, d: number, up?: Leaf) => { if (!x) return; walk(x.l, d + 1, x); row.push({ x, d, up }); walk(x.r, d + 1, x); };
  walk(root, 0);
  return { kind: "net", label: "Tree", height: 48 + rows * 52, knots: row.map(({ x, d }) => ({ id: x.id, v: String(x.v), x: at(x) * WIDE, y: 24 + d * 52, tone: tone(x) })), edges: row.filter((r) => r.up).map(({ x, up }) => ({ a: up!.id, b: x.id })) };
}
export function searchTree({ list, target }: Given) {
  const t = tape(), order = [...new Set(list)].sort((a, b) => a - b); let root: Leaf | undefined, rows = 0;
  const depth = (x: Leaf | undefined): number => (x ? 1 + Math.max(depth(x.l), depth(x.r)) : 0), draw = (hot?: Leaf, tone: Tone = "look"): View[] => { rows = Math.max(2, depth(root) - 1); return [layTree(root, (x) => (x === hot ? tone : undefined), (x) => (order.indexOf(x.v) + 1) / (order.length + 1), rows)]; };
  for (const [i, v] of list.entries()) {
    const fresh: Leaf = { id: `t${i}`, v };
    if (!root) { root = fresh; t.add("root", `${v} comes first, so it becomes the root.`, draw(fresh, "new")); continue; }
    let x = root;
    for (;;) {
      if (v === x.v) { t.add("same", `${v} is in the tree already, so it is left out.`, draw(x)); break; }
      const side: "l" | "r" = v < x.v ? "l" : "r", next: Leaf | undefined = x[side]; t.add(side === "l" ? "left" : "right", `${v} is ${side === "l" ? "smaller" : "bigger"} than ${x.v}, so go ${side === "l" ? "left" : "right"}.`, draw(x));
      if (!next) { x[side] = fresh; t.add("put", `The place is empty, so ${v} settles here.`, draw(fresh, "new")); break; }
      x = next;
    }
  }
  let x = root, looks = 0;
  while (x) {
    looks++; if (x.v === target) { t.add("find", `${target} found after ${looks} ${looks === 1 ? "look" : "looks"}, out of ${list.length} numbers.`, draw(x, "hit"), [["looks", String(looks)]], "True"); return t.steps; }
    t.add("find", `Looking for ${target}. It is ${target < x.v ? "smaller" : "bigger"} than ${x.v}, so go ${target < x.v ? "left" : "right"}.`, draw(x), [["looks", String(looks)]]); x = target < x.v ? x.l : x.r;
  }
  t.add("find", `There is nobody in that place, so ${target} isn't in the tree.`, draw(), [["looks", String(looks)]], "False");
  return t.steps;
}

export function minHeap({ list }: Given) {
  const t = tape(), h: Item[] = [], all = items(list), out: number[] = [];
  // Every place of the finished heap keeps its spot in the picture, so only the numbers move.
  const spots: number[] = [], walk = (i: number) => { if (i >= all.length) return; walk(2 * i + 1); spots.push(i); walk(2 * i + 2); }; walk(0);
  const where = (id: string) => h.findIndex((y) => y.id === id), draw = (tone: (i: number) => Tone | undefined): View[] => {
    const make = (i: number): Leaf | undefined => (h[i] ? { id: h[i]!.id, v: h[i]!.v, l: make(2 * i + 1), r: make(2 * i + 2) } : undefined);
    return [layTree(make(0), (x) => tone(where(x.id)), (x) => (spots.indexOf(where(x.id)) + 1) / (all.length + 1), Math.max(1, Math.floor(Math.log2(all.length)))), { kind: "cells", label: "The same heap, as it is kept in an array", cells: cells(h, tone) }];
  };
  const swap = (i: number, j: number) => { [h[i], h[j]] = [h[j]!, h[i]!]; };
  for (const x of all) {
    h.push(x); let i = h.length - 1; t.add("push", `${x.v} joins at the first free place.`, draw((j) => (j === i ? "new" : undefined)));
    while (i > 0) { const up = Math.floor((i - 1) / 2); if (h[up]!.v <= h[i]!.v) break; const boss = h[up]!.v; swap(i, up); i = up; t.add("up", `${x.v} is smaller than ${boss} above it, so they swap.`, draw((j) => (j === i ? "hit" : undefined))); }
  }
  const top = h[0]!; out.push(top.v); t.add("top", `The smallest, ${top.v}, is always on top. Take it.`, draw((j) => (j === 0 ? "hit" : undefined)), [["taken", String(top.v)]]);
  const last = h.pop()!;
  if (h.length) {
    h[0] = last; let i = 0; t.add("last", `The last one, ${last.v}, moves to the top so there is no gap.`, draw((j) => (j === 0 ? "new" : undefined)), [["taken", String(top.v)]]);
    for (;;) { let s = i; for (const c of [2 * i + 1, 2 * i + 2]) if (h[c] && h[c]!.v < h[s]!.v) s = c; if (s === i) break; const small = h[s]!.v; swap(i, s); i = s; t.add("down", `${small} below is smaller, so ${last.v} sinks and ${small} comes up.`, draw((j) => (j === i ? "look" : undefined)), [["taken", String(top.v)]]); }
  }
  t.add("end", h.length ? `Every parent is smaller than its children again. The next smallest, ${h[0]!.v}, is ready on top.` : "The heap is empty now.", draw(() => "done"), [["taken", String(top.v)]], String(top.v));
  return t.steps;
}

interface Twig { id: string; v: string; kids: Twig[]; word?: string }
export function trie({ text }: Given) {
  const t = tape(), root: Twig = { id: "root", v: "•", kids: [] }, parts = text.toLowerCase().split(/[^a-z]+/).filter(Boolean), words = parts.slice(0, -1), ask = parts.at(-1)!;
  const grow = (from: Twig, w: string) => { let x = from, old = 0; const path = new Set<string>(); for (const c of w) { let k = x.kids.find((y) => y.v === c); if (k) old++; else { k = { id: `${x.id}${c}`, v: c, kids: [] }; x.kids.push(k); } path.add(k.id); x = k; } x.word = w; return { path, old }; };
  // The finished tree is laid out first, so no letter moves while the words come in.
  const whole: Twig = { id: "root", v: "", kids: [] }, px = new Map<string, number>(); words.forEach((w) => grow(whole, w));
  const leaves: string[] = [], count = (x: Twig) => { if (!x.kids.length) leaves.push(x.id); x.kids.forEach(count); }; count(whole);
  const lay = (x: Twig): number => { const at = x.kids.length ? x.kids.map(lay) : [((leaves.indexOf(x.id) + 1) / (leaves.length + 1)) * WIDE], v = (at[0]! + at.at(-1)!) / 2; px.set(x.id, v); return v; }; lay(whole);
  const draw = (hot: Set<string>, tone: Tone = "look"): View[] => {
    const knots: Knot[] = [], edges: Edge[] = [], place = (x: Twig, d: number) => { knots.push({ id: x.id, v: x.v, x: px.get(x.id)!, y: 22 + d * 48, tone: hot.has(x.id) ? tone : x.word ? "done" : undefined }); for (const k of x.kids) { edges.push({ a: x.id, b: k.id, tone: hot.has(k.id) ? tone : undefined }); place(k, d + 1); } };
    place(root, 0); return [{ kind: "net", label: "Trie", height: 44 + Math.max(2, ...words.map((w) => w.length)) * 48, knots, edges }];
  };
  t.add("start", "The dot at the top is the start of every word. Each step down adds one letter.", draw(new Set()));
  for (const w of words) {
    const { path, old } = grow(root, w); t.add("add", old ? `"${w}" can share ${old} ${old === 1 ? "letter" : "letters"} that are here already, and adds ${w.length - old}. Green means a word ends here.` : `"${w}" starts a branch of its own. Green means a word ends here.`, draw(path, "new"));
  }
  let x: Twig | undefined = root; const path = new Set<string>();
  for (const c of ask) { const k: Twig | undefined = x.kids.find((y) => y.v === c); if (!k) { t.add("miss", `Somebody types "${ask}". There is no "${c}" below here, so no word starts like that.`, draw(path), undefined, "[]"); return t.steps; } x = k; path.add(k.id); t.add("walk", `Somebody types "${ask}". Follow "${c}".`, draw(new Set(path))); }
  const found: string[] = [], gather = (y: Twig) => { path.add(y.id); if (y.word) found.push(y.word); [...y.kids].sort((p, q) => p.v.localeCompare(q.v)).forEach(gather); }; gather(x);
  t.add("gather", `Every word below this letter starts with "${ask}": ${found.join(", ")}. This is how a phone suggests words.`, draw(path, "hit"), undefined, show(found));
  return t.steps;
}

/** One small map for all three walks, so students see how they differ. */
export const PLACES: Record<string, [x: number, y: number]> = { A: [34, 105], B: [104, 36], C: [104, 174], D: [176, 105], E: [246, 36], F: [246, 174], G: [308, 105] };
export const ROADS: [a: string, b: string, km: number][] = [["A", "B", 4], ["A", "C", 2], ["B", "C", 1], ["B", "D", 5], ["C", "D", 8], ["C", "F", 10], ["D", "E", 2], ["D", "F", 6], ["E", "G", 6], ["F", "G", 3]];
const near = (p: string) => ROADS.flatMap(([a, b, w]) => (a === p ? [[b, w] as const] : b === p ? [[a, w] as const] : [])).sort((x, y) => x[0].localeCompare(y[0]));
const mapView = (tone: (p: string) => Tone | undefined, road: (a: string, b: string) => Tone | undefined, o: { km?: boolean; note?: (p: string) => string } = {}): View => ({ kind: "net", label: "Map", height: 214, knots: Object.entries(PLACES).map(([p, [x, y]]) => ({ id: p, v: p, x, y, tone: tone(p), note: o.note?.(p) })), edges: ROADS.map(([a, b, w]) => ({ a, b, tone: road(a, b), ...(o.km && { w }) })) });
const joins = (a: string, b: string, x: string, y: string) => (a === x && b === y) || (a === y && b === x);

export function bfs({ place }: Given) {
  const t = tape(), seen = new Set([place]), q = [place], order: string[] = [], tree: [string, string][] = [];
  const draw = (now?: string): View[] => [mapView((p) => (p === now ? "look" : order.includes(p) ? "done" : seen.has(p) ? "new" : undefined), (a, b) => (tree.some(([x, y]) => joins(a, b, x, y)) ? "done" : undefined))], vars = (): [string, string][] => [["queue", q.join(" ") || "empty"], ["visited", order.join(" ") || "none"]];
  t.add("start", `Start at ${place}, and put it in a queue.`, draw(), vars());
  while (q.length) {
    const p = q.shift()!; order.push(p); t.add("take", `Take ${p} from the front of the queue and visit it.`, draw(p), vars());
    const fresh = near(p).map(([n]) => n).filter((n) => !seen.has(n)); fresh.forEach((n) => { seen.add(n); q.push(n); tree.push([p, n]); });
    t.add(fresh.length ? "add" : "look", fresh.length ? `${fresh.join(" and ")} ${fresh.length === 1 ? "is" : "are"} next door and new, so ${fresh.length === 1 ? "it joins" : "they join"} the back of the queue.` : `Everybody next to ${p} is known already.`, draw(p), vars());
  }
  t.add("end", "The queue is empty. Near places came first, then the ones further away.", draw(), vars(), order.join(" "));
  return t.steps;
}
export function dfs({ place }: Given) {
  const t = tape(), order: string[] = [], path: string[] = [], tree: [string, string][] = [];
  const draw = (): View[] => [mapView((p) => (p === path.at(-1) ? "look" : path.includes(p) ? "new" : order.includes(p) ? "done" : undefined), (a, b) => (tree.some(([x, y]) => joins(a, b, x, y)) ? "done" : undefined))], vars = (): [string, string][] => [["path", path.join(" ") || "empty"], ["visited", order.join(" ")]];
  const go = (p: string) => {
    order.push(p); path.push(p); t.add("visit", order.length === 1 ? `Start at ${p}, and go as deep as possible.` : `Step into ${p}.`, draw(), vars());
    for (const [n] of near(p)) if (!order.includes(n)) { tree.push([p, n]); go(n); }
    path.pop(); if (path.length) t.add("back", `${p} has no new neighbour left. Go back to ${path.at(-1)}.`, draw(), vars());
  };
  go(place); t.add("end", "Back at the start, and every place was visited once.", draw(), vars(), order.join(" "));
  return t.steps;
}
export function dijkstra({ place }: Given) {
  const t = tape(), best: Record<string, number> = { [place]: 0 }, from: Record<string, string> = {}, done = new Set<string>();
  const draw = (now?: string, hot?: string): View[] => [mapView((p) => (p === hot ? "hit" : p === now ? "look" : done.has(p) ? "done" : p in best ? "new" : undefined), (a, b) => (now && hot && joins(a, b, now, hot) ? "hit" : Object.entries(from).some(([x, y]) => joins(a, b, x, y)) ? "done" : undefined), { km: true, note: (p) => (p in best ? `${best[p]} km` : "?") })];
  t.add("start", `${place} is 0 km from itself. For every other place we don't know yet.`, draw());
  for (;;) {
    const now = Object.keys(best).filter((p) => !done.has(p)).sort((a, b) => best[a]! - best[b]! || a.localeCompare(b))[0]; if (!now) break;
    done.add(now); t.add("take", `${now} is the nearest place that isn't finished: ${best[now]} km. No shorter way to it can exist.`, draw(now), [["finished", [...done].join(" ")]]);
    for (const [n, w] of near(now)) {
      if (done.has(n)) continue; const km = best[now]! + w, was = best[n];
      if (was === undefined || km < was) { best[n] = km; from[n] = now; t.add("better", `To ${n} through ${now}: ${best[now]} + ${w} = ${km} km. ${was === undefined ? "Our first way there, so write it down." : `Better than ${was}, so change it.`}`, draw(now, n), [["finished", [...done].join(" ")]]); }
      else t.add("look", `To ${n} through ${now} would be ${km} km. We already know ${was}, so nothing changes.`, draw(now), [["finished", [...done].join(" ")]]);
    }
  }
  t.add("end", `Every place now shows its shortest distance from ${place}.`, draw(), undefined, Object.keys(PLACES).map((p) => `${p}:${best[p]}`).join(" "));
  return t.steps;
}
