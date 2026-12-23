"""The accounts behind the Tally notes. Posts every entry, checks that debit is credit, and prints the reports the chapters show.
Run: python3 -B scripts/notes/tally/books.py"""
from collections import OrderedDict

def rupees(n):
    n = round(n, 2); s = f"{abs(n):.2f}"; w, d = s.split("."); h, t = w[:-3], w[-3:]
    while len(h) > 2: t = h[-2:] + "," + t; h = h[:-2]
    return ("-" if n < 0 else "") + (h + "," + t if h else t) + ("" if d == "00" else "." + d)

class Books:
    def __init__(self): self.a = OrderedDict(); self.log = []
    def post(self, day, kind, lines, note=""):
        assert abs(sum(d - c for _, d, c in lines)) < 0.005, (day, kind, lines)
        self.log.append((day, kind, lines, note))
        for n, d, c in lines: self.a[n] = self.a.get(n, 0) + d - c
    def trial(self):
        d = sum(v for v in self.a.values() if v > 0); c = -sum(v for v in self.a.values() if v < 0); assert abs(d - c) < 0.005; return d

print("== July 2026, the small story")
A = Books(); P = lambda day, kind, dr, cr, n: A.post(day, kind, [(dr, n, 0), (cr, 0, n)])
P(1, "Receipt", "Cash", "Asha's Capital", 100000); P(1, "Contra", "Bank", "Cash", 60000); P(1, "Payment", "Furniture", "Cash", 12000)
P(1, "Purchase", "Purchases", "Gupta Traders", 40000); P(2, "Sales", "Cash", "Sales", 25000); P(2, "Sales", "Sunrise School", "Sales", 15000)
P(2, "Payment", "Rent", "Cash", 5000); P(31, "Payment", "Gupta Traders", "Bank", 20000); P(31, "Receipt", "Bank", "Sunrise School", 10000)
P(31, "Payment", "Salary", "Cash", 4000); P(31, "Payment", "Drawings", "Cash", 3000)
for n, v in A.a.items(): print(f"  {n:18}{rupees(v):>12}")
print("  trial balance", rupees(A.trial())); stock = 14000
gp = 40000 + stock - 40000; net = gp - 9000; print("  gross", gp, "net", net)
assert A.a["Cash"] + A.a["Bank"] + A.a["Furniture"] + A.a["Sunrise School"] + stock == 20000 + 100000 + net - 3000 == 122000

print("== December 2026, the project")
ITEMS = {"Notebook": (0, 40, 50, 200), "Pen": (18, 8, 12, 500), "Geometry box": (5, 100, 140, 50), "Calculator": (18, 400, 500, 20)}
qty = {k: v[3] for k, v in ITEMS.items()}; moves = {k: [0, 0] for k in ITEMS}; B = Books()
opening = {"Cash": 20000, "HDFC Bank": 80000, "Furniture": 30000, "Sunrise School": 15000, "Opening stock": 25000, "Gupta Traders": -25000, "Asha's Capital": -145000}
assert sum(opening.values()) == 0 and sum(q * ITEMS[k][1] for k, q in qty.items()) == 25000
for k, v in opening.items(): B.a[k] = v
gst = {"out": [0, 0, 0], "in": [0, 0, 0]}; hsn = {}; bills = []; cash_low = 20000
def bill(day, kind, party, lines, away=False, no=""):
    """Sales and purchases, and their returns, from quantities. Tax from the rate of each item."""
    global cash_low
    sale = kind in ("Sales", "Credit Note"); back = kind in ("Credit Note", "Debit Note"); val = 0; tax = 0
    for k, q in lines:
        r, cost, price, _ = ITEMS[k]; v = q * (price if sale else cost); val += v; tax += v * r / 100
        out = sale != back; qty[k] += -q if out else q; moves[k][1 if out else 0] += q; assert qty[k] >= 0, (day, k)
        h = hsn.setdefault((sale, r), [0, 0]); h[0] += -v if back else v; h[1] += (-1 if back else 1) * v * r / 100
    t = [0, 0, tax] if away else [tax / 2, tax / 2, 0]; s = -1 if back else 1; g = gst["out" if sale else "in"]
    for i in range(3): g[i] += s * t[i]
    word = "Output" if sale else "Input"; names = [f"{word} CGST", f"{word} SGST", f"{word} IGST"]; total = val + tax; main = ("Sales" if sale else "Purchases")
    dr = sale != back; L = [(party, total, 0) if dr else (party, 0, total)] + [(main, 0, val) if dr else (main, val, 0)] + [((n, 0, x) if dr else (n, x, 0)) for n, x in zip(names, t) if x]
    B.post(day, kind, L, f"{no} " + ", ".join(f"{q} {k}" for k, q in lines)); bills.append((day, kind, no, party, val, *t, total))
