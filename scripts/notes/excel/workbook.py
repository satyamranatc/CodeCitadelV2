"""Makes the sample workbooks of the Excel notes, with nothing but Python itself: `python3 scripts/notes/excel/workbook.py`.
practice.xlsx and shop-project.xlsx are what readers download. Every name and number in them is made up.
`workbook.py json` prints the same sheets for the build. `workbook.py check out.xlsx` makes a third one: every ```excel example of the chapters stands in it beside the answer the notes give. Open it in Excel, and the first sheet counts the wrong ones."""
import datetime as dt, glob, json, os, random, re, sys, zipfile
from xml.sax.saxutils import escape

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "../../../public/notes/excel")
GEN, RUPEE, PCT, DATE, HEAD, TEXT, BOLD = range(7)
STYLES = '''<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="2"><numFmt numFmtId="164" formatCode="&quot;₹&quot;#,##0"/><numFmt numFmtId="165" formatCode="dd\\-mmm\\-yyyy"/></numFmts><fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF217346"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="7"><xf/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="9" applyNumberFormat="1"/><xf numFmtId="165" applyNumberFormat="1"/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="49" applyNumberFormat="1"/><xf fontId="2" applyFont="1"/></cellXfs></styleSheet>'''
D = dt.date
serial = lambda d: (d - D(1899, 12, 30)).days
def col(n):
    s = ""
    while n: n, r = divmod(n - 1, 26); s = chr(65 + r) + s
    return s
class F:
    """A formula, and what it gives. `whole` is one that has to look at a range as a whole, such as FILTER with a condition."""
    def __init__(self, f, v=None, whole=False): self.f, self.v, self.whole = f, v, whole
class Sheet:
    def __init__(self, name, rows, widths=(), fmt=None, table=None, head=True): self.name, self.widths, self.table = name, widths, table; self.cells = {}; self.put(1, 1, rows, fmt or {}, head)
    def put(self, r0, c0, rows, fmt={}, head=False):
        for i, row in enumerate(rows):
            for j, v in enumerate(row):
                if v is None: continue
                s = HEAD if head and i == 0 else fmt.get(j, DATE if isinstance(v, D) else GEN)
                self.cells[(r0 + i, c0 + j)] = (v, s)
    def xml(self):
        out, rows = [], {}
        for (r, c), x in self.cells.items(): rows.setdefault(r, {})[c] = x
        for r in sorted(rows):
            out.append(f'<row r="{r}">')
            for c in sorted(rows[r]):
                v, s = rows[r][c]; at = f'r="{col(c)}{r}" s="{s}"'
                if isinstance(v, F):
                    k = "" if v.v is None or not isinstance(v.v, (str, bool)) else ' t="b"' if isinstance(v.v, bool) else ' t="str"'
                    val = "" if v.v is None else f"<v>{int(v.v) if isinstance(v.v, bool) else serial(v.v) if isinstance(v.v, D) else escape(str(v.v))}</v>"
                    out.append(f'<c {at}{k}><f{f' t="array" ref="{col(c)}{r}"' if v.whole else ""}>{escape(v.f)}</f>{val}</c>')
                elif v is None: out.append(f"<c {at}/>")
                elif isinstance(v, D): out.append(f"<c {at}><v>{serial(v)}</v></c>")
                elif isinstance(v, str): out.append(f'<c {at} t="inlineStr"><is><t xml:space="preserve">{escape(v)}</t></is></c>')
                else: out.append(f"<c {at}><v>{v}</v></c>")
            out.append("</row>")
        w = "".join(f'<col min="{i+1}" max="{i+1}" width="{x}" customWidth="1"/>' for i, x in enumerate(self.widths))
        return f'<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">{f"<cols>{w}</cols>" if w else ""}<sheetData>{"".join(out)}</sheetData>' + ('<tableParts count="1"><tablePart r:id="rId1"/></tableParts>' if self.table else "") + "</worksheet>"
