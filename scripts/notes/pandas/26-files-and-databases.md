# Getting Data: Files and Databases
part: Data from outside
> Broken CSV files, Excel sheets with three headers, nested JSON, and asking a database directly.
---
## The suitcase at the airport
Every suitcase looks normal from outside. Then you open it. One's neatly packed. In another there's a wet towel among the books. You never know beforehand, and that's why you open it *slowly*.

`pd.read_csv("x.csv")` works in every tutorial. In real life there's a wet towel. Here are the usual ones.

## The CSV that isn't one
```run
text = """Cafe report;January 2026;;
;;;
Day;Item;Amount;Note
05.01.2026;Chai;1.250,50;
06.01.2026;Poha;-;closed early
07.01.2026;Chai;980,00;
Total;;2.230,50;
"""
open("raw.csv", "w", encoding="utf-8").write(text)

pd.read_csv("raw.csv", sep=";", skiprows=2, skipfooter=1, engine="python",
            decimal=",", thousands=".", na_values=["-"], parse_dates=["Day"], date_format="%d.%m.%Y")
```

Semicolons instead of commas, two lines of decoration on top, a total at the bottom, commas as decimal points, a hyphen for "nothing". *One* line cleans it all. But first you have to have **looked** at it:

```run more
with open("raw.csv", encoding="utf-8") as f:
    for _ in range(4):
        print(repr(f.readline()))
```

`repr` shows what's invisible too: spaces, tabs, `\n`. Always look at the first lines like this before you guess.

| You see | Parameter |
|---|---|
| Everything in one column | `sep=";"` or `sep="\t"` |
| Decoration on top | `skiprows=` |
| `à¤¨` instead of Hindi | `encoding="utf-8"`, for old Windows files `"cp1252"` |
| `007` has become 7 | `dtype={"code": str}` |
| Two million rows | `chunksize=100_000`, or `usecols=[…]` |

## Too large? In portions
```run
total = 0
year.to_csv("year.csv", index=False)
for part in pd.read_csv("year.csv", chunksize=400, usecols=["item", "total"]):
    total += part.loc[part["item"] == "Poha", "total"].sum()
print(total)
```

Nobody eats a watermelon whole. A slice, add up, the next slice.

## Excel with several sheets
```python
sheets = pd.read_excel("branches.xlsx", sheet_name=None)      # a dictionary: name -> table
all_of_them = pd.concat(sheets, names=["branch"]).reset_index(level=0)
```

`sheet_name=None` means "all". Then `concat` puts them below each other and writes which sheet each row came from. Twelve months in twelve sheets: two lines.

## JSON: boxes in boxes
```run
orders = [
    {"id": 1, "guest": {"name": "Asha", "area": "Palasia"}, "items": [{"what": "Chai", "n": 2}, {"what": "Poha", "n": 1}]},
    {"id": 2, "guest": {"name": "Ravi", "area": "Rajwada"}, "items": [{"what": "Samosa", "n": 4}]},
]
pd.json_normalize(orders, record_path="items", meta=["id", ["guest", "name"]])
```

`record_path`: which list becomes the rows? `meta`: what should be carried along from outside? One order with two items becomes two rows. Think about this before you count: now they're no longer *orders*, they're *items*.

## Straight out of the database
Why load everything and throw away 99 percent? Let the database do the work, and fetch only the result:

```run
import sqlite3

db = sqlite3.connect("shop.db")
sales.to_sql("sales", db, index=False, if_exists="replace")

pd.read_sql("SELECT pay_by, COUNT(*) AS orders FROM sales WHERE quantity >= ? GROUP BY pay_by", db, params=(2,))
```

SQLite is already in Python, a whole database in one file. For MySQL or PostgreSQL you take **SQLAlchemy** as the plug:

```python
from sqlalchemy import create_engine, text

engine = create_engine("postgresql+psycopg://user:password@host/shop")
df = pd.read_sql(text("SELECT * FROM sales WHERE day >= :start"), engine, params={"start": "2026-01-01"})
```

Only the address changes, the rest of your code stays the same. The password doesn't stand in the notebook, though, but in an environment variable.

::: mistake
`f"SELECT * FROM guests WHERE name = '{name}'"`. If somebody's name is `'; DROP TABLE guests; --`, your table's gone. That's **SQL injection**. Always hand over values with `params`. In your private notebook too, so that your hands get used to it.
:::

::: class
Someone who helps you move house asks at each box: "Kitchen or cellar?" He doesn't carry everything into the living room first, and then sort it there.
:::

### A "stupid" question: filter in SQL or in pandas?
What makes it *smaller*: in SQL. What needs trying out, charts, quick changes: in pandas. The database is strong, but your cable is thin.

## Check yourself
::: ask Everything stands in one column after read_csv. What do you do?
Look at the raw first line and set the right `sep`.
:::
::: ask What does sheet_name=None give?
A dictionary with all the sheets of the Excel file.
:::
::: ask Why params instead of an f-string?
Values are then never read as commands. That prevents SQL injection, and problems with quotation marks.
:::
::: ask Interview: how do you process a CSV that doesn't fit into memory?
Read only the columns I need, work in chunks and add up partial results. Or DuckDB, which queries the file directly. Or save it once as Parquet.
:::
::: try Download your bank statement as CSV. How many attempts until it's a clean table?
Write down which parameters you needed. Next month it takes ten seconds.
:::

::: remember
Open the suitcase slowly. First `repr`, then parameters. Make it small in the database. And values never go into the text of a query.
:::
