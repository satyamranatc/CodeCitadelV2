"use client";
import Papa from "papaparse";
import { Button } from "./ui";
export function CsvButton({ rows, name }: { rows: Record<string, string | number>[]; name: string }) {
  return <Button variant="secondary" onClick={() => {
    // Spreadsheets run cells that start with = + - @ as formulas. A leading quote keeps a student's name as text.
    const url = URL.createObjectURL(new Blob(["﻿" + Papa.unparse(rows, { escapeFormulae: true })], { type: "text/csv" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `${name.replace(/[^\w-]+/g, "-").toLowerCase()}.csv` }); a.click(); URL.revokeObjectURL(url);
  }}>Download CSV</Button>;
}
