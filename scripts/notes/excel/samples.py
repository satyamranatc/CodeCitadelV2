"""Makes the bigger sample files and the practice file of every chapter: `python3 scripts/notes/excel/samples.py`.
Every name and number is made up, and the same every time, because the dice always start at the same place.
tasks.txt holds the tasks. The formulas of the answers are worked out by src/lib/sheet.ts, so that a phone that can't calculate shows them as well."""
import datetime as dt, glob, io, json, os, random, re, subprocess, zipfile
import workbook as wb
from workbook import BOLD, D, DATE, F, GEN, HEAD, PCT, RUPEE, Sheet, save

HERE = wb.HERE; OUT = wb.OUT; WRAP, INPUT, TITLE, SMALL = 7, 8, 9, 10
STYLES = (wb.STYLES
    .replace('<fonts count="3">', '<fonts count="5">').replace("</fonts>", '<font><b/><sz val="16"/><color rgb="FF217346"/><name val="Calibri"/></font><font><sz val="11"/><color rgb="FF6B7280"/><name val="Calibri"/></font></fonts>')
    .replace('<fills count="3">', '<fills count="4">').replace("</fills>", '<fill><patternFill patternType="solid"><fgColor rgb="FFFFF4CC"/></patternFill></fill></fills>')
    .replace('<borders count="1"><border/></borders>', '<borders count="2"><border/><border><left style="thin"><color rgb="FFD9B84A"/></left><right style="thin"><color rgb="FFD9B84A"/></right><top style="thin"><color rgb="FFD9B84A"/></top><bottom style="thin"><color rgb="FFD9B84A"/></bottom></border></borders>')
    .replace('<cellXfs count="7">', '<cellXfs count="11">').replace("</cellXfs>", '<xf applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf><xf fillId="3" borderId="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="center"/></xf><xf fontId="3" applyFont="1"/><xf fontId="4" applyFont="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf></cellXfs>')
    .replace("</styleSheet>", '<dxfs count="2"><dxf><font><b/><color rgb="FF0B7050"/></font><fill><patternFill><bgColor rgb="FFDCF5EA"/></patternFill></fill></dxf><dxf><font><color rgb="FFB42318"/></font><fill><patternFill><bgColor rgb="FFFDECEA"/></patternFill></fill></dxf></dxfs></styleSheet>'))
def store(path, sheets):
    old, wb.STYLES = wb.STYLES, STYLES
    try: save(path, sheets)
    finally: wb.STYLES = old
class Page(Sheet):
    """A sheet with a rule that paints Right green and Not yet red, and rows that are high enough for their words."""
    rule = None
    def xml(self):
        x = super().xml()
        if self.rule: x = x.replace("</sheetData>", f'</sheetData><conditionalFormatting sqref="{self.rule}"><cfRule type="cellIs" dxfId="0" priority="1" operator="equal"><formula>"Right"</formula></cfRule><cfRule type="cellIs" dxfId="1" priority="2" operator="equal"><formula>"Not yet"</formula></cfRule></conditionalFormatting>')
        return x
def about(lines, width=96): return Page("About", [[l] for l in lines], (width,), {0: WRAP}, head=False)

FIRST = "Aarav Aditi Akash Alka Amir Ananya Anil Arjun Asha Ayesha Bilal Chetan Deepa Dev Divya Esha Farhan Fatima Gauri Gopal Harsh Heena Imran Isha Jatin Jaya Kabir Kavya Kiran Lata Manish Meera Mohit Nadia Neha Nikhil Pooja Priya Rahul Rani Ravi Rekha Rohan Sana Sanjay Seema Tara Tarun Uma Varun Vikas Yash Zara".split()
LAST = "Agrawal Ansari Bhatt Chouhan Dubey Gupta Jain Joshi Khan Kulkarni Malviya Mehta Mishra Nair Patel Pillai Qureshi Rao Sahu Sharma Shaikh Singh Solanki Thakur Tiwari Verma Yadav".split()
MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split()

