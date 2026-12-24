/** The small internet on the landing page: a message goes from you to a website, over whichever cables aren't cut. */
export type Place = "you" | "indore" | "mumbai" | "delhi" | "chennai" | "site";
export const PLACES: { id: Place; name: string; x: number; y: number; tall: number }[] = [
  { id: "you", name: "You", x: 62, y: 330, tall: 14 },
  { id: "indore", name: "Indore", x: 186, y: 206, tall: 34 },
  { id: "mumbai", name: "Mumbai", x: 232, y: 384, tall: 34 },
  { id: "delhi", name: "Delhi", x: 330, y: 108, tall: 34 },
  { id: "chennai", name: "Chennai", x: 404, y: 306, tall: 34 },
  { id: "site", name: "Website", x: 500, y: 178, tall: 84 },
];
export const CABLES: [Place, Place][] = [["you", "indore"], ["you", "mumbai"], ["indore", "delhi"], ["indore", "mumbai"], ["delhi", "chennai"], ["mumbai", "chennai"], ["delhi", "site"], ["chennai", "site"]];

export const cableBetween = (a: Place, b: Place) => CABLES.findIndex(([x, y]) => (x === a && y === b) || (x === b && y === a));

/** The way with the fewest cables, both ends included. Null when every way is cut. */
export function wayThrough(from: Place, to: Place, cut: ReadonlySet<number>): Place[] | null {
  const ways: Place[][] = [[from]], seen = new Set([from]);
  for (const way of ways) {
    const here = way.at(-1)!;
    if (here === to) return way;
    CABLES.forEach(([a, b], n) => {
      const next = a === here ? b : b === here ? a : null;
      if (!next || cut.has(n) || seen.has(next)) return;
      seen.add(next); ways.push([...way, next]);
    });
  }
  return null;
}
