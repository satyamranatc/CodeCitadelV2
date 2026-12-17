/** The machines of the Computer Architecture course. Small enough to follow with a finger, and true to how the real ones work. */

/** One accumulator, sixteen places of memory. Every instruction is fetched, understood and carried out, one at a time. */
export interface Cpu { memory: (string | number)[]; pc: number; a: number; now: string; phase: "fetch" | "decode" | "execute"; done: boolean; ticks: number; touched: number | null; say: string }
export const boot = (program: (string | number)[]): Cpu => ({ memory: [...program], pc: 0, a: 0, now: "", phase: "fetch", done: false, ticks: 0, touched: null, say: "Ready. The counter points at place 0." });
const ABOUT: Record<string, (n: number) => string> = { LOAD: (n) => `copy what is in place ${n} into A`, ADD: (n) => `add what is in place ${n} to A`, SUB: (n) => `take what is in place ${n} away from A`, STORE: (n) => `write A into place ${n}`, JUMP: (n) => `go on at place ${n}`, JZ: (n) => `go to place ${n}, but only if A is 0`, HALT: () => "stop" };
export function tick(c: Cpu): Cpu {
  if (c.done) return c;
  const t = c.ticks + 1;
  if (c.phase === "fetch") { const now = String(c.memory[c.pc] ?? "HALT"); return { ...c, ticks: t, now, phase: "decode", touched: c.pc, say: `Fetch: the CPU reads place ${c.pc} and finds ${now}.` }; }
  const [op = "HALT", arg] = c.now.split(" "), n = Number(arg ?? 0);
  if (c.phase === "decode") return { ...c, ticks: t, phase: "execute", touched: null, say: `Decode: ${op} means: ${(ABOUT[op] ?? ABOUT.HALT!)(n)}.` };
  const at = Number(c.memory[n] ?? 0), next = { ...c, ticks: t, phase: "fetch" as const, pc: c.pc + 1, touched: n };
  switch (op) {
    case "LOAD": return { ...next, a: at, say: `Execute: A is now ${at}.` }; case "ADD": return { ...next, a: c.a + at, say: `Execute: ${c.a} + ${at} = ${c.a + at}.` }; case "SUB": return { ...next, a: c.a - at, say: `Execute: ${c.a} - ${at} = ${c.a - at}.` };
    case "STORE": return { ...next, memory: c.memory.map((v, i) => (i === n ? c.a : v)), say: `Execute: ${c.a} is written into place ${n}.` };
    case "JUMP": return { ...next, pc: n, touched: null, say: `Execute: the counter jumps to ${n}.` }; case "JZ": return { ...next, pc: c.a === 0 ? n : c.pc + 1, touched: null, say: c.a === 0 ? `Execute: A is 0, so the counter jumps to ${n}.` : `Execute: A is ${c.a}, not 0, so it simply goes on.` };
    default: return { ...c, ticks: t, done: true, touched: null, say: "Execute: HALT. The program has ended." };
  }
}

/** A cache with four lines of four numbers each. Memory is always fetched a whole line at a time, and each line has one place where it may live. */
export const LINES = 4, WIDE = 4;
export interface Look { address: number; hit: boolean; slot: number; block: number }
export function lookups(addresses: number[]): Look[] { const held: (number | null)[] = Array(LINES).fill(null); return addresses.map((address) => { const block = Math.floor(address / WIDE), slot = block % LINES, hit = held[slot] === block; held[slot] = block; return { address, hit, slot, block }; }); }
/** A grid of 8 by 8 numbers, read along the rows or down the columns. */
export const walk = (how: "rows" | "columns", n = 8) => Array.from({ length: n * n }, (_, i) => (how === "rows" ? i : (i % n) * n + Math.floor(i / n)));

export const unsigned = (bits: boolean[]) => bits.reduce((n, b) => n * 2 + Number(b), 0);
/** Two's complement: the first switch is worth its place value, but negative. */
export const signed = (bits: boolean[]) => unsigned(bits) - (bits[0] ? 2 ** bits.length : 0);
export const toBits = (n: number, size = 8) => Array.from({ length: size }, (_, i) => Boolean((((n % 2 ** size) + 2 ** size) % 2 ** size) & (2 ** (size - 1 - i))));
export type GateName = "AND" | "OR" | "XOR" | "NAND" | "NOR" | "NOT";
export const gate = (g: GateName, a: boolean, b: boolean) => ({ AND: a && b, OR: a || b, XOR: a !== b, NAND: !(a && b), NOR: !(a || b), NOT: !a })[g];
export const fullAdder = (a: boolean, b: boolean, c: boolean) => ({ sum: (a !== b) !== c, carry: (a && b) || ((a !== b) && c) });
/** The 32 bits of a float and the number they really stand for. */
export function floatBits(n: number) { const v = new DataView(new ArrayBuffer(4)); v.setFloat32(0, n); const bits = v.getUint32(0).toString(2).padStart(32, "0"); return { sign: bits[0]!, exponent: bits.slice(1, 9), fraction: bits.slice(9), stored: v.getFloat32(0) }; }