def save(path, sheets):
    os.makedirs(os.path.dirname(os.path.abspath(path)), exist_ok=True)
    X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'; P = "application/vnd.openxmlformats-officedocument.spreadsheetml."; R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships"; K = "http://schemas.openxmlformats.org/package/2006/"
    files, types = {}, []
    for i, s in enumerate(sheets, 1):
        files[f"xl/worksheets/sheet{i}.xml"] = s.xml(); types.append((f"/xl/worksheets/sheet{i}.xml", "worksheet+xml"))
        if s.table:
            n = max(r for r, c in s.cells if c == 1); heads = [s.cells[(1, c)][0] for c in range(1, 60) if (1, c) in s.cells][: s.table[1]]; ref = f"A1:{col(len(heads))}{n}"
            files[f"xl/tables/table{i}.xml"] = f'{X}<table xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" id="{i}" name="{s.table[0]}" displayName="{s.table[0]}" ref="{ref}"><autoFilter ref="{ref}"/><tableColumns count="{len(heads)}">' + "".join(f'<tableColumn id="{j}" name="{escape(h)}"/>' for j, h in enumerate(heads, 1)) + '</tableColumns><tableStyleInfo name="TableStyleMedium7" showRowStripes="1"/></table>'
            files[f"xl/worksheets/_rels/sheet{i}.xml.rels"] = f'{X}<Relationships xmlns="{K}relationships"><Relationship Id="rId1" Type="{R}/table" Target="../tables/table{i}.xml"/></Relationships>'; types.append((f"/xl/tables/table{i}.xml", "table+xml"))
    n = len(sheets)
    files["xl/workbook.xml"] = f'{X}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="{R}"><sheets>' + "".join(f'<sheet name="{escape(s.name)}" sheetId="{i}" r:id="rId{i}"/>' for i, s in enumerate(sheets, 1)) + '</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>'
    files["xl/_rels/workbook.xml.rels"] = f'{X}<Relationships xmlns="{K}relationships">' + "".join(f'<Relationship Id="rId{i}" Type="{R}/worksheet" Target="worksheets/sheet{i}.xml"/>' for i in range(1, n + 1)) + f'<Relationship Id="rId{n+1}" Type="{R}/styles" Target="styles.xml"/></Relationships>'
    files["xl/styles.xml"] = STYLES; files["_rels/.rels"] = f'{X}<Relationships xmlns="{K}relationships"><Relationship Id="rId1" Type="{R}/officeDocument" Target="xl/workbook.xml"/></Relationships>'
    files["[Content_Types].xml"] = f'{X}<Types xmlns="{K}content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="{P}sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="{P}styles+xml"/>' + "".join(f'<Override PartName="{p}" ContentType="{P}{t}"/>' for p, t in types) + "</Types>"
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED) as z:
        for name in ["[Content_Types].xml"] + [f for f in files if f[0] != "["]: z.writestr(zipfile.ZipInfo(name, (2026, 1, 1, 0, 0, 0)), files[name].encode(), zipfile.ZIP_DEFLATED)

ITEMS = [["Code", "Item", "Category", "Price"], ["A101", "Atta", "Grocery", 240], ["A102", "Rice", "Grocery", 65], ["A103", "Dal", "Grocery", 140], ["B201", "Tea", "Drinks", 120], ["B202", "Coffee", "Drinks", 180], ["C301", "Soap", "Home", 35], ["C302", "Detergent", "Home", 110], ["C303", "Toothpaste", "Home", 95]]
MARKS = [["Asha", 78, 91, 84], ["Bilal", 45, 38, 52], ["Chetan", 66, 72, 59], ["Divya", 88, 95, 92], ["Esha", 31, 47, 40], ["Farhan", 73, None, 68], ["Gauri", 59, 64, 71], ["Harsh", 28, 30, 35], ["Isha", 82, 79, 90], ["Jatin", 54, 61, 49]]
def sales():
    r = random.Random(11); rows = []
    for i in range(60):
        d = D(2026, 1, 1) + dt.timedelta(days=i * 3 + r.randint(0, 2)); it = r.choice(ITEMS[1:]); area = r.choices(["Palasia", "Rajwada", "Vijay Nagar"], [3, 4, 5])[0]; q = r.randint(1, 9)
        rows.append([d, area, it[1], it[2], q, it[3], F(f"E{i+2}*F{i+2}", q * it[3])])
    return rows