pay = lambda day, kind, dr, cr, n, note="": B.post(day, kind, [(dr, n, 0), (cr, 0, n)], note)
pay(1, "Payment", "Advertisement", "Cash", 2000, "Pamphlets")
bill(1, "Purchase", "Gupta Traders", [("Notebook", 300), ("Geometry box", 60)], no="GT/118")
bill(2, "Sales", "Cash", [("Notebook", 40), ("Pen", 100)], no="AS/1")
bill(2, "Purchase", "Delhi Pen House", [("Pen", 1000), ("Calculator", 30)], away=True, no="DP/55")
bill(3, "Sales", "Sunrise School", [("Notebook", 150), ("Geometry box", 40)], no="AS/2")
pay(4, "Receipt", "HDFC Bank", "Sunrise School", 15000, "Old bill of November, NEFT")
pay(5, "Payment", "Gupta Traders", "HDFC Bank", 25000, "Old bill of November, cheque 101")
pay(5, "Contra", "HDFC Bank", "Cash", 15000, "Cash put in the bank")
bill(7, "Sales", "Cash", [("Calculator", 5), ("Pen", 50)], no="AS/3")
bill(8, "Sales", "Nagpur Book Depot", [("Pen", 500), ("Calculator", 10)], away=True, no="AS/4")
pay(9, "Payment", "Electricity", "Cash", 1800)
bill(10, "Credit Note", "Sunrise School", [("Geometry box", 4)], no="against AS/2")
bill(11, "Debit Note", "Delhi Pen House", [("Pen", 100)], away=True, no="against DP/55")
bill(12, "Sales", "Cash", [("Notebook", 100), ("Geometry box", 10)], no="AS/5")
pay(14, "Receipt", "HDFC Bank", "Nagpur Book Depot", 8000, "Part of AS/4, NEFT")
pay(15, "Payment", "Delhi Pen House", "HDFC Bank", 22656, "DP/55 less the return, cheque 102")
pay(15, "Contra", "HDFC Bank", "Cash", 8000, "Cash put in the bank")
pay(16, "Payment", "Tea and cleaning", "Cash", 600)
bill(17, "Sales", "Bright Academy", [("Notebook", 120), ("Pen", 200), ("Calculator", 5)], no="AS/6")
pay(18, "Receipt", "HDFC Bank", "Sunrise School", 12792, "AS/2 less the return, UPI")
bill(19, "Purchase", "Gupta Traders", [("Notebook", 200)], no="GT/131")
pay(21, "Payment", "Furniture", "HDFC Bank", 5000, "New rack, cheque 103")
bill(21, "Sales", "Cash", [("Notebook", 60), ("Pen", 150), ("Geometry box", 8)], no="AS/7")
pay(22, "Payment", "Auto fare on goods", "Cash", 700)
pay(23, "Payment", "Drawings", "HDFC Bank", 8000, "For the house, UPI")
bill(24, "Sales", "Cash", [("Calculator", 4), ("Notebook", 30)], no="AS/8")
pay(26, "Payment", "Gupta Traders", "HDFC Bank", 10000, "Part of GT/118, cheque 104")
pay(28, "Contra", "HDFC Bank", "Cash", 10000, "Cash put in the bank")
bill(29, "Sales", "Sunrise School", [("Notebook", 100), ("Pen", 100)], no="AS/9")
pay(30, "Receipt", "HDFC Bank", "Bright Academy", 11782, "AS/6, cheque")
pay(31, "Payment", "Internet", "HDFC Bank", 600, "UPI")
book_before = B.a["HDFC Bank"]
pay(31, "Journal", "Salary", "Salary payable", 9000, "Helper's December salary, paid in January")
pay(31, "Journal", "Depreciation", "Furniture", 250, "One month on 30,000 at 10% a year")
pay(31, "Payment", "Bank charges", "HDFC Bank", 100, "Seen in the bank statement")
pay(31, "Receipt", "HDFC Bank", "Bank interest", 240, "Seen in the bank statement")
o, i = gst["out"], gst["in"]; left = i[2] - o[2]; half = left / 2; due = o[0] - half - i[0]
print("  GST out", o, "in", i, "IGST left", left, "pay each", due); assert left > 0 and due > 0
B.post(31, "Journal", [("Output CGST", o[0], 0), ("Output SGST", o[1], 0), ("Output IGST", o[2], 0), ("Input CGST", 0, i[0]), ("Input SGST", 0, i[1]), ("Input IGST", 0, i[2]), ("GST payable", 0, 2 * due)], "Tax of the month set off")
c = 20000
for d, k, L, n in B.log:
    c += sum(x - y for a, x, y in L if a == "Cash"); assert c > 0, (d, k, c)
    print(f"  {d:>2} {k:12}", " | ".join(f"{a} {'Dr' if x else 'Cr'} {rupees(x or y)}" for a, x, y in L), "|", n)
