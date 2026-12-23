# Window Functions: Ranks, Totals and the Row Before
part: Work with data
> Each customer's latest order, the running total, the difference to last time. All without losing a single row.
---
Results day. The list hangs on the wall. You look for your marks, and right after that at the person above you. How far away is he? You want your own row *and* what's round it. That's exactly what a window is.

## What groupBy can't do
`groupBy` presses many rows into one. Sometimes you want the group's number **and** the rows. "Show me each order, and next to it how much this customer spent in all."

A **window function** looks at a group of rows, calculates, and writes the answer beside each row.

@art compare
{"left":{"title":"groupBy","sub":"Presses the rows together","points":["7 orders in, 2 lines out","The single orders are gone"]},"right":{"title":"Window","sub":"Looks, but touches nothing","points":["7 orders in, 7 lines out","One more column"]}}
The rows stay. Only a column is added.
@end

::: class
The mark sheets are given out in class. `groupBy` says: class average 71. A window writes on *your* sheet: you have 78, the average is 71, you're third. You still have your own sheet in your hand.
:::

## The window itself
```run
total = F.col("price") * F.col("quantity")
per_person = Window.partitionBy("customer")

(sales
    .filter(F.col("customer").isin("Asha", "Ravi"))
    .select("customer", "day", "item", total.alias("total"))
    .withColumn("spent_in_all", F.sum("total").over(per_person))
    .orderBy("customer", "day", "item")
    .show())
```

- `partitionBy("customer")` says **whose rows** belong together.
- `orderBy(...)` says **in which order**. You need it for ranks and for the row before.
- `.over(window)` says: calculate it in this window.

## Rank: who's first?
```run
by_stars = Window.partitionBy("category").orderBy(F.desc("price"))

(items
    .withColumn("row_number", F.row_number().over(by_stars))
    .withColumn("rank", F.rank().over(by_stars))
    .orderBy("category", "row_number")
    .show())
```

There's no tie in the menu. So let's look at a race with one:

@art grids
{"items":[{"name":"Two runners in second place","head":["time","row_number","rank","dense_rank"],"rows":[["10.1","1","1","1"],["10.4","2","2","2"],["10.4","3","2","2"],["10.9","4","4","3"]],"on":[1,2]}],"arrows":[]}
row_number always counts on. rank leaves a gap after a tie, like in sport. dense_rank leaves none.
@end

## The most useful trick: the latest row
"For each customer, only the last order." You'll write this in every job of your life.

```run
latest = Window.partitionBy("customer").orderBy(F.desc("day"), F.desc("id"))

(sales
    .filter("customer IS NOT NULL")
    .withColumn("n", F.row_number().over(latest))
    .filter("n = 1")
    .select("customer", "day", "item")
    .orderBy("customer")
    .show())
```

Number the orders of each customer, the newest first. Keep number one. That's also the right way to remove repeated rows when the *newest* version must stay.

::: mistake
Ordering only by `day`. Sana ordered twice on 8 March. Which one is the last? Without a second rule, `id`, it could be another one tomorrow. Always order until there are no ties.
:::

## The row before: lag
How many days passed between two visits?

```run
visits = Window.partitionBy("customer").orderBy("day")

(sales
    .filter("customer = 'Asha'")
    .withColumn("last_visit", F.lag("day").over(visits))
    .withColumn("days", F.datediff("day", "last_visit"))
    .select("day", "last_visit", "days")
    .orderBy("day")
    .show())
```

`lag` looks one row up, `lead` one row down. The first visit has no row before it, so it's empty. That's right!

## Running total
```run
per_month = (sales
    .groupBy(F.date_format("day", "yyyy-MM").alias("month"))
    .agg(F.sum(F.col("price") * F.col("quantity")).alias("revenue")))

so_far = Window.orderBy("month").rowsBetween(Window.unboundedPreceding, Window.currentRow)
per_month.withColumn("so_far", F.sum("revenue").over(so_far)).orderBy("month").show()
```

`rowsBetween` is the **frame**: from the very first row up to this one.

@art grids
{"items":[{"name":"Standing in February","head":["month","in the frame?"],"rows":[["2026-01","yes"],["2026-02","yes, that's me"],["2026-03","no, that's the future"]],"on":[0,1]}],"arrows":[]}
For an average of the last seven days you'd write rowsBetween(-6, 0).
@end

::: mistake
A window without `partitionBy` on a big table. Then *all* rows belong together, and they all go to one computer. For three months that's fine. For three crore orders it's the end of the evening.
:::

## Pocket card
| Question | Function |
|---|---|
| Number the rows | `F.row_number()` |
| Rank with gaps, without gaps | `F.rank()`, `F.dense_rank()` |
| The value before, after | `F.lag("x")`, `F.lead("x")` |
| Sum or average of the group | `F.sum("x").over(w)`, `F.avg("x").over(w)` |
| Up to here | `.rowsBetween(Window.unboundedPreceding, Window.currentRow)` |
| Last seven rows | `.rowsBetween(-6, 0)` |

### A "stupid" question: a window in the wall? Why is it called that?
Because each row looks through a small opening at its neighbours: at everybody in its group, or only at the three before. You decide how wide it's open.

## Check yourself
::: ask You want the three most expensive orders of each month. Which way?
A window with `partitionBy("month").orderBy(F.desc("total"))`, then `row_number`, then `filter("n <= 3")`.
:::
::: ask Why can't you write filter(F.row_number().over(w) == 1) directly?
A window function isn't allowed inside a filter. Make the column first with `withColumn`, then filter by it.
:::
::: ask Interview: the difference between rank, dense_rank and row_number?
After a tie, `rank` leaves a gap (1, 2, 2, 4), `dense_rank` doesn't (1, 2, 2, 3), and `row_number` gives every row its own number (1, 2, 3, 4).
:::
::: ask Interview: how do you remove duplicates and keep the newest?
`row_number` over a window, partitioned by the key and ordered by time downwards, then keep the row with number 1.
:::
::: try For each customer, add the difference between this bill and the one before.
Make `total`, then `F.lag("total").over(visits)`, then subtract. A minus means they spent less than last time.
:::

::: remember
`partitionBy` says whose rows, `orderBy` says in which order, `over` does it. The rows stay.
:::
