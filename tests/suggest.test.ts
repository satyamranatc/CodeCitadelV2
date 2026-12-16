import { describe, expect, it } from "vitest";
import { colorLines } from "@/lib/code-color";
import { READY, suggest, type SuggestData } from "@/lib/suggest";

/** The bar is where the cursor stands. */
const ask = (lang: "python" | "mysql", text: string, data?: SuggestData, all?: boolean) => suggest(lang, text.replace("|", ""), text.indexOf("|"), data, all)?.items.map((i) => i.label) ?? [];
const file: SuggestData = { columns: ["name", "python", "attendance"], names: [["df", "students.csv"], ...READY], beside: "best = df.head()" };
const school: SuggestData = { tables: [{ name: "students", columns: [{ name: "id" }, { name: "city" }] }, { name: "payments", columns: [{ name: "amount" }, { name: "student_id" }] }] };

describe("suggestions in Python", () => {
  it("knows what belongs to pandas, NumPy, a chart, text and a table", () => {
    expect(ask("python", "pd.re|", file)[0]).toBe("read_csv()");
    expect(ask("python", "np.ar|", file)).toContain("array()");
    expect(ask("python", "plt.ti|", file)).toContain("title()");
    expect(ask("python", "df['name'].str.st|", file)).toContain("strip()");
    expect(ask("python", "df.|", file).slice(0, 3)).toEqual(["head()", "tail()", "shape"]);
    expect(ask("python", "df.groupby('name').me|", file)).toContain("mean()");
  });
  it("offers column names inside quotes, also ones made in the code, and nothing in ordinary text", () => {
    expect(ask("python", "df['|']", file)).toEqual(["name", "python", "attendance"]);
    expect(ask("python", "df[['name', 'at|']]", file)).toEqual(["attendance"]);
    expect(ask("python", "df.sort_values('py|')", file)).toEqual(["python"]);
    expect(ask("python", "df['total'] = 1\ndf['to|']", file)).toEqual(["total"]);
    expect(ask("python", "print('na|')", file)).toEqual([]);
    expect(ask("python", "# df.he|", file)).toEqual([]);
  });
  it("offers names from this cell and the others, but leaves a new name alone", () => {
    expect(ask("python", "be|", file)).toContain("best");
    expect(ask("python", "marks = 5\nprint(ma|)", file)).toContain("marks");
    expect(ask("python", "for na|", file)).toEqual([]);
  });
  it("says nothing once the word is finished, in a number, or in the middle of a word", () => {
    expect(ask("python", "df.head|", file)).toEqual([]);
    expect(ask("python", "3.|", file)).toEqual([]);
    expect(ask("python", "pri|nt", file)).toEqual([]);
    expect(ask("python", "|", file)).toEqual([]);
    expect(ask("python", "|", file, true).length).toBeGreaterThan(10);
  });
});
describe("suggestions in SQL", () => {
  it("offers words, tables after FROM, and columns", () => {
    expect(ask("mysql", "sel|", school)[0]).toBe("SELECT");
    expect(ask("mysql", "SELECT * FROM |", school)).toEqual(["students", "payments"]);
    expect(ask("mysql", "SELECT ci| FROM students", school)).toContain("city");
    expect(ask("mysql", "select * from students gr|", school)).toContain("GROUP BY");
  });
  it("follows a table's short name and a table made just now", () => {
    expect(ask("mysql", "SELECT p.| FROM payments p", school)).toEqual(["amount", "student_id"]);
    expect(ask("mysql", "CREATE TABLE books (id INT, title VARCHAR(50));\nSELECT books.ti|", school)).toEqual(["title"]);
  });
  it("stays out of text, notes and new names", () => {
    expect(ask("mysql", "WHERE city = 'In|'", school)).toEqual([]);
    expect(ask("mysql", "-- sel|", school)).toEqual([]);
    expect(ask("mysql", "CREATE TABLE st|", school)).toEqual([]);
  });
});
it("colours what is being called, and never changes the code", () => {
  const line = colorLines("answer = df.head(3)", "python")[0]!;
  expect(line.find(([, t]) => t === "head")?.[0]).toBe("call");
  expect(line.map(([, t]) => t).join("")).toBe("answer = df.head(3)");
});
