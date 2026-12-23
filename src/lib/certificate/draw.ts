import { deflateSync } from "node:zlib";
import letters from "./letters.json";

/**
 * The certificate, drawn once as plain shapes on an A4 page lying down (points, from the top left). The same shapes become the PDF, where they stay
 * sharp at any size, and the small picture shown before. Nothing here knows who is allowed to have it: that is decided in server/certificates.ts.
 */
export const PAGE = { width: 842, height: 595 };
type Weight = 400 | 500 | 700;
interface Shape { d: string; fill?: string; line?: string; thick?: number }
interface Words { x: number; y: number; size: number; width: number; text: string }
export interface Drawing { shapes: Shape[]; /** The same words again as real text, so the PDF can be searched, copied and read aloud. */ words: Words[]; /** What opens this certificate's own result on the verify page: the code, and the line of words. */ links: { x: number; y: number; width: number; height: number; url: string }[] }

export interface Real { name: string; course: string; date: string; number: string; url: string; /** The squares of the QR code, row by row. */ qr: { size: number; on: ArrayLike<number> } }
/** Before somebody has earned it there is no date, number or code, and so there is nothing here that could be used. */
export type Sample = { name: string | null; course: string };

const BRAND = "#4f46e5", DEEP = "#312e81", MID = "#818cf8", PALE = "#c7d2fe", INK = "#0f172a", SOFT = "#475569", GOLD = "#f59e0b", GHOST = "#e6eaff";
const n = (v: number) => String(Math.round(v * 100) / 100);
const GLYPHS = letters.weights as unknown as Record<string, Record<string, [number, string]>>, KERN = letters.kern as Record<string, number>;