MESSY = [["Name", "City", "Phone", "Amount", "Joined"], ["  asha verma", "Indore", "98260 11111", "1,200", "05-01-2026"], ["BILAL KHAN ", "indore", "9826022222", 850, D(2026, 1, 9)], ["Chetan  Joshi", "Indor", "98260-33333", "Rs 640", D(2026, 1, 14)], ["divya rao", "Bhopal", "9826044444", 1500, D(2026, 2, 2)], ["Divya Rao", "Bhopal", "9826044444", 1500, D(2026, 2, 2)], ["esha NAIR", "bhopal ", "9826055555", None, D(2026, 2, 11)], ["Farhan Ali", "Ujjain", "982606666", 720, D(2026, 2, 20)], ["gauri shah", "INDORE", "9826077777", 95000, D(2026, 3, 3)]]
def practice():
    exp = Sheet("Expenses", [["Item", "Amount", "Paid on"], ["Rent", 8000, D(2026, 1, 1)], ["Food", 4500, D(2026, 1, 5)], ["Travel", 1200, D(2026, 1, 12)], ["Phone", 299, D(2026, 1, 15)], ["Fun", 1000, D(2026, 1, 24)]], (16, 12, 14))
    bill = Sheet("Bill", [["Item", "Price", "Qty", "Total"], ["Atta", 240, 2], ["Rice", 65, 5], ["Dal", 140, 2], ["Tea", 120, 1], ["Soap", 35, 4]], (16, 10, 8, 11, 11, 12, 10)); bill.put(1, 7, [["Rate", 0.05]], {0: BOLD, 1: PCT})
    disc = Sheet("Discounts", [["Price", 0.05, 0.1, 0.2], [100], [250], [400], [1000]], (12, 10, 10, 10), head=False); disc.put(1, 2, [[0.05, 0.1, 0.2]], {0: PCT, 1: PCT, 2: PCT})
    marks = Sheet("Marks", [["Name", "Hindi", "Maths", "Science"]] + MARKS, (13, 9, 9, 9, 9, 11, 11))
    names = Sheet("Names", [["Raw name", "Code", "Email"], ["  asha   verma ", "IND-2026-014", "asha@shop.example"], ["BILAL KHAN", "BPL-2026-007", "bilal.k@mail.example"], ["divya rao", "IND-2025-112", "divya@shop.example"]], (20, 16, 24, 18, 18))
    dates = Sheet("Dates", [["Customer", "Bill date", "Days to pay"], ["Asha", D(2026, 1, 5), 30], ["Bilal", D(2026, 1, 31), 15], ["Divya", D(2026, 2, 14), 45]], (13, 14, 13, 14, 14))
    s = Sheet("Sales", [["Date", "Area", "Item", "Category", "Qty", "Price", "Amount"]] + sales(), (13, 13, 16, 12, 8, 9, 11), table=("Sales", 7))
    items = Sheet("Items", ITEMS, (10, 17, 12, 10), table=("Items", 4)); messy = Sheet("Messy", MESSY, (18, 12, 16, 12, 14))
    ads = Sheet("Ads", [["Month", "Ads", "Sales"]] + [[m, a, v] for m, a, v in zip("Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(), [2, 3, 5, 4, 6, 8, 7, 9, 8, 11, 12, 10], [31, 34, 45, 38, 47, 60, 52, 63, 61, 72, 80, 68])], (10, 10, 10))
    pay = Sheet("Salaries", [["Person", "Salary"]] + [[n, v] for n, v in zip("Asha Bilal Chetan Divya Esha Farhan Owner".split(), [18000, 19000, 20000, 20000, 21000, 22000, 160000])], (12, 12))
    loan = Sheet("Loan", [["Loan", 50000], ["Yearly interest", 0.12], ["Months", 24], ["Monthly payment", F("PMT(B2/12,B3,-B1)", round(50000 * 0.01 / (1 - 1.01 ** -24), 6))]], (18, 13), head=False); loan.cells[(2, 2)] = (0.12, PCT); loan.cells[(1, 2)] = (50000, RUPEE)
    return [exp, bill, disc, marks, names, dates, s, items, messy, ads, pay, loan]

# The project: three branches of one stationery shop. Vijay Nagar sells the most and keeps the least, because of its big discounts.
GOODS = [("Notebook", "Paper", 60, 38), ("Register", "Paper", 120, 78), ("Pen pack", "Writing", 50, 28), ("Geometry box", "Writing", 150, 98), ("School bag", "Bags", 900, 640), ("Lunch box", "Bags", 250, 165)]
def orders():
    r = random.Random(5); rows = []
    for i in range(300):
        b = r.choices(["Palasia", "Rajwada", "Vijay Nagar"], [28, 30, 42])[0]; g = r.choices(GOODS, [30, 18, 24, 12, 8, 10])[0]
        rows.append([1001 + i, D(2026, 4, 1) + dt.timedelta(days=int(i * 91 / 300)), b, g[0], g[1], r.randint(1, 6), g[2], r.choice([0.2, 0.25, 0.3]) if b == "Vijay Nagar" else r.choice([0, 0, 0.05, 0.1]), g[3]])
    return rows
def dirty(rows):
    r = random.Random(3); out = [list(x) for x in rows]
    odd = r.sample(range(300), 24)
    for i in odd[:18]: out[i][2] = {"Palasia": "palasia ", "Rajwada": "Rajwada ", "Vijay Nagar": "vijay nagar"}[out[i][2]]
    for i in odd[18:]: out[i][2] = {"Palasia": "Palasiya", "Rajwada": "Rajwara", "Vijay Nagar": "Vijaynagar"}[out[i][2]]
    for i in sorted(r.sample(range(300), 6), reverse=True): out.insert(i + 1, list(out[i]))
    return out
HEADS = ["Order", "Date", "Branch", "Item", "Category", "Qty", "Price", "Discount", "Cost"]
def project(): return [Sheet("Orders", [HEADS] + dirty(orders()), (9, 13, 14, 15, 12, 7, 9, 11, 8), {7: PCT})]

NEW = "XLOOKUP XMATCH IFS TEXTJOIN MAXIFS MINIFS SWITCH CONCAT STDEV.S STDEV.P FORECAST.LINEAR QUARTILE.INC MODE.SNGL PERCENTILE.INC RANK.EQ".split()
def built():
    """Every sheet of the practice file with the columns that the chapters add, and the project after its cleaning."""
    books = {s.name: s for s in practice()}
    b = books["Bill"]; b.put(2, 4, [[F(f"B{i}*C{i}")] for i in range(2, 7)])
    m = books["Marks"]; m.put(1, 5, [["Total", "Result"]], head=True); m.put(2, 5, [[F(f"SUM(B{i}:D{i})"), F(f'IF(E{i}>=120,"Pass","Fail")')] for i in range(2, 12)])
    books["Orders"] = Sheet("Orders", [HEADS + ["Paid", "Profit"]] + [r + [F(f"F{i}*G{i}*(1-H{i})"), F(f"J{i}-F{i}*I{i}")] for i, r in enumerate(orders(), 2)], table=("Orders", 11), fmt={7: PCT})
    return books
def as_json():
    """The same sheets for `npm run notes`, which works out every formula of the chapters with src/lib/sheet.ts."""
    out = {"sheets": {}, "tables": {}, "looks": {}}
    raw = project()[0]; raw.name = "Raw"
    for s in [*built().values(), raw]:
        out["sheets"][s.name] = {f"{col(c)}{r}": "=" + v.f if isinstance(v, F) else serial(v) if isinstance(v, D) else v for (r, c), (v, _) in s.cells.items()}
        out["looks"][s.name] = {f"{col(c)}{r}": {RUPEE: "rupee", PCT: "percent", DATE: "date"}[k] for (r, c), (_, k) in s.cells.items() if k in (RUPEE, PCT, DATE)}
        if s.table: out["tables"][s.table[0]] = {"sheet": s.name, "top": 1, "left": 1, "heads": [s.cells[(1, c)][0] for c in range(1, s.table[1] + 1)], "rows": max(r for r, c in s.cells if c == 1) - 1}
    json.dump(out, sys.stdout, ensure_ascii=False)
def check(path):
    """Examples are written as ```excel Sheet, then the formula, then `>> answer`. `live` marks one that spills or needs a column built first; those are typed into Excel by hand."""
    books = built(); found = []
    at = {}
    for f in sorted(glob.glob(os.path.join(HERE, "*.md"))):
        for x in re.finditer(r"^```excel (\w+)(.*)\n([\s\S]*?)\n```", open(f).read(), re.M):
            sheet, flags, body = x.groups(); lines = body.split("\n"); ans = [l[3:] for l in lines if l.startswith(">> ")]
            if "live" in flags or not ans: continue
            f1 = " ".join(l.strip() for l in lines if not l.startswith(">> "))[1:]
            for n in NEW: f1 = re.sub(rf"(?<![\w.]){re.escape(n)}\(", f"_xlfn.{n}(" if n not in ("SWITCH",) else "_xlfn.SWITCH(", f1)
            r = at[sheet] = at.get(sheet, 1) + 1; found.append((os.path.basename(f)[:2], sheet, r, "=" + f1.replace("_xlfn.", ""), ans[0]))
            a = ans[0]; num = re.sub(r"[₹,\s]", "", a); num = str(float(num[:-1]) / 100) if re.fullmatch(r"-?[\d.]+%", num) else num
            books[sheet].cells[(r, 40)] = (F(f1), GEN)
            ERR = {"#N/A": 7, "#DIV/0!": 2, "#VALUE!": 3, "#REF!": 4, "#NAME?": 5}
            test = f"ERROR.TYPE(AN{r})={ERR[a]}" if a in ERR else f"AN{r}={a}" if a in ("TRUE", "FALSE") else f"ABS(AN{r}-{num})<0.0051" if re.fullmatch(r"-?[\d.]+", num) else 'EXACT(AN%d,"%s")' % (r, a.replace('"', '""'))
            books[sheet].cells[(r, 41)] = (F(f"IFERROR({test},FALSE)"), GEN)
    top = Sheet("Check", [["Chapter", "Sheet", "Formula", "Notes say", "Excel says", "Same"]] + [[c, s, f, a, F(f"{s}!AN{r}"), F(f"{s}!AO{r}")] for c, s, r, f, a in found], (9, 12, 62, 18, 18, 9)); top.put(1, 8, [["Examples", len(found)], ["Wrong", F(f"COUNTIF(F2:F{len(found)+1},FALSE)")]])
    save(path, [top] + list(books.values())); print(len(found), "examples")
if __name__ == "__main__":
    if sys.argv[1:2] == ["check"]: check(sys.argv[2])
    elif sys.argv[1:2] == ["json"]: as_json()
    else: save(f"{OUT}/practice.xlsx", practice()); save(f"{OUT}/shop-project.xlsx", project()); print("made")
