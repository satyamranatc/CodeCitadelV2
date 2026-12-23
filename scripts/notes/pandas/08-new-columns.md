# New Columns: Calculating With a Table
part: Pandas
> Totals, labels and groups like "cheap" and "costly", without a single loop.
---
The shopkeeper writes in his book: item, price, pieces. At the edge he draws one more line and writes the total. The old columns stay as they were. He only *worked something out* from them. We'll do that now, for all rows in one go.

## A column out of columns
```run
sales["total"] = sales["price"] * sales["quantity"]
sales[["item", "price", "quantity", "total"]].head(4)
```

You write it as if it were one number, and Pandas does it for all rows. This is called **vectorised**, and it's the most important habit in Pandas.

## Several at once: assign
```run
bill = sales.assign(
    total=lambda d: d["price"] * d["quantity"],
    gst=lambda d: (d["total"] * 0.05).round(2),
    pay=lambda d: d["total"] + d["gst"],
)
bill[["item", "total", "gst", "pay"]].head(4)
```

`assign` gives you a new table and leaves the old one alone. `d` is the table as it is at this moment, so `gst` can already use `total`.

## Look it up: map
The table `sales` knows no categories. A dictionary does.

```run
kind = {"Masala Chai": "Hot", "Filter Coffee": "Hot", "Green Tea": "Hot", "Cold Coffee": "Cold"}
sales["kind"] = sales["item"].map(kind).fillna("Food")
sales["kind"].value_counts()
```

`map` looks up every value. What isn't in the dictionary becomes `NaN`, and `fillna` gives it a name.

## If this, then that
Two cases: `np.where`. More cases: `np.select`, from top to bottom, first match wins.

```run
total = sales["price"] * sales["quantity"]
sales["size"] = np.select(
    [total >= 100, total >= 50],
    ["big", "medium"],
    default="small",
)
sales["size"].value_counts()
```

::: class
`np.select` is the ticket window with a sign: "Under 5 free. Under 12 half. Everyone else full price." You go down the sign and stop at the first line that fits you.
:::

## Numbers into boxes: cut and qcut
```run
people["group"] = pd.cut(people["age"], bins=[0, 24, 34, 100], labels=["young", "middle", "older"])
people[["customer", "age", "group"]]
```

The bins are "above 0 up to 24", "above 24 up to 34", and so on. `pd.qcut(ages, 4)` makes boxes with about the same number of people in each.

## apply: when nothing else helps
```run
def greeting(row):
    name = row["customer"] if pd.notna(row["customer"]) else "friend"
    return f"Thank you {name}, enjoy your {row['item'].lower()}!"

sales.apply(greeting, axis=1).head(3)
```

`apply` with `axis=1` calls your function once for every row. That's flexible, and slow, because it's a loop in disguise.

@art stairs
{"items":[["Loop","iterrows, the slowest"],["apply","A loop in disguise"],["map, np.where","Fast"],["a * b","The fastest"]],"up":"faster","over":"less Python, more NumPy"}
Start on the right and go left only when you have to.
@end

::: mistake
`for i, row in df.iterrows(): df.loc[i, "total"] = ...`. It works, and with 20 rows nobody notices. With 5 lakh rows you wait for minutes instead of a blink. Whenever your fingers type `iterrows`, stop and look for the column way.
:::

## Ranks and shares
```run
sales["total"] = sales["price"] * sales["quantity"]
top = sales.nlargest(5, "total")[["customer", "item", "total"]]
top["place"] = top["total"].rank(ascending=False, method="min").astype(int)
top["share"] = (100 * top["total"] / sales["total"].sum()).round(1)
top
```

`method="min"` works as in sports: two people in third place, and then comes fifth.

## Renaming and tidying up
```run
(sales
    .rename(columns={"pay_by": "payment", "day": "date"})
    .drop(columns=["price"])
    .head(2))
```

Brackets around the whole thing, one step on each line. That's called a **chain**, and you read it like a recipe from top to bottom.

## Pocket card
| You want | You write |
|---|---|
| Calculate | `df["c"] = df["a"] * df["b"]` |
| Without changing df | `df.assign(c=lambda d: d["a"] * 2)` |
| Look up | `df["a"].map(dictionary)` |
| Two cases | `np.where(condition, x, y)` |
| Many cases | `np.select([...], [...], default=z)` |
| Boxes | `pd.cut(df["age"], bins, labels=...)` |
| Rename | `df.rename(columns={"old": "new"})` |
| Another type | `df["a"].astype(int)` |

### A "stupid" question: why is a loop so bad? It works!
It works, one row at a time, like carrying bricks one by one. Pandas takes the whole pallet. With twenty rows you won't notice. With twenty lakh you'll go and have dinner in between.

## Check yourself
::: ask Why isn't an if statement allowed with a whole column?
`if df["a"] > 5` has many answers at once, and `if` wants only one. Use `np.where` or a mask.
:::
::: ask map or apply: replace "UPI" by "Online" and all others by "Counter"?
Neither has to be. `np.where(sales["pay_by"] == "UPI", "Online", "Counter")` is shortest and fastest.
:::
::: ask Interview: why is a vectorised operation faster than apply?
The loop runs in compiled code over one block of memory. `apply(axis=1)` builds a Series for each row and calls a Python function each time.
:::
::: try Give every order over ₹50 a discount of 10%, others nothing, and show what is left to pay.
`total = sales["price"] * sales["quantity"]`, then `np.where(total > 50, total * 0.9, total)`.
:::

::: remember
Think in columns, not in rows. If you typed `iterrows`, there's a better way.
:::
