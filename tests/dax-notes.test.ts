import { describe, expect, it } from "vitest";
import { colorLines } from "@/lib/code-color";
import { type Filter, money, type Order, passes, SALES } from "@/lib/dax-shop";
import body from "@/lib/notes-body/power-bi-dax.json";
import type { Block } from "@/lib/notes-types";

/** DAX can't run here, so the tables in the notes are worked out again from the twelve orders. */
const sum = (o: Order[], k: "Amount" | "Cost" | "Qty" = "Amount") => o.reduce((n, x) => n + x[k], 0);
const pct = (n: number, d = 1) => `${(n * 100).toFixed(d)}%`;
const MEASURE: Record<string, (now: Order[], before: Order[]) => string> = {
  "Total Sales": (o) => money(sum(o)), "Total Cost": (o) => money(sum(o, "Cost")), Profit: (o) => money(sum(o) - sum(o, "Cost")), "Profit %": (o) => pct(1 - sum(o, "Cost") / sum(o)), "Total Qty": (o) => money(sum(o, "Qty")),
  Orders: (o) => String(o.length), "Products Sold": (o) => String(new Set(o.map((x) => x.Product)).size), "Average Order": (o) => (sum(o) / o.length).toFixed(2), "Biggest Order": (o) => String(Math.max(...o.map((x) => x.Amount))),
  Drinks: (o) => money(sum(o.filter((x) => x.Category === "Drinks"))), Snacks: (o) => money(sum(o.filter((x) => x.Category === "Snacks"))), Total: (o) => money(sum(o)), "Drinks Sales": (o) => money(sum(o.filter((x) => x.Category === "Drinks"))), "% of Total": (o) => pct(sum(o) / 4000, 0),
  "Sales LY": (_, b) => money(sum(b)), Growth: (o, b) => money(sum(o) - sum(b)), "Growth %": (o, b) => pct(sum(o) / sum(b) - 1, 0),
};
const KEYS = ["Product", "Category", "Shop", "City", "Month"] as const;
const blocks = Object.entries(body.chapters as unknown as Record<string, Block[]>).flatMap(([c, bs]) => bs.map((b) => [c, b] as const));

describe("the numbers in the DAX notes", () => {
  it("match the twelve orders, in every table that names its rows", () => {
    let checked = 0;
    for (const [chapter, b] of blocks) if (b.t === "art" && b.name === "matrix") {
      const { slicer = [], head, rows, total } = b.data as { slicer?: Filter[]; head: string[]; rows: string[][]; total?: string[] };
      for (const r of total ? [...rows, total] : rows) {
        const name = r[0]!.split(": ").at(-1)!, key = KEYS.find((k) => SALES.some((o) => o[k] === name)); if (!key && name !== "Total") continue;
        const own = slicer.concat(key ? [[key, name]] : []), now = SALES.filter((o) => passes(o, own)), before = SALES.filter((o) => passes(o, own.map(([c, v]) => (c === "Year" ? [c, String(Number(v) - 1)] : [c, v]))));
        head.forEach((h, i) => { const m = MEASURE[h]; if (!i || !m) return; checked++; const was = m(now, before); expect(r[i] || "0", `${chapter}, ${r[0]}, ${h}`).toBe(was); });
      }
    }
    expect(checked).toBeGreaterThan(120);
  });
  it("match in the drawings of CALCULATE", () => { for (const [chapter, b] of blocks) if (b.t === "art" && b.name === "calc") { const d = b.data as { to: [string, string][]; result: string }; expect(money(sum(SALES.filter((o) => passes(o, d.to.map(([c, v]) => [c, v]))))), chapter).toBe(d.result); } });
  it("have their own colours for columns, functions and VAR", () => {
    const [line = []] = colorLines('VAR X = CALCULATE ( [Total Sales], \'Shop List\'[City] = "Indore" )', "dax-measure"), kind = (t: string) => line.find(([, x]) => x === t)?.[0];
    expect([kind("VAR"), kind("CALCULATE"), kind("[Total Sales]"), kind("'Shop List'[City]"), kind('"Indore"')]).toEqual(["word", "call", "text", "text", "number"]);
  });
});
