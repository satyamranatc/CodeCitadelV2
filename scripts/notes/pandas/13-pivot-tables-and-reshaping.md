# Pivot Tables: Rows Into Columns and Back
part: Pandas
> The table your boss wants to read is rarely the table a computer wants to calculate with. Here you turn one into the other.
---
Two friends write down the same cricket tournament. One notes line by line: team, match, runs. The other draws a grid with teams on the left and matches on top. Same numbers. One is good for *writing*, the other for *reading*.

## Long and wide
@art grids
{"items":[{"name":"long, good for computers","head":["month","pay","total"],"rows":[["Jan","UPI","190"],["Jan","Cash","80"],["Feb","UPI","180"],["Feb","Cash","90"]],"on":[]},{"name":"wide, good for people","head":["month","Cash","UPI"],"rows":[["Jan","80","190"],["Feb","90","180"]],"on":[]}],"arrows":["pivot"]}
The same four numbers. Long has one fact in each row. Wide has them side by side, so the eye can compare.
@end

## Your first pivot table
```run
sales["total"] = sales["price"] * sales["quantity"]
sales["month"] = sales["day"].dt.strftime("%m %b")
sales.pivot_table(index="month", columns="pay_by", values="total", aggfunc="sum", fill_value=0)
```

Four questions, four answers:

@art lines
{"title":"pivot_table(...)","rows":[["index=\"month\"","What stands on the left?"],["columns=\"pay_by\"","What stands at the top?"],["values=\"total\"","Which numbers go inside?"],["aggfunc=\"sum\"","What if several land in one cell?"],["fill_value=0","And if none does?"]]}
Excel has the same four boxes, only with a mouse.
@end

::: class
A pivot table is the timetable on the notice board. Days on the left, hours at the top, subjects inside. The same information as a list would be right, too, but nobody would find their class.
:::

## With totals at the edge
```run
sales["total"] = sales["price"] * sales["quantity"]
sales.merge(menu[["item", "category"]], on="item").pivot_table(
    index="category", columns="pay_by", values="total",
    aggfunc="sum", margins=True, margins_name="All",
)
```

## Only counting: crosstab
How many orders per item and payment method?

```run
pd.crosstab(sales["item"], sales["pay_by"])
```

And as percent of each row:

```run
(pd.crosstab(sales["item"], sales["pay_by"], normalize="index") * 100).round(0).astype(int)
```

::: mistake
Reading too much into a table of percents. "100% of Poha buyers pay by UPI" sounds like a law of nature. It was two orders. Always show the count next to the percent.
:::

## Back again: melt
Somebody sends you a wide table from Excel. For grouping and drawing you want it long.

```run
marks = pd.DataFrame({"name": ["Asha", "Ravi"], "Maths": [82, 67], "Science": [91, 58], "English": [75, 80]})
long = marks.melt(id_vars="name", var_name="subject", value_name="marks")
long
```

`id_vars` stays as it is. All other columns melt down into two: what it was called, and what was in it.

```run more
long.groupby("subject")["marks"].mean()
```

## stack and unstack
After grouping by two things, `unstack` lifts the inner one to the top:

```run
year.groupby([year["day"].dt.quarter.rename("quarter"), "item"])["quantity"].sum().unstack()
```

Can you see how cold coffee moves with the seasons? In the long form nobody would have noticed.

## Which shape when?
| You want to | Shape |
|---|---|
| Calculate, group, filter, join | Long |
| Draw several lines with one `plot()` | Wide |
| Show it in a meeting | Wide |
| Save it in a database | Long |

## Pocket card
| You want | You write |
|---|---|
| Pivot with calculation | `df.pivot_table(index, columns, values, aggfunc)` |
| Pivot without calculation | `df.pivot(index=, columns=, values=)` |
| Totals | `margins=True` |
| Count two columns | `pd.crosstab(df["a"], df["b"])` |
| Percent per row | `normalize="index"` |
| Wide to long | `df.melt(id_vars=..., var_name=..., value_name=...)` |
| Lift the inner group | `.unstack()` |
| Rows and columns swapped | `df.T` |

### A "stupid" question: when do I need long, when wide?
People read wide. Programs and charts prefer long. So: calculate long, turn it round at the very end, show it wide.

## Check yourself
::: ask pivot says "Index contains duplicate entries, cannot reshape". What now?
Two rows want to be in the same cell. `pivot` can't decide, `pivot_table` can: tell it with `aggfunc` whether to add up or take the average.
:::
::: ask In which shape should you keep your data?
Long: one fact per row. From there you can make any wide table in one line.
:::
::: ask Interview: pivot or pivot_table?
`pivot` only reshapes, and needs unique pairs of index and column. `pivot_table` also aggregates, and can add totals.
:::
::: ask Interview: what is tidy data?
Each variable is a column, each observation is a row, and each value has its own cell. Most tools for grouping and drawing expect this form.
:::
::: try From year, make a table: weekdays on the left, hours at the top, number of orders inside.
`pd.crosstab(year["day"].dt.day_name(), year["hour"])`. The days come in the order of the alphabet. How do you bring Monday to the top? A hint: `.reindex([...])`.
:::

::: remember
Long to calculate, wide to read. `pivot_table` goes one way, `melt` comes back.
:::