/** Letters the certificate can't show. Accents are taken off first, so "José" is fine. */
const plain = (s: string) => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/[‘’]/g, "'").replace(/[“”"]/g, "'").replace(/[–—]/g, "-").replace(/\s+/g, " ").trim();
export const canWrite = (s: string) => plain(s).length > 0 && [...plain(s)].every((c) => c in GLYPHS[400]!);

const advance = (s: string, i: number, w: Weight) => (GLYPHS[w]![s[i]!]?.[0] ?? 0) + (KERN[s.slice(i, i + 2)] ?? 0);
export const widthOf = (s: string, size: number, w: Weight) => { let t = 0; for (let i = 0; i < s.length; i++) t += advance(s, i, w); return (t * size) / letters.em; };
/** Moves and sizes a path of M, L, Q, C and Z. A letter's own y axis points up, so its height is turned over. */
const place = (d: string, x: number, y: number, k: number, up = 1) => d.replace(/([MLQC])([^MLQCZ]*)/g, (_, c: string, v: string) => c + (v.match(/-?[\d.]+/g) ?? []).map((a, i) => n(i % 2 ? y + Number(a) * k * up : x + Number(a) * k)).join(" "));

const rect = (x: number, y: number, w: number, h: number) => `M${n(x)} ${n(y)}L${n(x + w)} ${n(y)}L${n(x + w)} ${n(y + h)}L${n(x)} ${n(y + h)}Z`;
/** The logo's C as a citadel seen from above: one wall of battlements, open on the right. */
const wall = (cx: number, cy: number, r: number, tooth: number) => {
  const parts = 25, from = 0.74, span = 2 * Math.PI - 2 * from; let d = "";
  for (let i = 0; i < parts; i++) for (let k = 0; k <= 6; k++) { const a = from + (span * (i + k / 6)) / parts, q = r + (i % 2 ? 0 : tooth); d += `${d ? "L" : "M"}${n(cx + q * Math.cos(a))} ${n(cy + q * Math.sin(a))}`; }
  return d;
};

export function draw(c: Real | Sample): Drawing {
  const shapes: Shape[] = [], words: Words[] = [], links: Drawing["links"] = [], real = "number" in c ? c : null, { width: W, height: H } = PAGE, L = 74;
  const write = (raw: string, x: number, y: number, size: number, w: Weight, fill: string, most = 0, end = false) => {
    const s = plain(raw); let k = size; const full = widthOf(s, size, w); if (most && full > most) k = (size * most) / full;
    const width = widthOf(s, k, w); let at = end ? x - width : x, d = ""; const from = at;
    for (let i = 0; i < s.length; i++) { d += place(GLYPHS[w]![s[i]!]?.[1] ?? "", at, y, k / letters.em, -1); at += (advance(s, i, w) * k) / letters.em; }
    shapes.push({ d, fill }); words.push({ x: from, y, size: k, width, text: s });
    return at;
  };

  shapes.push({ d: rect(0, 0, W, H), fill: "#ffffff" });
  for (let i = 0; i < 15; i++) shapes.push({ d: wall(W - 206, 190, 58 + i * 5, 7), line: GHOST, thick: 0.8 });
  for (let i = 0; i < 6; i++) shapes.push({ d: rect(W - 206 + 72 + i * 5, 190 - 30 + i * 5, 60 - i * 10, 60 - i * 10), line: i ? GHOST : PALE, thick: 0.8 });
  shapes.push({ d: rect(26, 26, W - 52, H - 52), line: PALE, thick: 0.8 }, { d: rect(26, 26, 5, H - 52), fill: BRAND });

  // The wordmark: its own outlines, and the square that dots the i. The same words go in as text further down.
  const k = 24 / 26.36, lx = L - 1.56 * k; shapes.push({ d: place(letters.logo, lx, 92, k), fill: INK }, { d: rect(lx + 119.02 * k, 92 - 27.7 * k, 6.34 * k, 6.34 * k), fill: BRAND });
  words.push({ x: L, y: 92, size: 24, width: 226.13 * k, text: "CodeCitadel" });
  write("by The Prime Step, Indore", L, 112, 11, 400, SOFT);
  write("Certificate of completion", L, 192, 34, 500, INK);
  shapes.push({ d: rect(L, 210, 44, 2), fill: GOLD });

  write("This certifies that", L, 254, 13, 400, SOFT);
  // Before it is earned the line is only a place for a name.
  write(c.name ?? "Your name", L, 302, 44, 700, c.name ? BRAND : MID, 600);
  write("has completed the course", L, 340, 13, 400, SOFT);
  write(c.course, L, 374, 25, 700, INK, 600);
  write("by passing the test at the end of every level.", L, 398, 13, 400, SOFT);

  const foot = 502, box = 76, qx = W - 74 - box, qy = foot - box + 8;
  shapes.push({ d: rect(L, 446, qx - L - 34, 0.8), fill: PALE });
  const fact = (label: string, value: string, x: number) => { write(label, x, foot - 26, 11, 400, SOFT); write(value, x, foot - 6, 15, 500, real ? INK : MID, 210); };
  fact("Completed on", real?.date ?? (c.name ? "On your download" : "The day you finish"), L); fact("Certificate number", real?.number ?? (c.name ? "On your download" : "Given when you finish"), L + 220);
  if (real) {
    const cell = box / real.qr.size; let d = "";
    for (let y = 0; y < real.qr.size; y++) for (let x = 0; x < real.qr.size; x++) if (real.qr.on[y * real.qr.size + x]) { let e = x + 1; while (e < real.qr.size && real.qr.on[y * real.qr.size + e]) e++; d += rect(qx + x * cell, qy + y * cell, (e - x) * cell, cell); x = e; }
    shapes.push({ d, fill: INK });
    const end = write(`Check this certificate at ${real.url.replace(/^https?:\/\//, "").replace(/\?.*$/, "")}`, L, foot + 20, 11, 400, SOFT);
    links.push({ x: qx, y: qy, width: box, height: box, url: real.url }, { x: L, y: foot + 6, width: end - L, height: 20, url: real.url });
  } else shapes.push({ d: rect(qx, qy, box, box), line: PALE, thick: 0.8 });
  return { shapes, words, links };
}

const svgOf = (s: Shape) => `<path d="${s.d}" fill="${s.fill ?? "none"}"${s.line ? ` stroke="${s.line}" stroke-width="${s.thick}"` : ""}/>`;
/** Only for the preview: the word "Preview" lies over the whole page, across the name and the course too, and is part of the picture itself. */
export function previewSvg(c: Sample): string {
  const { shapes } = draw({ name: c.name, course: c.course }), k = 46 / letters.em; let mark = "";
  for (let row = 0; row < 9; row++) for (let col = -1; col < 6; col++) { let x = col * 200 + (row % 2) * 100; for (const [i, l] of [..."Preview"].entries()) { mark += place(GLYPHS[700]![l]![1], x, row * 84 - 40, k, -1); x += advance("Preview", i, 700) * k; } }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${PAGE.width}" height="${PAGE.height}" viewBox="0 0 ${PAGE.width} ${PAGE.height}">${shapes.map(svgOf).join("")}<g transform="rotate(-18 421 297)"><path d="${mark}" fill="${DEEP}" fill-opacity="0.13"/></g></svg>`;
}

const rgb = (hex: string) => [1, 3, 5].map((i) => n(parseInt(hex.slice(i, i + 2), 16) / 255)).join(" ");
const safe = (s: string) => s.replace(/[\\()]/g, "\\$&").replace(/[^\x20-\x7e]/g, "");
/** PDF knows no curves with one handle, so those get two that draw the same line. Its y axis starts at the bottom. */
function ops(d: string) {
  const H = PAGE.height; let x = 0, y = 0, out = "";
  for (const [, c, v] of d.matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const p = (v!.match(/-?[\d.]+/g) ?? []).map(Number), at = (a: number, b: number) => `${n(a)} ${n(H - b)} `;
    if (c === "Z") { out += "h\n"; continue; }
    // One command may carry several points in a row.
    const step = c === "Q" ? 4 : c === "C" ? 6 : 2;
    for (let i = 0; i < p.length; i += step) {
      const q = p.slice(i, i + step), [ex, ey] = q.slice(-2) as [number, number];
      if (c === "Q") out += `${at(x + ((q[0]! - x) * 2) / 3, y + ((q[1]! - y) * 2) / 3)}${at(ex + ((q[0]! - ex) * 2) / 3, ey + ((q[1]! - ey) * 2) / 3)}${at(ex, ey)}c\n`;
      else if (c === "C") out += `${at(q[0]!, q[1]!)}${at(q[2]!, q[3]!)}${at(ex, ey)}c\n`;
      else out += `${at(ex, ey)}${c === "M" && i === 0 ? "m" : "l"}\n`;
      x = ex; y = ey;
    }
  }
  return out;
}
/** Widths of Helvetica aren't needed for words nobody sees: each line is stretched to be as long as the drawn one. */
const unseen = (w: Words) => `BT 3 Tr /F1 ${n(w.size)} Tf ${n((w.width / Math.max(1, w.text.length * w.size * 0.5)) * 100)} Tz ${n(w.x)} ${n(PAGE.height - w.y)} Td (${safe(w.text)}) Tj ET\n`;

/** One page, one stream of shapes. Small enough to write by hand, so no PDF library has to be kept up to date. */
export function toPdf(c: Real): Buffer {
  const { shapes, words, links } = draw(c), H = PAGE.height;
  const body = deflateSync(Buffer.from(shapes.map((s) => `${s.fill ? `${rgb(s.fill)} rg\n` : ""}${s.line ? `${rgb(s.line)} RG ${s.thick} w\n` : ""}${ops(s.d)}${s.fill ? "f" : "S"}\n`).join("") + words.map(unseen).join(""), "latin1"));
  const objects: (string | Buffer)[] = [
    `<< /Type /Catalog /Pages 2 0 R /Lang (en-IN) /ViewerPreferences << /DisplayDocTitle true >> >>`,
    `<< /Type /Pages /Kids [3 0 R] /Count 1 >>`,
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${H}] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> /Annots [${links.map((_, i) => `${7 + i} 0 R`).join(" ")}] >>`,
    Buffer.concat([Buffer.from(`<< /Length ${body.length} /Filter /FlateDecode >>\nstream\n`), body, Buffer.from("\nendstream")]),
    `<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>`,
    `<< /Title (${safe(`Certificate of completion, ${plain(c.course)}, ${plain(c.name)}`)}) /Author (CodeCitadel by The Prime Step) /Creator (CodeCitadel) >>`,
    ...links.map((l) => `<< /Type /Annot /Subtype /Link /Border [0 0 0] /Rect [${n(l.x)} ${n(H - l.y - l.height)} ${n(l.x + l.width)} ${n(H - l.y)}] /Contents (Check this certificate) /A << /S /URI /URI (${safe(l.url)}) >> >>`),
  ];
  const parts: Buffer[] = [Buffer.from("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n", "latin1")], places: number[] = []; let size = parts[0]!.length;
  const add = (b: Buffer) => { parts.push(b); size += b.length; };
  objects.forEach((o, i) => { places.push(size); add(Buffer.concat([Buffer.from(`${i + 1} 0 obj\n`), Buffer.from(o), Buffer.from("\nendobj\n")])); });
  const table = size; add(Buffer.from(`xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${places.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${table}\n%%EOF\n`));
  return Buffer.concat(parts);
}
