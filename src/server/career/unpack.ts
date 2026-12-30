import "server-only";
import { createInflate, inflateRawSync } from "node:zlib";
import { UserError } from "@/lib/action";

/**
 * A Word file is a zip and a PDF is full of zipped parts, so a small file can grow to gigabytes once it is opened. The sizes written
 * in the file can't be believed. So everything is opened here first, by us, and it stops at a limit. Word's is smaller, and
 * counts the tags too, because every tag takes about a kilobyte while it is read. A real resume has a few thousand.
 */
const MB = 1024 * 1024, WORD_MB = 5, TAGS = 200_000, PDF_MB = 120;
const tooBig = (what: string, how: string) => new UserError(`This ${what} is too large once opened. ${how}`);
const TOO_BIG_WORD = () => tooBig("Word file", "Save it as a PDF, and try that."), TOO_BIG_PDF = () => tooBig("PDF", "Export it again from Word or Google Docs."), BROKEN = () => new Error("not a zip we can read");

/** Gives back the same Word file with only its text parts, already unpacked. What is counted here is exactly what the reader gets, so there is nothing left to lie about. */
export function plainWord(bytes: Uint8Array, limit = WORD_MB * MB): Buffer {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), end = b.lastIndexOf(Buffer.from([0x50, 0x4b, 5, 6]));
  if (end < 0 || end + 22 > b.length) throw BROKEN();
  const files = b.readUInt16LE(end + 10), parts: { name: Buffer; data: Buffer }[] = []; let at = b.readUInt32LE(end + 16), left = limit, tags = 0;
  for (let i = 0; i < files; i++) {
    if (at + 46 > b.length || b.readUInt32LE(at) !== 0x02014b50) throw BROKEN();
    const flags = b.readUInt16LE(at + 8), way = b.readUInt16LE(at + 10), size = b.readUInt32LE(at + 20), n = b.readUInt16LE(at + 28), start = b.readUInt32LE(at + 42), name = b.subarray(at + 46, at + 46 + n);
    at += 46 + n + b.readUInt16LE(at + 30) + b.readUInt16LE(at + 32);
    if (!/\.(xml|rels)$/i.test(name.toString("latin1"))) continue; // pictures and fonts hold no words
    if (flags & 1 || start + 30 > b.length || b.readUInt32LE(start) !== 0x04034b50) throw BROKEN();
    const from = start + 30 + b.readUInt16LE(start + 26) + b.readUInt16LE(start + 28), raw = b.subarray(from, from + size); let data: Buffer;
    if (way === 0) data = raw;
    else if (way === 8) try { data = inflateRawSync(raw, { maxOutputLength: Math.max(1, left) }); } catch (err) { throw (err as { code?: string }).code === "ERR_BUFFER_TOO_LARGE" ? TOO_BIG_WORD() : err; }
    else throw BROKEN();
    if ((left -= data.length) < 0) throw TOO_BIG_WORD();
    for (let i = data.indexOf(60); i >= 0; i = data.indexOf(60, i + 1)) if (++tags > TAGS) throw TOO_BIG_WORD();
    parts.push({ name, data });
  }
  return zipOf(parts);
}
/** A zip whose parts aren't squeezed. The reader never looks at the checksum. */
function zipOf(parts: { name: Buffer; data: Buffer }[]) {
  const body: Buffer[] = [], list: Buffer[] = []; let at = 0;
  for (const { name, data } of parts) {
    const head = Buffer.alloc(30), row = Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50, 0); head.writeUInt16LE(20, 4); head.writeUInt32LE(data.length, 18); head.writeUInt32LE(data.length, 22); head.writeUInt16LE(name.length, 26);
    row.writeUInt32LE(0x02014b50, 0); row.writeUInt16LE(20, 4); row.writeUInt16LE(20, 6); row.writeUInt32LE(data.length, 20); row.writeUInt32LE(data.length, 24); row.writeUInt16LE(name.length, 28); row.writeUInt32LE(at, 42);
    body.push(head, name, data); list.push(row, name); at += 30 + name.length + data.length;
  }
  const dir = Buffer.concat(list), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(parts.length, 8); end.writeUInt16LE(parts.length, 10); end.writeUInt32LE(dir.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...body, dir, end]);
}

/** How large this becomes, without keeping it. What comes out before a mistake in the data counts as well. */
async function sizeOf(packed: Buffer, limit: number) {
  const out = createInflate(); let size = 0, first: Buffer | null = null;
  out.end(packed);
  try { for await (const chunk of out as AsyncIterable<Buffer>) { first ??= chunk; if ((size += chunk.length) > limit) break; } } catch { /* a PDF reader stops here as well */ } finally { out.destroy(); }
  return { size, first };
}
const zlibbed = (b: Buffer, i = 0) => (b[i]! & 0x0f) === 8 && ((b[i]! << 8) | b[i + 1]!) % 31 === 0;
/** Parts packed in a way we don't open here may be this large together. Real resumes have a few small ones at most. */
const RARE = 60 * 1024;
const UNZIPS = /Flate|Fl\b|LZW|RunLength|RL\b/g, OTHER = /LZW|RunLength|RL\b|ASCII|A85|AHx|Flate|Fl\b/;
/** Refuses a PDF that grows too large. It holds one part in memory at a time. */
export async function checkPdf(bytes: Uint8Array, limit = PDF_MB * MB) {
  const b = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength), locked = b.includes("/Encrypt"); let left = limit, rare = 0;
  for (let i = b.indexOf("stream"); i >= 0; i = b.indexOf("stream", i + 6)) {
    if (b.subarray(Math.max(0, i - 3), i).toString("latin1") === "end") continue;
    const from = i + 6 + (b[i + 6] === 13 ? 1 : 0) + (b[i + 6] === 10 || b[i + 7] === 10 ? 1 : 0), next = b.indexOf("endstream", from), data = b.subarray(from, next < 0 ? b.length : next);
    const about = b.subarray(Math.max(0, i - 4096), i).toString("latin1").split(/\bobj\b/).pop()!, how = /\/F(?:ilter)?\s*(\[[^\]]*\]|\/[^\s/<>[\]()]+|\d+\s+\d+\s+R)/.exec(about)?.[1] ?? "";
    // Packed twice, or with its name hidden. No program that writes resumes does that.
    if ((how.match(UNZIPS) ?? []).length > 1 || /#|\dR|\d\s+R/.test(how)) throw TOO_BIG_PDF();
    if (data.length < 2) continue;
    if (zlibbed(data)) {
      // Opened up to the end of the file, because the packed data itself may contain the word "endstream".
      const { size, first } = await sizeOf(b.subarray(from), left);
      if ((left -= size) < 0 || (size > RARE && first && first.length > 1 && zlibbed(first))) throw TOO_BIG_PDF();
    } else if (OTHER.test(how) && (rare += data.length) > RARE) throw locked ? new UserError("This PDF is protected. Save a copy without a password or limits, and try that.") : TOO_BIG_PDF();
  }
}

let last: Promise<unknown> = Promise.resolve();
/** One file at a time on each server, so ten large ones at once need no more memory than one. */
export function oneByOne<T>(work: () => Promise<T>): Promise<T> {
  const mine = last.then(work, work);
  last = mine.catch(() => {});
  return mine;
}