def year():
    """2,400 sales of 2025. Things to find: Diwali, two closed weeks in Palasia, tea in winter, UPI growing, and one person who gives no bill on Sundays."""
    r = random.Random(25); rows = []; items = wb.ITEMS[1:]; days = [D(2025, 1, 1) + dt.timedelta(days=i) for i in range(365)]
    weight = [(2.1 if D(2025, 10, 8) <= d <= D(2025, 10, 22) else 1) * (1.35 if d.weekday() >= 5 else 1) for d in days]
    staff = {"Palasia": ["Meera", "Rohan"], "Rajwada": ["Imran", "Seema"], "Vijay Nagar": ["Kavya", "Tarun", "Neha"]}
    for d in sorted(r.choices(days, weight, k=2400)):
        area = r.choices(["Palasia", "Rajwada", "Vijay Nagar"], [0 if D(2025, 8, 4) <= d <= D(2025, 8, 17) else 3, 4, 5 + d.month * 0.12])[0]
        it = r.choices(items, [(1.9 if it[1] in ("Tea", "Coffee") and d.month in (1, 2, 11, 12) else 0.8 if it[1] in ("Tea", "Coffee") and d.month in (4, 5, 6) else 1.1) for it in items])[0]; q = min(9, 1 + int(r.expovariate(0.42)))
        paid = r.choices(["UPI", "Cash", "Card"], [35 + d.month * 3, 60 - d.month * 3, 8])[0]; rows.append([d, 10001 + len(rows), area, it[1], it[2], q, it[3], q * it[3], paid, r.choice(staff[area])])
    s = Sheet("Year", [["Date", "Bill", "Area", "Item", "Category", "Qty", "Price", "Amount", "Paid by", "Sold by"]] + rows, (13, 9, 13, 14, 12, 7, 8, 10, 9, 10), table=("Year", 10))
    goal = Sheet("Goals", [["Month"] + ["Palasia", "Rajwada", "Vijay Nagar"]] + [[m, 24000, 30000 if m != "Oct" else 45000, 40000 if m != "Oct" else 60000] for m in MONTHS], (9, 11, 11, 13))
    return [about(["One shop, three branches in Indore, the whole of 2025.", "Sheet Year: 2,400 sales, one row for each. It is an Excel table called Year.", "Sheet Goals: how much each branch wanted to sell in each month.", "Every name and number is made up.", "", "Questions worth asking:", "1. Which month was the best, and why?", "2. Something happened in Palasia in August. What do the dates say?", "3. When does tea sell well, and when not?", "4. How do people pay in January, and how in December?", "5. In how many months did each branch reach its goal?"]), s, goal, Sheet("Items", wb.ITEMS, (10, 17, 12, 10), table=("Items", 4))]

