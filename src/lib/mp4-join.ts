/**
 * Puts a second recording behind a first one in the same MP4, without touching a picture or a sound. After a reload the browser starts
 * a new recording whose clock begins at zero. Only its clock and its numbering are moved on, so the class stays one video.
 *
 * What the browser writes is a chain of boxes: `ftyp` and `moov` once, which say what is inside, and then a `moof` (the times) and an
 * `mdat` (the pictures and sound) every few seconds. The second `ftyp` and `moov` are left out.
 */
interface Box { type: string; at: number; size: number; head: number }
const viewOf = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
/** The box that starts here, or null when too little of it is there to tell. */
export function boxAt(v: DataView, at: number): Box | null {
  if (v.byteLength < at + 8) return null;
  let size = v.getUint32(at), head = 8;
  if (size === 1) { if (v.byteLength < at + 16) return null; size = Number(v.getBigUint64(at + 8)); head = 16; }
  return { type: String.fromCharCode(v.getUint8(at + 4), v.getUint8(at + 5), v.getUint8(at + 6), v.getUint8(at + 7)), at, size, head };
}
function* inside(v: DataView, b: Box): Generator<Box> {
  const end = Math.min(b.at + b.size, v.byteLength);
  for (let at = b.at + b.head; at + 8 <= end;) { const next = boxAt(v, at); if (!next || next.size < next.head) return; yield next; at += next.size; }
}
/** The first box along a path of names. */
function find(v: DataView, b: Box, ...path: string[]): Box | undefined {
  let at: Box | undefined = b;
  for (const type of path) { at = at && [...inside(v, at)].find((x) => x.type === type); if (!at) return; }
  return at;
}

export interface Track { id: number; /** How many ticks of its clock make a second. */ scale: number; /** How long a picture or sound lasts when a box doesn't say. */ each: number; /** What a player needs to know before it can play this. Two recordings fit together only when it is the same. */ setup: string }
export function tracksOf(moov: Uint8Array): Track[] {
  const v = viewOf(moov), top = boxAt(v, 0); if (!top) return [];
  const each = new Map<number, number>();
  for (const x of find(v, top, "mvex") ? inside(v, find(v, top, "mvex")!) : []) if (x.type === "trex") each.set(v.getUint32(x.at + 12), v.getUint32(x.at + 20));
  return [...inside(v, top)].filter((x) => x.type === "trak").flatMap((trak) => {
    const tkhd = find(v, trak, "tkhd"), mdhd = find(v, trak, "mdia", "mdhd"), hdlr = find(v, trak, "mdia", "hdlr"), stsd = find(v, trak, "mdia", "minf", "stbl", "stsd");
    if (!tkhd || !mdhd || !hdlr || !stsd) return [];
    const id = v.getUint32(tkhd.at + (v.getUint8(tkhd.at + 8) === 1 ? 28 : 20)), scale = v.getUint32(mdhd.at + (v.getUint8(mdhd.at + 8) === 1 ? 28 : 20));
    return [{ id, scale, each: each.get(id) ?? 0, setup: `${v.getUint32(hdlr.at + 16)} ${scale} ${moov.subarray(stsd.at, stsd.at + stsd.size).join(" ")}` }];
  });
}
/** Where each track's clock stands after this piece. */
export function endsOf(moof: Uint8Array, tracks: Track[]): Map<number, number> {
  const v = viewOf(moof), top = boxAt(v, 0), ends = new Map<number, number>(); if (!top) return ends;
  for (const traf of inside(v, top)) {
    if (traf.type !== "traf") continue;
    const tfhd = find(v, traf, "tfhd"), tfdt = find(v, traf, "tfdt"); if (!tfhd || !tfdt) continue;
    const id = v.getUint32(tfhd.at + 12), flags = v.getUint32(tfhd.at + 8) & 0xffffff, own = tfhd.at + 16 + (flags & 1 ? 8 : 0) + (flags & 2 ? 4 : 0);
    const each = flags & 8 ? v.getUint32(own) : tracks.find((t) => t.id === id)?.each ?? 0;
    let now = v.getUint8(tfdt.at + 8) === 1 ? Number(v.getBigUint64(tfdt.at + 12)) : v.getUint32(tfdt.at + 12);
    for (const run of inside(v, traf)) {
      if (run.type !== "trun") continue;
      const has = v.getUint32(run.at + 8) & 0xffffff, count = v.getUint32(run.at + 12), step = [0x100, 0x200, 0x400, 0x800].reduce((n, f) => n + (has & f ? 4 : 0), 0), first = run.at + 16 + (has & 1 ? 4 : 0) + (has & 4 ? 4 : 0);
      if (!(has & 0x100)) now += each * count; else for (let i = 0; i < count; i++) now += v.getUint32(first + i * step);
    }
    ends.set(id, now);
  }
  return ends;
}

