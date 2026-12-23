# Handing Over Your Work
part: Pandas
> CSV, Excel with several sheets, JSON and databases: saving so that others can use it.
---
## The gift without wrapping
You've worked for three days. Then you send a file called `output2_final.csv`. Your boss double-clicks. The ₹ signs have turned into hieroglyphs, there's a column named "Unnamed: 0", and the phone numbers say 9.82601E+09.

Nobody sees your three days. They see *this*. Handing over is part of the work.

## CSV: simple and everywhere
```run
per_item = year.groupby("item", as_index=False).agg(orders=("total", "size"), money=("total", "sum"))
per_item.to_csv("per_item.csv", index=False)

print(open("per_item.csv").read())
```

`index=False` prevents "Unnamed: 0". If somebody opens the file in Excel and it contains Hindi or ₹, write `encoding="utf-8-sig"`. These three extra letters tell Excel how to read it.

What a CSV *forgets*: types. A date becomes text, `007` becomes 7. When reading it again:

```run more
pd.DataFrame({"code": ["007", "012"], "day": pd.to_datetime(["2026-01-05", "2026-01-06"])}).to_csv("codes.csv", index=False)

print(pd.read_csv("codes.csv"))
print(pd.read_csv("codes.csv", dtype={"code": str}, parse_dates=["day"]))
```

Pin codes, phone numbers, account numbers: they're *text*, even if they look like numbers. The test: would you ever add them up?

## Excel with several sheets
```run more
from openpyxl import load_workbook

per_month = year.groupby(year["day"].dt.strftime("%Y-%m"))["total"].sum().rename_axis("month").reset_index()
with pd.ExcelWriter("report.xlsx", engine="openpyxl") as book:
    per_month.to_excel(book, sheet_name="Per month", index=False)
    per_item.to_excel(book, sheet_name="Per item", index=False)
    for sheet in book.sheets.values():
        sheet.freeze_panes = "A2"
        for column in sheet.columns:
            sheet.column_dimensions[column[0].column_letter].width = max(len(str(c.value)) for c in column) + 3

print(load_workbook("report.xlsx").sheetnames)
```

Two sheets with real names, the header stays when scrolling, and the columns are wide enough. Three lines more, and it looks like *work*.

## JSON: for programs
```run more
print(per_item.head(2).to_json(orient="records"))
```

`orient="records"`: a list of objects, one per row. That's the form every website expects.

## Into a database
```run more
import sqlite3

with sqlite3.connect("cafe.db") as db:
    year[["day", "item", "total"]].to_sql("orders", db, if_exists="replace", index=False)
    print(pd.read_sql("SELECT item, SUM(total) AS money FROM orders GROUP BY item ORDER BY money DESC LIMIT 3", db))
```

`if_exists="replace"` throws the old table away. `"append"` adds on. Think twice about which one you mean. This has cost people whole tables.

## Which format when?
| For whom | Format | Why |
|---|---|---|
| The boss, the client | Excel | They can click it open |
| Another program, a website | JSON | Every language can read it |
| "Anybody, somehow" | CSV | Works always |
| Yourself, tomorrow | **Parquet** | Small, fast, remembers types |
| The team, every day | Database | One truth for all |

## The covering letter
A file never goes out alone. Three sentences:

> Attached are the café's sales for 2025, by month and by item. Cancelled orders are not in it. What stands out: cold coffee brings in the most money, though chai is ordered more often.

What's in it, what's *not* in it, what stands out. Someone who only reads this email has already understood everything. And that's most people.

::: class
A good doctor doesn't hand you the laboratory's sheet and walk away. She says: "It's this. It isn't serious. Do that." The sheet is there too, for those who want to check.
:::

::: mistake
Writing over the raw file: `df.to_csv("sales.csv")`, and `sales.csv` was the original. Now your cleaning is the only truth, mistakes and all. Write into a different folder: `raw/` and `clean/`. Nobody writes in `raw/`, ever.
:::

### A "stupid" question: my client only knows Excel. Was Python for nothing, then?
On the contrary. They get their Excel, and next month you press *one* button, and it's there again. They needn't know how. That's the art.

## Check yourself
::: ask Where does the column "Unnamed: 0" come from?
The index was saved too. `index=False` prevents it.
:::
::: ask Why do you read a pin code as text?
It isn't a quantity. As a number it would lose leading zeros, and somebody might add it up.
:::
::: ask What does if_exists="replace" do?
It deletes the existing table and creates a new one.
:::
::: ask Interview: how do you hand over an analysis?
A readable file for the reader, with clear names, and a short message with what's in it, what's been left out, and what follows from it. The raw data stays untouched, and the notebook makes it repeatable.
:::
::: try Build a report for the café with three sheets: overview, per month, per weekday. Give it to somebody without explaining anything.
Which question do they ask first? That answer belongs on the first sheet.
:::

::: remember
`index=False`. Codes are text. Never write over the raw data. And no file without three sentences.
:::
