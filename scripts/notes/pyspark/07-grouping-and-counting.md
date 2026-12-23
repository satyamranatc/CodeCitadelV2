# Grouping, Counting and Adding Up
part: Work with data
> groupBy and agg: how twenty orders, or twenty crore, become five lines your boss understands.
---
## From many rows to few
"Which item sells best?" Nobody wants to read 20 orders for that. You make a pile for each item and count the piles.

```run
sales.groupBy("item").count().orderBy(F.desc("count"), "item").show()
```

@art flow
{"items":[["groupBy(\"item\")","One pile for each item"],["agg(...)","One number out of each pile"],["orderBy(...)","The piles in the order you like"]]}
Grouping without a calculation is only half a sentence. Spark waits for the second half.
@end

::: class
The evening count in the café: all ten-rupee coins on one pile, all twenties on another. First sort into piles, then count each. Nobody counts coins mixed together.
:::

## Several answers at once with agg
```run
(sales
    .withColumn("total", F.col("price") * F.col("quantity"))
    .groupBy("category")
    .agg(
        F.count("*").alias("orders"),
        F.sum("quantity").alias("pieces"),
        F.sum("total").alias("revenue"),
        F.round(F.avg("rating"), 2).alias("stars"),
    )
    .orderBy("category")
    .show())
```

Give each result a name with `alias`. Otherwise the column is called `sum(total)`, and that's awkward to use later.

| Function | What it gives |
|---|---|
| `F.count("*")` | Number of rows |
| `F.count("rating")` | Rows where rating isn't empty |
| `F.countDistinct("customer")` | How many different ones |
| `F.sum`, `F.avg`, `F.min`, `F.max` | What you expect |
| `F.collect_set("item")` | All different values as a list |

## Three kinds of counting
This is a favourite interview question, so look closely:

```run
sales.agg(
    F.count("*").alias("rows"),
    F.count("customer").alias("with_name"),
    F.countDistinct("customer").alias("different_people"),
).show()
```

20 orders. In 18 there's a name. And they come from 7 people.

::: mistake
Mixing up "orders" and "customers" in a report. "We had 20 customers" sounds nice and is wrong. Always ask: am I counting rows, or different people?
:::

## Two groups, and filtering afterwards
```run
(sales
    .withColumn("month", F.date_format("day", "yyyy-MM"))
    .groupBy("month", "category")
    .agg(F.sum(F.col("price") * F.col("quantity")).alias("revenue"))
    .filter("revenue >= 200")
    .orderBy("month", "category")
    .show())
```

A filter **before** the group removes rows. A filter **after** it removes groups. In SQL they have two names, `WHERE` and `HAVING`. Here it's the same word, only at another place.

## Counting only some rows
How much of the revenue came through UPI? You don't need two questions. Put a `when` inside the sum:

```run
total = F.col("price") * F.col("quantity")
(sales
    .groupBy("category")
    .agg(
        F.sum(total).alias("all"),
        F.sum(F.when(F.col("pay_by") == "UPI", total)).alias("by_upi"),
    )
    .withColumn("percent", F.round(100 * F.col("by_upi") / F.col("all"), 1))
    .orderBy("category")
    .show())
```

## Rows to columns with pivot
Months down, payment ways across. That's how people like to read it.

```run
(sales
    .withColumn("month", F.date_format("day", "yyyy-MM"))
    .groupBy("month")
    .pivot("pay_by", ["UPI", "Card", "Cash"])
    .count()
    .fillna(0)
    .orderBy("month")
    .show())
```

Give `pivot` the list of values if you know them. Otherwise Spark has to walk through all the data once, only to find out which columns there will be.

## What happens inside
You know the shuffle from chapter 2. Spark is clever here: every slice first counts for itself, and only these small results travel.

@art flow
{"items":[["Each slice counts alone","Slice 1: chai 2, samosa 1. Slice 2: chai 2, poha 1"],["Shuffle","Only the small counts travel, not the orders"],["Add up","Chai 2 + 2 = 4"]]}
That's why sum and count are cheap even for crores of rows. collect_set is not: there everything has to travel.
@end

## Pocket card
| Question | Command |
|---|---|
| How many each? | `df.groupBy("item").count()` |
| Several numbers | `df.groupBy("a").agg(F.sum("x"), F.avg("y"))` |
| Whole table | `df.agg(F.sum("x"))` |
| How many different? | `F.countDistinct("customer")` |
| Only large groups | `.filter("revenue > 200")` after `agg` |
| Columns out of values | `.pivot("pay_by", [...])` |

### A "stupid" question: is it slow because I have too little data?
Yes, funnily enough! With twenty rows Spark spends its time organising. Nobody hires a wedding caterer for two cups of chai.

## Check yourself
::: ask count("*") says 20, count("rating") says 16. Is something broken?
No. Four orders have no rating. `count` of a column leaves out empty values.
:::
::: ask You want the average of all ratings, where empty means 0. Is avg("rating") right?
No, it leaves them out. If empty really means 0, write `F.avg(F.coalesce("rating", F.lit(0)))`. But think twice whether it does.
:::
::: ask Interview: how is groupBy executed in Spark?
Each partition makes partial results first. These are shuffled by the key, so the same keys meet, and then combined into the final result.
:::
::: ask Interview: countDistinct is slow on huge data. What now?
`approx_count_distinct`. It's usually within about 5% of the truth and needs very little memory. For a dashboard that's fine.
:::
::: try Who spent the most? Name, number of orders, and rupees, the biggest first.
`groupBy("customer")`, then `agg` with `F.count("*")` and `F.sum(F.col("price") * F.col("quantity"))`, then `orderBy(F.desc(...))`. And what do you do with the orders without a name?
:::

::: remember
`groupBy` makes the piles, `agg` counts them. Filter before for rows, filter after for groups.
:::