export interface Scan { /** Everything up to here is whole. What comes after was being written when the page went away. */ keep: number; tracks: Track[]; ends: Map<number, number>; last: number }
export const secondsOf = ({ tracks, ends }: Pick<Scan, "tracks" | "ends">) => Math.max(0, ...tracks.map((t) => (ends.get(t.id) ?? 0) / t.scale));
/** Walks through a recording from box to box. It reads only the small ones, so a class of two hours takes a moment. Null when its beginning isn't whole. */
export function scan(read: (at: number, length: number) => Uint8Array, size: number): Scan | null {
  let tracks: Track[] | null = null, keep = 0, last = 0, waiting: { ends: Map<number, number>; last: number } | null = null;
  const ends = new Map<number, number>();
  for (let at = 0; at + 8 <= size;) {
    const b = boxAt(viewOf(read(at, Math.min(16, size - at))), 0);
    if (!b || b.size < b.head || at + b.size > size) break;
    if (b.type === "moov") { tracks = tracksOf(read(at, b.size)); if (!tracks.length) return null; keep = at + b.size; }
    else if (b.type === "moof" && tracks) { const moof = read(at, b.size), v = viewOf(moof), mfhd = find(v, boxAt(v, 0)!, "mfhd"); waiting = { ends: endsOf(moof, tracks), last: mfhd ? v.getUint32(mfhd.at + 12) : last + 1 }; }
    // The times without their pictures are no use, so both count together.
    else if (b.type === "mdat" && waiting) { for (const [id, end] of waiting.ends) ends.set(id, end); last = waiting.last; waiting = null; keep = at + b.size; }
    at += b.size;
  }
  return tracks && { keep, tracks, ends, last };
}

/** The second recording was made in another way, for instance after an update of the browser. It can't be put behind the first one. */
export class Differs extends Error { override name = "Differs"; }
/** Takes the pieces of a new recording as the browser gives them, cut anywhere, and gives back whole boxes that go behind the first one. */
export class Joiner {
  private rest = new Uint8Array(0); private plus: Map<number, number> | null = null; private last: number;
  constructor(private was: Scan) { this.last = was.last; }
  push(piece: Uint8Array): Uint8Array[] {
    let all = piece; if (this.rest.length) { all = new Uint8Array(this.rest.length + piece.length); all.set(this.rest); all.set(piece, this.rest.length); }
    const v = viewOf(all), out: Uint8Array[] = []; let at = 0;
    for (;;) {
      const b = boxAt(v, at); if (!b || at + b.size > all.length) break;
      if (b.size < b.head) throw new Differs("A box without a length");
      const whole = all.subarray(at, at + b.size); at += b.size;
      if (b.type === "moov") this.fits(whole); else if (b.type === "moof") out.push(this.move(whole)); else if (b.type === "mdat") out.push(whole);
    }
    this.rest = all.slice(at); return out;
  }
  private fits(moov: Uint8Array) {
    const { tracks } = this.was, next = tracksOf(moov);
    if (next.length !== tracks.length || next.some((t) => tracks.find((x) => x.id === t.id)?.setup !== t.setup)) throw new Differs("Another kind of picture or sound");
    // Both start together, right after whichever was longer, so voice and picture stay together.
    const from = secondsOf(this.was); this.plus = new Map(tracks.map((t) => [t.id, Math.round(from * t.scale)]));
  }
  private move(moof: Uint8Array) {
    if (!this.plus) throw new Differs("Times before the description");
    const v = viewOf(moof), top = boxAt(v, 0)!, mfhd = find(v, top, "mfhd"); if (mfhd) v.setUint32(mfhd.at + 12, ++this.last);
    for (const traf of inside(v, top)) {
      if (traf.type !== "traf") continue;
      const tfhd = find(v, traf, "tfhd"), tfdt = find(v, traf, "tfdt"), plus = tfhd && this.plus.get(v.getUint32(tfhd.at + 12));
      // A piece that says where in the file its pictures are would point to the wrong place.
      if (!tfhd || !tfdt || plus === undefined || v.getUint32(tfhd.at + 8) & 1) throw new Differs("A piece that can’t be moved");
      if (v.getUint8(tfdt.at + 8) === 1) v.setBigUint64(tfdt.at + 12, v.getBigUint64(tfdt.at + 12) + BigInt(plus));
      else { const to = v.getUint32(tfdt.at + 12) + plus; if (to > 0xffffffff) throw new Differs("The clock is full"); v.setUint32(tfdt.at + 12, to); }
    }
    return moof;
  }
}
