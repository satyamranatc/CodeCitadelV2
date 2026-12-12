/** The little citadel on a student's home. It is built one block at a time from what they have really done. */
export interface Block { x: number; y: number; z: number; built: boolean }
export const SIZE = 5;
/** A keep in the middle, a tower on each corner, walls between them. */
const height = (x: number, y: number) => { const edgeX = x === 0 || x === SIZE - 1, edgeY = y === 0 || y === SIZE - 1; return x === 2 && y === 2 ? 7 : edgeX && edgeY ? 5 : edgeX || edgeY ? 2 : 1; };
const PLAN = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) })).flatMap(({ x, y }) => Array.from({ length: height(x, y) }, (_, z) => ({ x, y, z })));
export const FULL = PLAN.length;
/** Once one citadel stands, the next block starts another, so there is always something to build. */
export function progressOf(blocks: number) {
  const n = Math.max(0, Math.floor(blocks)), number = Math.max(1, Math.ceil(n / FULL));
  return { number, built: n - (number - 1) * FULL };
}
/** Ground first, then up. Within a layer it starts at the back, so nothing new hides behind what is there. */
const ORDER = [...PLAN].sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y) || a.x - b.x);
/** Every block of the finished citadel in drawing order, back to front, marked as built or still to come. */
export function citadel(count: number): Block[] {
  const n = Math.max(0, Math.min(FULL, Math.floor(count))), built = new Set(ORDER.slice(0, n));
  return PLAN.map((b) => ({ ...b, built: built.has(b) })).sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
}