def school():
    r = random.Random(9); rows = []; used = set()
    for i in range(240):
        while True:
            n = f"{r.choice(FIRST)} {r.choice(LAST)}"
            if n not in used: used.add(n); break
        k = ["9A", "9B", "10A", "10B"][i // 60]; good = r.gauss(62, 13); there = round(min(100, max(48, r.gauss(86, 9) + (good - 62) * 0.25)), 0) / 100
        m = [None if r.random() < 0.012 else int(min(100, max(6, r.gauss(good + a, 9)))) for a in (4, 0, -5 if k != "10B" else -14, -1, 3)]
        rows.append([f"{k}-{i % 60 + 1:02d}", n, k, D(2026 - (15 if k[0] == "9" else 16), 1, 1) + dt.timedelta(days=r.randint(0, 364))] + m + [there, None if r.random() < 0.13 else D(2026, 4, 1) + dt.timedelta(days=int(r.triangular(0, 60, 9))), r.choices(["Indore", "Dewas", "Ujjain", "Mhow"], [70, 12, 10, 8])[0]])
    return [about(["A school with 240 students in four classes, and one exam in five subjects.", "Sheet Students: one row for each student. An empty mark means the student was ill, not that it was 0.", "Every name and number is made up.", "", "Questions worth asking:", "1. Who has failed in two subjects or more? The pass mark is 33.", "2. One class is weak in one subject. Which class, and which subject?", "3. Do students who come more often get better marks?", "4. Whose fee is still missing?", "5. Make a report card: type a roll number, and everything else comes by itself."]), Sheet("Students", [["Roll", "Name", "Class", "Born", "Hindi", "English", "Maths", "Science", "Social", "Attendance", "Fee paid on", "City"]] + rows, (9, 20, 8, 13, 8, 9, 8, 9, 8, 12, 13, 10), {9: PCT}, table=("Students", 12))]

def messy():
    r = random.Random(4); clean = []; dirty = []
    city = {"Indore": ["Indore", "indore", "INDORE", "Indor", "Indore ", " Indore"], "Bhopal": ["Bhopal", "bhopal", "Bhopal ", "Bopal"], "Ujjain": ["Ujjain", "ujjain", "Ujain"], "Dewas": ["Dewas", "DEWAS", "Devas"]}
    for i in range(300):
        n = f"{r.choice(FIRST)} {r.choice(LAST)}"; c = r.choices(list(city), [6, 3, 2, 2])[0]; p = f"{r.choice('6789')}{r.randint(10**8, 10**9 - 1)}"; a = r.randint(4, 90) * 50; d = D(2025, 1, 1) + dt.timedelta(days=r.randint(0, 364)); clean.append([n, c, p, a, d])
        name = r.choices([n, n.upper(), n.lower(), f"  {n}", f"{n} ", n.replace(" ", "   ")], [9, 2, 2, 1, 2, 1])[0]; phone = r.choice([p, p, f"{p[:5]} {p[5:]}", f"{p[:5]}-{p[5:]}", f"+91 {p}"])
        amount = None if r.random() < 0.03 else r.choices([a, f"{a:,}", f"Rs {a}", f"{a}/-", a * 100], [30, 4, 3, 2, 0.4])[0]; date = r.choices([d, d.strftime("%d-%m-%Y"), d.strftime("%d %b %Y")], [7, 2, 1])[0]; dirty.append([name, r.choice(city[c]) if r.random() < 0.5 else c, phone, amount, date])
    for i in sorted(r.sample(range(300), 14), reverse=True): dirty.insert(min(len(dirty), i + r.randint(1, 30)), list(dirty[i]))
    H = ["Name", "City", "Phone", "Amount", "Joined"]
    return [about(["314 customers, typed by many people. Nothing has been repaired.", "Sheet Messy: names, cities, phone numbers, amounts and dates, as they came.", "Sheet Clean: how the 300 real customers look after the cleaning. Compare only at the end.", "Every name and number is made up. No phone number belongs to anybody we know.", "", "What to do:", "1. Copy the sheet Messy and work on the copy.", "2. Clean the text first, then the numbers, then the dates.", "3. Take out the doubles. How many rows are left?", "4. Two or three amounts look a hundred times too big. What do you do with them?", "5. Write down every decision."]), Sheet("Messy", [H] + dirty, (24, 12, 18, 12, 14)), Sheet("Clean", [H] + clean, (24, 12, 14, 10, 14))]

def expenses():
    r = random.Random(77); rows = []
    for m in range(1, 13):
        last = (D(2025 + m // 12, m % 12 + 1, 1) - dt.timedelta(days=1)).day; rows += [[D(2025, m, 1), "Room rent", "Home", 6500 if m < 7 else 7000, "UPI"], [D(2025, m, 4), "Mobile recharge", "Bills", 299 if m < 7 else 349, "UPI"], [D(2025, m, 9), "Electricity", "Bills", r.randint(35, 60) * 10 + (650 if m in (4, 5, 6) else 0), "UPI"]]
        for _ in range(38 + (12 if m == 10 else 0)):
            what, k, a, b = r.choices([("Tiffin", "Food", 80, 120), ("Tea and snacks", "Food", 15, 60), ("Vegetables", "Food", 60, 220), ("Bus", "Travel", 15, 40), ("Auto", "Travel", 60, 180), ("Petrol", "Travel", 200, 500), ("Movie", "Fun", 180, 420), ("Book", "Study", 150, 600), ("Clothes", "Shopping", 400, 1800), ("Medicine", "Health", 60, 450)], [9, 9, 5, 6, 4, 2, 1.2, 1, 2.4 if m == 10 else 0.7, 1])[0]; rows.append([D(2025, m, r.randint(1, last)), what, k, r.randint(a, b), r.choices(["UPI", "Cash"], [40 + m * 4, 60 - m * 3])[0]])
    rows.sort(key=lambda x: x[0]); return [about(["One person’s money for the whole of 2025. The person is made up, and so is every rupee.", f"Sheet Spent: {len(rows)} payments, one row for each. Sheet Income: what came in.", "", "Questions worth asking:", "1. In which months was more spent than came in?", "2. Where does the money go: home, food, travel?", "3. The small payments below 100 rupees: how much are they together in a year?", "4. What would stay if tea and snacks were cut in half?", "5. Then do the same with your own money."]), Sheet("Spent", [["Date", "What", "Category", "Amount", "Paid by"]] + rows, (13, 18, 12, 10, 9), table=("Spent", 5)), Sheet("Income", [["Month", "Income"]] + [[x, 18000 if i < 6 else 19500] for i, x in enumerate(MONTHS)], (9, 10), {1: RUPEE})]

def branches(path):
    """Nine small files for Power Query, as three branches would really send them."""
    r = random.Random(31); z = zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED); goods = wb.ITEMS[1:]
    def put(name, data): z.writestr(zipfile.ZipInfo(name, (2026, 4, 1, 0, 0, 0)), data, zipfile.ZIP_DEFLATED)
    for m, mon in enumerate(("jan", "feb", "mar"), 1):
        for b in ("Palasia", "Rajwada", "Vijay Nagar"):
            rows = []
            for d in sorted(r.sample(range(1, 29), 22)): it = r.choice(goods); q = r.randint(1, 8); rows.append([D(2026, m, d), r.choice([b, b, b, b.lower(), f"{b} "]), r.choice([it[1], it[1], it[1].upper(), f" {it[1]}"]), q, q * it[3]])
            rows.insert(9, list(rows[8])); f = os.path.join(OUT, "part.tmp"); save(f, [Sheet("Sales", [["Date", "Branch", "Item", "Qty", "Amount"]] + rows, (13, 14, 14, 7, 10))]); put(f"branches/2026-{m:02d}-{b.lower().replace(' ', '-')}.xlsx", open(f, "rb").read()); os.remove(f)
    put("branches/READ ME.txt", "Nine files, one for each branch and month, January to March 2026. Everything in them is made up.\r\n\r\n1. Unpack this folder.\r\n2. In desktop Excel: Data, Get Data, From File, From Folder. Choose the folder, then Combine and Transform.\r\n3. This text file is in the folder too. Filter it out by its ending, .txt.\r\n4. Clean the names of branches and items, and take out the doubles. Each file has one.\r\n5. Close and Load. How many rows are left? It should be 198.\r\n"); z.close()

def chapters():
    """tasks.txt: `## 05 Bill, Items` opens a chapter and names its sheets. Then `task | =formula of the answer | hint`."""
    out = {}; now = None
    for n, l in enumerate(open(os.path.join(HERE, "tasks.txt"), encoding="utf8").read().split("\n"), 1):
        if l.startswith("## "): no, sheets = re.match(r"## (\d\d) (.+)", l).groups(); now = out[no] = {"sheets": [x.strip() for x in sheets.split(",")], "tasks": []}
        elif l.strip() and not l.startswith("//"):
            p = [x.strip() for x in l.split(" | ")]
            if len(p) not in (2, 3): raise SystemExit(f"tasks.txt:{n}: can't read this line")
            now["tasks"].append({"say": p[0], "f": p[1], "hint": p[2] if len(p) == 3 else ""})
    return out
def new_names(f):
    for n in wb.NEW + ["FILTER", "SORT", "UNIQUE", "SEQUENCE", "TAKE", "SORTBY"]: f = re.sub(rf"(?<![\w.]){re.escape(n)}\(", f"_xlfn._xlws.{n}(" if n in ("FILTER", "SORT") else f"_xlfn.{n}(", f)
    return f
def books():
    b = {s.name: s for s in wb.practice()}; b["Orders"] = wb.built()["Orders"]; b["Raw"] = wb.project()[0]; b["Raw"].name = "Raw"; return b
def tasks(all_):
    os.makedirs(f"{OUT}/tasks", exist_ok=True); names = {os.path.basename(f)[:2]: os.path.basename(f)[:-3] for f in glob.glob(f"{HERE}/[0-9]*.md")}
    for old in glob.glob(f"{OUT}/tasks/*.xlsx"): os.remove(old)
    for no, c in all_.items():
        title = re.search(r"^# (.+)", open(f"{HERE}/{names[no]}.md", encoding="utf8").read(), re.M).group(1); n = len(c["tasks"]); last = 5 + n
        t = Page("Tasks", [], (5, 74, 20, 13, 58), head=False); t.put(1, 1, [[title]], {0: TITLE}); t.put(2, 1, [["Write a formula or an answer into each yellow cell. The cell beside it tells you at once. The data is on the other sheets."]], {0: GEN}); t.put(3, 1, [["Right so far:", None, F(f'COUNTIF(D6:D{last},"Right")&" of {n}"', f"0 of {n}")]], {0: BOLD, 2: BOLD}); t.put(5, 1, [["No.", "Task", "Your answer", "Check", "A hint"]], head=True)
        for i, x in enumerate(c["tasks"]):
            r = 6 + i; v = x["value"]; same = f"IFERROR(ABS(C{r}-Answers!C{r})<0.006,FALSE)" if isinstance(v, (int, float)) and not isinstance(v, bool) else f"IFERROR(C{r}=Answers!C{r},FALSE)" if isinstance(v, bool) else f"IFERROR(LOWER(TRIM(C{r}))=LOWER(Answers!C{r}),FALSE)"
            t.put(r, 1, [[i + 1, x["say"], "", F(f'IF(ISBLANK(C{r}),"",IF({same},"Right","Not yet"))', ""), x["hint"]]], {0: WRAP, 1: WRAP, 2: INPUT, 3: WRAP, 4: SMALL}); del t.cells[(r, 3)]; t.cells[(r, 3)] = (None, INPUT)
        t.rule = f"D6:D{last}"
        a = Page("Answers", [], (5, 74, 20, 70), head=False); a.put(1, 1, [["Answers"]], {0: TITLE}); a.put(2, 1, [["Look here last. Another formula that gives the same answer is just as right."]]); a.put(5, 1, [["No.", "Task", "Answer", "One way to get it"]], head=True)
        for i, x in enumerate(c["tasks"]): a.put(6 + i, 1, [[i + 1, x["say"], F(new_names(x["f"][1:]), x["value"], bool(re.search(r"\b(FILTER|UNIQUE|SORT)\(", x["f"]))) if x["f"].startswith("=") else x["value"], re.sub(r"(?<![\w])(?:" + "|".join(c["sheets"]) + r")!", "", x["f"]) if x["f"].startswith("=") else ""]], {0: WRAP, 1: WRAP, 2: WRAP, 3: WRAP})
        b = books(); store(f"{OUT}/tasks/{names[no]}.xlsx", [t] + [b[s] for s in c["sheets"]] + [a])
if __name__ == "__main__":
    save(f"{OUT}/practice.xlsx", wb.practice()); save(f"{OUT}/shop-project.xlsx", wb.project())
    store(f"{OUT}/shop-year.xlsx", year()); store(f"{OUT}/school.xlsx", school()); store(f"{OUT}/messy-customers.xlsx", messy()); store(f"{OUT}/expenses-year.xlsx", expenses()); branches(f"{OUT}/branches.zip")
    path = os.path.join(HERE, "tasks.json"); json.dump(chapters(), open(path, "w", encoding="utf8"), ensure_ascii=False, indent=1)
    subprocess.run(["npx", "tsx", "scripts/notes/answers.ts"], check=True, cwd=os.path.join(HERE, "../../.."))
    done = json.load(open(path, encoding="utf8")); tasks(done); print(sum(len(c["tasks"]) for c in done.values()), "tasks in", len(done), "files")
