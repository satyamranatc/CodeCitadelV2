import { crc32, deflateRawSync } from "node:zlib";

/**
 * Writes a real Excel file with colours, frozen rows and column widths, and nothing else. An .xlsx file is a zip of small XML files,
 * and this is all of them. Text is always written as text, so a name that starts with "=" can never run as a formula.
 */
export interface Look { bg?: string; color?: string; bold?: boolean; size?: number; left?: boolean; /** A thin line below and to the right. */ line?: boolean; percent?: boolean }
export interface Cell { v?: string | number | null; look?: Look }
export interface Tab { name: string; widths: number[]; rows: { height?: number; cells: Cell[] }[]; frozen: { rows: number; cols: number } }

// Control characters are not allowed in XML at all, and one in a name would make Excel call the whole file broken.
const esc = (s: string) => s.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const HEAD = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n', MAIN = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", REL = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PACK = "http://schemas.openxmlformats.org/package/2006";
export function columnName(i: number) { let n = i + 1, s = ""; while (n) { s = String.fromCharCode(65 + ((n - 1) % 26)) + s; n = Math.floor((n - 1) / 26); } return s; }

/** Keeps each different thing once and gives its number. */
function shelf(first: string[]) {
  const at = new Map(first.map((x, i) => [x, i]));
  return { put: (x: string) => { const i = at.get(x) ?? at.size; at.set(x, i); return i; }, all: () => [...at.keys()] };
}

export function workbook(tabs: Tab[]): Buffer {
  const fonts = shelf(['<font><sz val="10"/><name val="Arial"/></font>']), fills = shelf(['<fill><patternFill patternType="none"/></fill>', '<fill><patternFill patternType="gray125"/></fill>']), looks = shelf(['<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>']);
  const known = new Map<string, number>();
  const styleOf = (l: Look) => {
    const key = JSON.stringify(l), had = known.get(key); if (had !== undefined) return had;
    const font = fonts.put(`<font>${l.bold ? "<b/>" : ""}<sz val="${l.size ?? 10}"/><color rgb="FF${l.color ?? "12302F"}"/><name val="Arial"/></font>`), fill = l.bg ? fills.put(`<fill><patternFill patternType="solid"><fgColor rgb="FF${l.bg}"/><bgColor indexed="64"/></patternFill></fill>`) : 0;
    const n = looks.put(`<xf numFmtId="${l.percent ? 9 : 0}" fontId="${font}" fillId="${fill}" borderId="${l.line ? 1 : 0}" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="${l.left ? "left" : "center"}" vertical="center"${l.left ? ' indent="1"' : ""}/></xf>`);
    known.set(key, n); return n;
  };
  const cell = (c: Cell, at: string) => {
    const s = c.look ? ` s="${styleOf(c.look)}"` : "";
    if (c.v === undefined || c.v === null || c.v === "") return s ? `<c r="${at}"${s}/>` : "";
    return typeof c.v === "number" ? `<c r="${at}"${s}><v>${c.v}</v></c>` : `<c r="${at}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(c.v)}</t></is></c>`;
  };
  const sheets = tabs.map((t, i) => {
    const { rows, cols } = t.frozen, corner = `${columnName(cols)}${rows + 1}`;
    return `${HEAD}<worksheet xmlns="${MAIN}"><sheetViews><sheetView showGridLines="0"${i ? "" : ' tabSelected="1"'} workbookViewId="0"><pane${cols ? ` xSplit="${cols}"` : ""}${rows ? ` ySplit="${rows}"` : ""} topLeftCell="${corner}" activePane="bottomRight" state="frozen"/><selection pane="bottomRight" activeCell="${corner}" sqref="${corner}"/></sheetView></sheetViews><sheetFormatPr defaultRowHeight="18"/>`
      + `<cols>${t.widths.map((w, c) => `<col min="${c + 1}" max="${c + 1}" width="${w}" customWidth="1"/>`).join("")}</cols>`
      + `<sheetData>${t.rows.map((r, y) => `<row r="${y + 1}"${r.height ? ` ht="${r.height}" customHeight="1"` : ""}>${r.cells.map((c, x) => cell(c, `${columnName(x)}${y + 1}`)).join("")}</row>`).join("")}</sheetData>`
      + `<pageMargins left="0.4" right="0.4" top="0.5" bottom="0.5" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="landscape" fitToHeight="0"/></worksheet>`;
  });
  const edge = (side: string) => `<${side} style="thin"><color rgb="FFE2E8F0"/></${side}>`, list = (tag: string, items: string[]) => `<${tag} count="${items.length}">${items.join("")}</${tag}>`;
  // Excel allows 31 characters in a tab's name, some of them not at all, and no two alike.
  const used = new Set<string>(), names = tabs.map((t) => { const clean = t.name.replace(/[[\]:*?/\\']/g, " ").trim().slice(0, 28) || "Sheet"; let n = clean, i = 2; while (used.has(n.toLowerCase())) n = `${clean} ${i++}`; used.add(n.toLowerCase()); return n; });
  return zip([
    ["[Content_Types].xml", `${HEAD}<Types xmlns="${PACK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${HEAD}<Relationships xmlns="${PACK}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${HEAD}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets>${names.map((n, i) => `<sheet name="${esc(n)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${HEAD}<Relationships xmlns="${PACK}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${REL}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${REL}/styles" Target="styles.xml"/></Relationships>`],
    ["xl/styles.xml", `${HEAD}<styleSheet xmlns="${MAIN}">${list("fonts", fonts.all())}${list("fills", fills.all())}${list("borders", ["<border><left/><right/><top/><bottom/><diagonal/></border>", `<border><left/>${edge("right")}<top/>${edge("bottom")}<diagonal/></border>`])}<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>${list("cellXfs", looks.all())}<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ...sheets.map((x, i): [string, string] => [`xl/worksheets/sheet${i + 1}.xml`, x]),
  ]);
}

/** The smallest zip that every program opens: each file packed, then a list of where they are. */
function zip(files: [string, string][]): Buffer {
  const parts: Buffer[] = [], index: Buffer[] = []; let at = 0;
  for (const [name, text] of files) {
    const raw = Buffer.from(text, "utf8"), body = deflateRawSync(raw), path = Buffer.from(name, "utf8"), info = Buffer.alloc(26);
    // Version, flags (names are UTF-8), method, time, date (1 January 1980), checksum, and the two sizes.
    info.writeUInt16LE(20, 0); info.writeUInt16LE(0x0800, 2); info.writeUInt16LE(8, 4); info.writeUInt16LE(0, 6); info.writeUInt16LE(33, 8); info.writeUInt32LE(crc32(raw), 10); info.writeUInt32LE(body.length, 14); info.writeUInt32LE(raw.length, 18); info.writeUInt16LE(path.length, 22);
    parts.push(Buffer.from([0x50, 0x4b, 3, 4]), info, path, body);
    const rest = Buffer.alloc(14); rest.writeUInt32LE(at, 10);
    index.push(Buffer.from([0x50, 0x4b, 1, 2, 20, 0]), info, rest, path);
    at += 30 + path.length + body.length;
  }
  const list = Buffer.concat(index), end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(files.length, 8); end.writeUInt16LE(files.length, 10); end.writeUInt32LE(list.length, 12); end.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, list, end]);
}
