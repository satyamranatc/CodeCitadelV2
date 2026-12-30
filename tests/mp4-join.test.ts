import { describe, expect, it } from "vitest";
import { boxAt, Differs, Joiner, scan, secondsOf } from "@/lib/mp4-join";

/* Small copies of the boxes Chrome writes: a picture track with 30,000 ticks a second and a sound track with 48,000. */
const bytes = (...n: number[]) => new Uint8Array(n), u32 = (n: number) => bytes(n >>> 24, (n >>> 16) & 255, (n >>> 8) & 255, n & 255), u64 = (n: number) => glue(u32(Math.floor(n / 2 ** 32)), u32(n >>> 0));
function glue(...all: Uint8Array[]) { const out = new Uint8Array(all.reduce((n, b) => n + b.length, 0)); let at = 0; for (const b of all) { out.set(b, at); at += b.length; } return out; }
const box = (type: string, ...inner: Uint8Array[]) => { const body = glue(...inner); return glue(u32(body.length + 8), new TextEncoder().encode(type), body); };
const trak = (id: number, kind: string, scale: number, setup: number) => box("trak", box("tkhd", bytes(1, 0, 0, 7), u64(0), u64(0), u32(id), u32(0)), box("mdia", box("mdhd", bytes(1, 0, 0, 0), u64(0), u64(0), u32(scale), u64(4013)), box("hdlr", u32(0), u32(0), new TextEncoder().encode(kind), u32(0)), box("minf", box("stbl", box("stsd", u32(0), u32(1), bytes(setup, setup, setup))))));
const start = (setup = 7) => glue(box("ftyp", new TextEncoder().encode("isom")), box("moov", box("mvhd", u32(0)), trak(1, "vide", 30_000, setup), trak(2, "soun", 48_000, 9), box("mvex", box("trex", u32(0), u32(1), u32(1), u32(0), u32(0), u32(0)), box("trex", u32(0), u32(2), u32(1), u32(1024), u32(0), u32(0)))));
/** Pictures say how long each lasts. Sound leaves that to the default in this one, so both ways are read. */
const traf = (id: number, from: number, lasts: number[], own = true, base = 0x020000) => box("traf", box("tfhd", u32(base), u32(id), ...(base & 1 ? [u64(0)] : [])), box("tfdt", bytes(1, 0, 0, 0), u64(from)), own ? box("trun", u32(0x000305), u32(lasts.length), u32(0), u32(0), ...lasts.flatMap((n) => [u32(n), u32(10)])) : box("trun", u32(0x000201), u32(lasts.length), u32(0), ...lasts.map(() => u32(5))));
const piece = (seq: number, video: number, audio: number, fill = seq) => glue(box("moof", box("mfhd", u32(0), u32(seq)), traf(1, video, [2000, 2000, 2000]), traf(2, audio, [1024, 1024], false)), box("mdat", bytes(fill, fill, fill, fill)));
const look = (file: Uint8Array) => scan((at, n) => file.slice(at, at + n), file.length);
const types = (file: Uint8Array) => { const v = new DataView(file.buffer, file.byteOffset, file.byteLength), out: string[] = []; for (let at = 0; at < file.length;) { const b = boxAt(v, at)!; out.push(b.type); at += b.size; } return out; };

describe("one video out of two recordings", () => {
  const first = glue(start(), piece(1, 0, 0), piece(2, 6000, 2048));
  it("reads how far a recording has come", () => {
    const s = look(first)!;
    expect(s.keep).toBe(first.length); expect(s.last).toBe(2); expect([...s.ends]).toEqual([[1, 12_000], [2, 4096]]); expect(secondsOf(s)).toBeCloseTo(0.4);
  });
  it("cuts off what was half written when the page went away, wherever that was", () => {
    const whole = glue(start(), piece(1, 0, 0)), next = piece(2, 6000, 2048);
    for (let n = 0; n < next.length; n++) { const s = look(glue(whole, next.slice(0, n)))!; expect(s.keep).toBe(whole.length); expect(s.last).toBe(1); }
    expect(look(start().slice(0, 60))).toBeNull(); expect(look(new Uint8Array(0))).toBeNull();
  });
  it("moves the clock of the second one behind the first, and numbers on", () => {
    const j = new Joiner(look(first)!), out = glue(first, ...j.push(glue(start(), piece(1, 0, 0), piece(2, 6000, 2048)))), s = look(out)!;
    expect(types(out)).toEqual(["ftyp", "moov", "moof", "mdat", "moof", "mdat", "moof", "mdat", "moof", "mdat"]);
    // Both tracks start again at 0.4 seconds, the end of the longer one, so the voice stays with the picture.
    expect(s.last).toBe(4); expect(s.ends.get(1)).toBe(12_000 + 12_000); expect(s.ends.get(2)).toBe(19_200 + 4096); expect(s.keep).toBe(out.length);
  });
  it("gives the same file however the pieces are cut", () => {
    const more = glue(start(), piece(1, 0, 0), piece(2, 6000, 2048)), at = look(first)!, whole = glue(...new Joiner(at).push(more.slice()));
    for (const size of [1, 7, 33, 100, 10_000]) { const j = new Joiner(at), got: Uint8Array[] = []; for (let n = 0; n < more.length; n += size) got.push(...j.push(more.slice(n, n + size))); expect(glue(...got)).toEqual(whole); }
  });
  it("goes on a third and a fourth time", () => {
    let file = first; for (let n = 0; n < 2; n++) file = glue(file, ...new Joiner(look(file)!).push(glue(start(), piece(1, 0, 0))));
    const s = look(file)!; expect(s.last).toBe(4); expect(secondsOf(s)).toBeCloseTo(0.4 + 0.2 + 0.2);
  });
  it("refuses what would not play: another picture, or pieces that point to a place in their own file", () => {
    expect(() => new Joiner(look(first)!).push(start(8))).toThrow(Differs);
    expect(() => new Joiner(look(first)!).push(piece(1, 0, 0))).toThrow(Differs);
    const fixed = glue(start(), box("moof", box("mfhd", u32(0), u32(1)), traf(1, 0, [2000], true, 0x000001)));
    expect(() => new Joiner(look(first)!).push(fixed)).toThrow(Differs);
  });
});
