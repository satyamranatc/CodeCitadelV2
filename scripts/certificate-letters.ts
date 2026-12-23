/**
 * Writes the outlines of our own font's letters into src/lib/certificate/letters.json, so a certificate is drawn from sharp shapes
 * and needs no font file or PDF library. Run it only when the font changes: `npx tsx scripts/certificate-letters.ts`
 * The reader of fonts is the one Next.js brings along. It can't make a weight from a woff2 by itself, so each letter's points are moved here.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

type Point = { x: number; y: number; copy(): Point };
interface Font {
  unitsPerEm: number; variationCoords: number[]; _transformedGlyphs: ({ numberOfContours: number; points: Point[] } | null)[];
  _variationProcessor?: { transformPoints(id: number, points: Point[]): void };
  getGlyph(id: number): { id: number; advanceWidth: number; path: { toSVG(): string } }; glyphForCodePoint(c: number): { id: number; advanceWidth: number; path: { toSVG(): string } };
  layout(s: string): { glyphs: { advanceWidth: number }[]; positions: { xAdvance: number }[] };
}
const kit = createRequire(import.meta.url)("next/dist/compiled/@next/font/dist/fontkit") as { default: (b: Buffer) => Font };
const open = () => kit.default(readFileSync(new URL("../src/app/fonts/anek.woff2", import.meta.url)));
const ALL = Array.from({ length: 95 }, (_, i) => String.fromCharCode(32 + i)), LETTERS = ALL.filter((c) => /[A-Za-z]/.test(c)), left = new Set<string>();

// Asking a letter for its width also fixes its shape, so widths come from a second copy.
const still = open();
const weights = Object.fromEntries([400, 500, 700].map((weight) => { const mover = open(); mover.variationCoords = [weight, 100]; return [weight, Object.fromEntries(ALL.flatMap((c) => {
  const f = open(), g = f.glyphForCodePoint(c.charCodeAt(0)), width = still.glyphForCodePoint(c.charCodeAt(0)).advanceWidth, points = f._transformedGlyphs[g.id]?.points ?? [];
  if ((f._transformedGlyphs[g.id]?.numberOfContours ?? 0) < 0) { left.add(c); return []; } // made of two other letters, like a double quote
  // Four more points at the end carry the letter's width, which changes with the weight too.
  const P = (points[0] ?? open()._transformedGlyphs?.[0]?.points[0])?.constructor as (new (on: boolean, end: boolean, x: number, y: number) => Point) | undefined;
  const at = (x: number): Point => (P ? new P(false, true, x, 0) : { x, y: 0, copy: () => at(x) }), ends = [at(0), at(width), at(0), at(0)], every = [...points, ...ends];
  mover._variationProcessor!.transformPoints(g.id, every);
  const side = ends[0]!.x; if (side) for (const p of points) p.x -= side;
  const path = g.path.toSVG().replace(/-?\d+\.\d+/g, (n) => String(Math.round(Number(n))));
  return [[c, [Math.round(ends[1]!.x - side), path]]];
}))]; }));
const f = open(), kern: Record<string, number> = {};
for (const a of LETTERS) for (const b of [...LETTERS, " "]) { const r = f.layout(a + b), n = r.glyphs.length === 2 ? r.positions[0]!.xAdvance - r.glyphs[0]!.advanceWidth : 0; if (n) kern[a + b] = Math.round(n); }
// The name as it is always drawn. Its straight lines are written out in full, so the certificate only has to know M, L, Q and Z.
let x = 0, y = 0;
const logo = [.../ d="(M12[^"]+)"/.exec(readFileSync(new URL("../public/logo.svg", import.meta.url), "utf8"))![1]!.matchAll(/([A-Z])([^A-Z]*)/g)].map(([, c, v]) => {
  const p = (v!.match(/-?[\d.]+/g) ?? []).map(Number); if (!"MLHVQZ".includes(c!)) throw new Error(`The logo has a ${c}, which this script can't write.`);
  if (c === "Z") return "Z"; if (c === "H") { x = p.at(-1)!; return `L${x} ${y}`; } if (c === "V") { y = p.at(-1)!; return `L${x} ${y}`; }
  [x, y] = p.slice(-2) as [number, number]; return `${c}${p.join(" ")}`;
}).join("");
const out = JSON.stringify({ em: f.unitsPerEm, logo, kern, weights });
writeFileSync(new URL("../src/lib/certificate/letters.json", import.meta.url), `${out}\n`);
console.log(`Left out: ${[...left].join(" ")}. ${ALL.length - left.size} letters in 3 weights, ${Object.keys(kern).length} pairs, ${Math.round(out.length / 1024)} KB`);
