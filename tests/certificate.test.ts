import { inflateSync } from "node:zlib";
import { expect, test } from "vitest";
import { canWrite, previewSvg, toPdf, widthOf } from "@/lib/certificate/draw";
import { PATHS } from "@/lib/path";
import { LEVEL_PASS, levelKey } from "@/lib/path/rules";
import { certificateKey, finishedOn } from "@/server/certificates";

const at = new Date("2026-12-01T08:00:00Z"), later = new Date("2026-12-20T08:00:00Z");
const real = { name: "Tanvi Verma", course: "Networking", date: "1 December 2026", number: "CC-2026-1A2B3C4D", url: "https://example.com/verify?id=CC-2026-1A2B3C4D", qr: { size: 2, on: [1, 0, 0, 1] } };

test("a course is finished only when the test of every level is passed", () => {
  for (const p of PATHS) {
    const all = Object.fromEntries(p.levels.map((_, i) => [levelKey(i), LEVEL_PASS])), j = (done: Record<string, number>, finishedAt: Date | null = null) => ({ done, at, finishedAt });
    expect(finishedOn(p, j(all)), p.id).toEqual(at);
    for (const k of Object.keys(all)) { expect(finishedOn(p, j({ ...all, [k]: LEVEL_PASS - 0.01 })), `${p.id} ${k}`).toBeNull(); const { [k]: _, ...rest } = all; expect(finishedOn(p, j(rest))).toBeNull(); }
    // Every chapter without a level's test is not enough.
    expect(finishedOn(p, j(Object.fromEntries(p.levels.flatMap((l) => l.chapters.map((c) => [c.slug, 1])))))).toBeNull();
    expect(finishedOn(p, { done: {}, at: null, finishedAt: null })).toBeNull();
    // The kept day wins over the last test, and stays when a level is added later.
    expect(finishedOn(p, { done: {}, at: later, finishedAt: at })).toEqual(at);
  }
});
test("nobody shares a certificate's id with another person or course", () => {
  const ids = ["a", "b"].flatMap((u) => PATHS.map((p) => certificateKey(u, p.id))); expect(new Set(ids).size).toBe(ids.length); for (const id of ids) expect(id).toMatch(/^[a-f\d]{24}$/);
});
test("every course name can be written, and a name in another script is noticed", () => {
  for (const p of PATHS) expect(canWrite(p.name), p.name).toBe(true);
  expect([canWrite("José D'Souza"), canWrite("तन्वी वर्मा"), canWrite(" "), canWrite("Asha 🙂")]).toEqual([true, false, false, false]);
  expect(widthOf("Tanvi", 40, 700)).toBeGreaterThan(widthOf("Tanvi", 40, 400));
});
test("the PDF is one sound page that says what the register says", () => {
  const pdf = toPdf(real), s = pdf.toString("latin1"); expect(s.startsWith("%PDF-1.4")).toBe(true); expect(s.trimEnd().endsWith("%%EOF")).toBe(true);
  const table = Number(/startxref\n(\d+)/.exec(s)![1]); expect(s.slice(table, table + 4)).toBe("xref");
  [...s.slice(table).matchAll(/^(\d{10}) 00000 n/gm)].forEach((m, i) => expect(s.slice(Number(m[1])).startsWith(`${i + 1} 0 obj`)).toBe(true));
  const from = s.indexOf("stream\n") + 7, body = inflateSync(pdf.subarray(from, from + Number(/\/Length (\d+)/.exec(s)![1]))).toString("latin1");
  for (const w of ["CodeCitadel", "by The Prime Step, Indore", real.name, real.course, real.date, real.number]) expect(body).toContain(`(${w}) Tj`);
  expect(body).not.toContain("NaN"); expect(s.split(`/URI (${real.url})`).length).toBe(3); // the code and the line of words expect(pdf.length).toBeLessThan(400_000);
});
test("a name can't break out of the PDF's text", () => {
  const s = toPdf({ ...real, name: "Asha) /JS (x\\" }).toString("latin1"); expect(s).toContain("Asha\\) /JS \\(x\\\\"); expect(s).not.toContain("Asha) /JS");
});
test("the preview is always marked and leaves the number, the day and the code out", () => {
  const svg = previewSvg({ ...real } as never); expect(svg).toContain("fill-opacity"); expect(svg).not.toContain("<text");
  // The same picture comes out whatever else is passed in, so none of it can be inside.
  expect(svg).toBe(previewSvg({ name: real.name, course: real.course }));
});
