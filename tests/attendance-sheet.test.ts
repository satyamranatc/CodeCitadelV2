import { crc32, inflateRawSync } from "node:zlib";
import { expect, test } from "vitest";
import { addMonths, bySheetOrder, csvRows, daysOf, isMonth, lastDay, monthName, share, sheetClass, sheetTime, usualStart } from "@/lib/attendance-sheet";
import { attendanceWorkbook } from "@/lib/attendance-xlsx";
import { columnName } from "@/lib/xlsx";

/** Opens a zip the way Excel does: every file in it must unpack to its stated size and checksum. */
function unzip(b: Buffer) {
  const files: Record<string, string> = {}; let at = 0;
  while (b.readUInt32LE(at) === 0x04034b50) {
    const crc = b.readUInt32LE(at + 14), packed = b.readUInt32LE(at + 18), size = b.readUInt32LE(at + 22), n = b.readUInt16LE(at + 26), name = b.toString("utf8", at + 30, at + 30 + n), raw = inflateRawSync(b.subarray(at + 30 + n, at + 30 + n + packed));
    expect([raw.length, crc32(raw)]).toEqual([size, crc]); files[name] = raw.toString("utf8"); at += 30 + n + packed;
  }
  expect(b.readUInt32LE(at)).toBe(0x02014b50); expect(b.readUInt32LE(b.length - 6)).toBe(at);
  return files;
}
const people = [{ id: "1", name: "Asha", roll: "STU-1" }, { id: "2", name: '=HYPERLINK("x") & <Ravi>\u0007', roll: "" }];
const made = () => sheetClass({ id: "c", name: "Python", teacher: "Kavita", start: "18:30" }, "2026-02", people, [
  { day: "2026-02-02", held: true, marks: [{ student: "1", mark: "offline" }, { student: "2", mark: "absent" }] },
  { day: "2026-02-03", held: true, kind: "test", marks: [{ student: "1", mark: "online" }] },
  { day: "2026-02-04", held: false, marks: [] },
  { day: "2026-02-05", held: true, marks: [{ student: "1", mark: "off" }, { student: "2", mark: "late" }] },
]);

test("months are counted in the right days, also in February and over a new year", () => {
  expect([lastDay("2026-02"), lastDay("2028-02"), addMonths("2026-12", 1), addMonths("2026-01", -1), monthName("2026-12")]).toEqual(["2026-02-28", "2028-02-29", "2027-01", "2025-12", "December 2026"]);
  expect(daysOf("2026-02")).toHaveLength(28); expect(["2026-12", "2026-13", "2026-1", "", null, "2026-12-01"].map(isMonth)).toEqual([true, false, false, false, false, false]);
  expect([sheetTime("18:30"), sheetTime("00:15"), sheetTime("")]).toEqual(["06:30 PM", "12:15 AM", "Time not set"]);
  expect(usualStart([{ start: "18:30" }, { start: "09:00" }, { start: "18:30" }])).toBe("18:30"); expect(usualStart()).toBe("");
  expect([{ start: "", name: "A" }, { start: "18:30", name: "B" }, { start: "09:00", name: "C" }].sort(bySheetOrder).map((x) => x.name)).toEqual(["C", "B", "A"]);
});

test("someone without a mark is not absent, and Off counts for nobody", () => {
  const c = made();
  expect(c.students.map((s) => s.row.slice(0, 6))).toEqual([" po f ", " a- p "]); expect(c.days.slice(0, 6)).toBe(" ctnc ");
  expect(c.students.map((s) => [s.came, s.of, share(s)])).toEqual([[2, 2, 100], [1, 2, 50]]);
  expect([c.came.slice(1, 5), c.of.slice(1, 5)]).toEqual([[1, 1, 0, 1], [2, 1, 0, 1]]);
  expect(csvRows({ month: "2026-02", classes: [c] })[1]).toMatchObject({ Class: "Python", Time: "06:30 PM", Teacher: "Kavita", "2026-02-02": "Absent", "2026-02-03": "Not marked", "2026-02-04": "", "2026-02-05": "Offline", Came: 1, Classes: 2, "Attendance %": 50 });
});

test("the Excel file is whole, keeps names as text and gives each month its own tab", () => {
  const files = unzip(attendanceWorkbook([{ month: "2026-02", classes: [made()] }, { month: "2026-01", classes: [] }])), one = files["xl/worksheets/sheet1.xml"]!;
  expect(Object.keys(files)).toEqual(["[Content_Types].xml", "_rels/.rels", "xl/workbook.xml", "xl/_rels/workbook.xml.rels", "xl/styles.xml", "xl/worksheets/sheet1.xml", "xl/worksheets/sheet2.xml"]);
  expect(files["xl/workbook.xml"]).toContain('<sheet name="February 2026" sheetId="1"'); expect(files["xl/workbook.xml"]).toContain("January 2026");
  expect(one).toContain("=HYPERLINK(&quot;x&quot;) &amp; &lt;Ravi&gt;</t>"); expect(one).not.toContain("<f>");
  const at = (ref: string) => one.match(new RegExp(`<c r="${ref}"[^>]*>(?:<is><t[^>]*>|<v>)([^<]*)`))?.[1];
  // Rows: dates, weekdays, the class, then its students. The first day is column D.
  expect([at("A1"), at("E1"), at("E2"), at("A3"), at("B3"), at("C3"), at("E3"), at("F3"), at("G3")]).toEqual(["Name", "02/02/2026", "Mon", "Python", "06:30 PM", "Kavita", "1/2", "Test 1/1", "No class"]);
  expect([at("A4"), at("D4"), at("E4"), at("F4"), at("H4"), at("E5"), at("F5"), at("AF4"), at("AG4"), at("AH5")]).toEqual(["Asha", "Sunday", "P (Offline)", "P (Online)", "OFF", "A", "-", "2", "2", "0.5"]);
  // A style that isn't there would make Excel repair the file.
  const styles = Number(files["xl/styles.xml"]!.match(/<cellXfs count="(\d+)"/)![1]); expect(Math.max(...[...one.matchAll(/ s="(\d+)"/g)].map((m) => Number(m[1])))).toBeLessThan(styles);
  expect(columnName(0) + columnName(25) + columnName(26) + columnName(702)).toBe("AZAAAAA");
});
