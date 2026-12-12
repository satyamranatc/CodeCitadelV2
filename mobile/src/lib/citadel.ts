/** The same little citadel as on the website (src/lib/citadel.ts there), so a student's blocks match. */
export interface Block { x: number; y: number; z: number }
export const SIZE = 5;
const height = (x: number, y: number) => { const edgeX = x === 0 || x === SIZE - 1, edgeY = y === 0 || y === SIZE - 1; return x === 2 && y === 2 ? 7 : edgeX && edgeY ? 5 : edgeX || edgeY ? 2 : 1; };
const PLAN = Array.from({ length: SIZE * SIZE }, (_, i) => ({ x: i % SIZE, y: Math.floor(i / SIZE) })).flatMap(({ x, y }) => Array.from({ length: height(x, y) }, (_, z) => ({ x, y, z })));
export const FULL = PLAN.length;
const ORDER = [...PLAN].sort((a, b) => a.z - b.z || a.x + a.y - (b.x + b.y) || a.x - b.x);
/** Once one citadel stands, the next block starts another. */
export function progressOf(blocks: number) { const n = Math.max(0, Math.floor(blocks)), number = Math.max(1, Math.ceil(n / FULL)); return { number, built: n - (number - 1) * FULL }; }
/** The blocks built so far, back to front. */
export const citadel = (count: number): Block[] => ORDER.slice(0, Math.min(FULL, count)).sort((a, b) => a.x + a.y - (b.x + b.y) || a.z - b.z);