print("  entries", len(B.log)); print("  trial", rupees(B.trial()))
for n, v in B.a.items():
    if abs(v) > 0.004: print(f"  {n:20}{rupees(v):>12}")
val = {k: q * ITEMS[k][1] for k, q in qty.items()}; closing = sum(val.values()); print("  stock", {k: (ITEMS[k][3], *moves[k], qty[k], val[k]) for k in ITEMS}, closing)
a = B.a; gross = -a["Sales"] + closing - 25000 - a["Purchases"] - a["Auto fare on goods"]
ind = {n: a[n] for n in ("Advertisement", "Electricity", "Tea and cleaning", "Internet", "Salary", "Depreciation", "Bank charges")}
net = gross + 240 - sum(ind.values()); print("  gross", gross, "indirect", sum(ind.values()), "net", net)
assets = {n: a[n] for n in ("Cash", "HDFC Bank", "Furniture", "Sunrise School", "Nagpur Book Depot")}; assets["Stock"] = closing
owed = {"Capital": 145000 + net - 8000, "Gupta": -a["Gupta Traders"], "Salary payable": 9000, "GST": 2 * due}
print("  assets", assets, sum(assets.values()), "\n  owed", owed, sum(owed.values())); assert abs(sum(assets.values()) - sum(owed.values())) < 0.005
print("  bank in the books before the statement", book_before, "after", a["HDFC Bank"], "statement", a["HDFC Bank"] - 11782 + 10000)
print("  by rate", {f"{'sale' if s else 'buy'} {r}%": v for (s, r), v in hsn.items()}); print("  bills"); [print("   ", *b) for b in bills]
def check(p):
    """The last sign of a GSTIN is made from the other fourteen."""
    C = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ"; t = 0
    for i, ch in enumerate(p): v = C.index(ch) * (1 + i % 2); t += v // 36 + v % 36
    return p + C[-t % 36]
print("  a made-up GSTIN", check("23ABCDE1234F1Z"))
