/** The little citadel on a student's home. It is built one block at a time from what they have really done. */
export interface Block { x: number; y: number; z: number; built: boolean; /** Its turn among the blocks earned since last time, or null when it stood already. */ fresh: number | null }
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
/** Every block of the finished citadel in drawing order, back to front: built or still to come, and new since the first `old` of them or not. */
export function citadel(count: number, old = count): Block[] {
  const n = Math.max(0, Math.min(FULL, Math.floor(count))), turn = new Map(ORDER.map((b, i) => [b, i]));
  return PLAN.map((b) => { const i = turn.get(b)!; return { ...b, built: i < n, fresh: i < n && i >= old ? i - old : null }; }).sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
}
/** How many blocks of the citadel being built now stood already when a person had `seen` blocks in all. Someone who has seen none here gets no news. */
export function stoodAt(blocks: number, seen: number | null) {
  const { number, built } = progressOf(blocks);
  return seen === null ? built : Math.min(built, Math.max(0, seen - (number - 1) * FULL));
}

/** Remembers on this device how many blocks a person has seen, so only newer ones fall into place. Computers in class are shared, so it says whose they were. */
export const SEEN_COOKIE = "citadel";
export const writeSeen = (me: string, blocks: number) => `${me}.${Math.max(0, Math.floor(blocks))}`;
export function readSeen(saved: string | undefined, me: string) {
  const [who, n] = saved?.split(".") ?? [];
  return who === me && /^\d{1,6}$/.test(n ?? "") ? Number(n) : null;
}
