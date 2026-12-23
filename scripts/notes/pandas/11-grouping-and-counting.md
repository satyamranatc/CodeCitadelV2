# Grouping: Answers per Item, per Month, per Person
part: Pandas
> Whenever a question has the word "per" or "each" in it, the answer is groupby.
---
## Split, calculate, put together
"How much does *each* item earn?" You make a pile for each item, calculate once for each pile, and write the answers under each other.

@art flow
{"items":[["Split","One pile for each item"],["Apply","sum, mean, count: one number per pile"],["Combine","One small table with all the answers"]]}
Three steps in one line. You only say what makes a pile, and what you want to know about it.
@end

```run
sales["total"] = sales["price"] * sales["quantity"]
sales.groupby("item")["total"].sum()
```

Read: "Group by item, take the column total, add it up."

::: class
At the end of the day the café owner puts the notes on the table: hundreds here, fifties there, tens there. First the piles, then the counting. Nobody counts them mixed together.
:::

## Several answers at once
```run more
report = sales.groupby("item").agg(
    orders=("id", "count"),
    pieces=("quantity", "sum"),
    earned=("total", "sum"),
    stars=("rating", "mean"),
).round(2).sort_values("earned", ascending=False)
report
```

`new name = (column, what to do)`. You choose the names yourself, and the table is ready to show.

| What to do | It gives |
|---|---|
| `"count"` | How many values, without the gaps |
| `"size"` | How many rows, with the gaps |
| `"nunique"` | How many different ones |
| `"sum"`, `"mean"`, `"median"` | What you expect |
| `"min"`, `"max"`, `"first"`, `"last"` | The ends |
| `lambda s: s.quantile(0.9)` | Whatever you can think of |

## count or size?
```run
print(sales.groupby("pay_by").size())
print(sales.groupby("pay_by")["rating"].count())
```

With cash there are 5 orders, but only 3 ratings. `size` counts rows, `count` counts values. Mix them up, and your report is wrong without any error.

## Two groups
```run
sales["total"] = sales["price"] * sales["quantity"]
sales["month"] = sales["day"].dt.strftime("%Y-%m")
sales.groupby(["month", "pay_by"], as_index=False)["total"].sum()
```

`as_index=False` leaves `month` and `pay_by` as normal columns. That's usually easier to work with afterwards.

## The gaps vanish
```run
sales["total"] = sales["price"] * sales["quantity"]
print("all orders:      ", sales["total"].sum())
print("grouped by name: ", sales.groupby("customer")["total"].sum().sum())
print("with the unnamed:", sales.groupby("customer", dropna=False)["total"].sum().sum())
```

::: mistake
Two orders have no customer, and `groupby` silently leaves them out. The sum of the report is suddenly smaller than the sum in the till. Whenever you group, compare the two totals. If they differ, `dropna=False` shows you who is missing.
:::

## Only some groups
Which customers came at least three times?

```run
visits = sales.groupby("customer").size()
visits[visits >= 3]
```

In SQL that's `HAVING`. In Pandas you simply filter the result, which is a normal Series.

## transform: the answer back to every row
How big is each order compared with what this customer *usually* spends? For that you need the average of the group on every single row.

```run
sales["total"] = sales["price"] * sales["quantity"]
sales["usual"] = sales.groupby("customer")["total"].transform("mean").round(1)
sales["above"] = sales["total"] > sales["usual"]
sales[["customer", "item", "total", "usual", "above"]].head(6)
```

@art compare
{"left":{"title":"agg","sub":"Fewer rows","points":["One row per group","For a report"]},"right":{"title":"transform","sub":"Same number of rows","points":["The answer stands on every row","For comparing with the own group"]}}
If you catch yourself grouping and then joining the result back on, transform does both in one step.
@end

## Best in each group
```run
sales["total"] = sales["price"] * sales["quantity"]
(sales
    .sort_values("total", ascending=False)
    .groupby("pay_by")
    .head(1)[["pay_by", "customer", "item", "total"]])
```

Sort first, then take the first row of each group. With `head(3)` you get the top three of each.

## Pocket card
| Question | You write |
|---|---|
| Sum per item | `df.groupby("item")["total"].sum()` |
| Several answers | `df.groupby("item").agg(name=("col", "sum"))` |
| Rows per group | `df.groupby("item").size()` |
| Two groups | `df.groupby(["a", "b"])` |
| Keep the gaps | `groupby("a", dropna=False)` |
| Group value on each row | `.transform("mean")` |
| Best of each group | sort, then `.groupby("a").head(1)` |
| Share of the whole | `s / s.sum()` |

### A "stupid" question: where have my rows gone after groupby?
They've been squeezed, and each group has become one row. The original is untouched as long as you give the result its own name. If you want to keep them all, take `transform`.

## Check yourself
::: ask "Average rating per payment method." Write the line.
`sales.groupby("pay_by")["rating"].mean()`.
:::
::: ask When do you take transform instead of agg?
When the table should keep all its rows, for example to compare each order with the average of its group.
:::
::: ask Interview: explain split-apply-combine.
The data is split into groups by a key, a function is applied to each group on its own, and the results are combined into one object. It's the idea behind `groupby`.
:::
::: ask Interview: what's the Pandas version of HAVING?
Aggregate first, then filter the result: `g = df.groupby("a")["x"].sum(); g[g > 100]`. Or keep the original rows with `df.groupby("a").filter(lambda d: d["x"].sum() > 100)`.
:::
::: try For each customer: number of orders, rupees spent and last visit. Best customer first.
`agg(orders=("id", "count"), spent=("total", "sum"), last=("day", "max"))`, then `sort_values("spent", ascending=False)`.
:::

::: remember
Hear "per" or "each", think `groupby`. Afterwards compare the total, so that nobody got lost.
:::
