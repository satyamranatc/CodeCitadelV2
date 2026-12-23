# Choosing Rows and Making New Columns
part: Work with data
> select, filter, withColumn and when: the four moves behind most of your daily work.
---
At the sabzi mandi you say: "Only the red ones, and pack them in twos." You choose, and then you change. You don't touch the farmer's field while doing it. Neither does Spark.

## Pick columns with select
```run
sales.select("customer", "item", "price").show(4)
```

You can calculate right there. `F.col("price")` means "the column price", and `alias` gives the result a name.

```run
sales.select(
    "item",
    (F.col("price") * F.col("quantity")).alias("total"),
).show(4)
```

::: class
The old tables never change. Like a photocopy at the stationery shop: you write on the copy, and the original stays clean. So always keep the result: `new = old.select(...)`. If you forget the `new =`, your work is gone.
:::

## Pick rows with filter
```run
big = sales.filter((F.col("quantity") >= 3) & (F.col("pay_by") == "UPI"))
big.select("id", "customer", "item", "quantity").show()
```

`filter` and `where` are the same. You can also write the condition as SQL text, which is often easier to read:

```run
sales.filter("category = 'Drink' AND price >= 80").select("id", "customer", "price").show()
```

| You want | Write |
|---|---|
| and, or, not | `&`, `\|`, `~` |
| One of several | `F.col("item").isin("Poha", "Samosa")` |
| Between | `F.col("price").between(20, 40)` |
| Contains | `F.col("item").contains("Coffee")` |
| Starts with | `F.col("item").startswith("Cold")` |
| Is empty | `F.col("customer").isNull()` |

::: mistake
Forgetting the brackets, or writing `and`. Python then doesn't know what to do with a whole column:

```run fails
sales.filter(F.col("price") > 30 and F.col("quantity") > 1).show()
```

Write `&`, and put each condition in its own brackets.
:::

## New columns with withColumn
```run
bill = (
    sales
    .withColumn("total", F.col("price") * F.col("quantity"))
    .withColumn("gst", F.round(F.col("total") * 0.05, 2))
)
bill.select("id", "item", "total", "gst").show(4)
```

If the name exists already, the column is replaced. If it's new, it's added at the end.

## If this, then that: when
In Python you'd write `if`. For a column it's `when`, and `otherwise` for everything left over.

```run
(sales
    .withColumn("mood",
        F.when(F.col("rating") >= 4, "happy")
         .when(F.col("rating") == 3, "okay")
         .when(F.col("rating") < 3, "unhappy")
         .otherwise("said nothing"))
    .groupBy("mood").count().orderBy(F.desc("count"))
    .show())
```

@art flow
{"items":[["rating >= 4 ?","Yes: happy. Done, the rest isn't looked at"],["rating == 3 ?","Yes: okay"],["rating < 3 ?","Yes: unhappy"],["Nothing fits","Then otherwise. An empty rating lands here too"]]}
Spark takes the first line that fits, from top to bottom.
@end

::: mistake
No `otherwise`. Rows that fit nowhere then silently get an empty value, and you find it a week later in the report.
:::

## Text and dates
Some functions you'll need every week. They all live in `F`.

```run
sales.select(
    F.upper("item").alias("loud"),
    F.length("item").alias("letters"),
    F.date_format("day", "dd MMM").alias("date"),
    F.dayofweek("day").alias("weekday"),
    F.date_add("day", 7).alias("a_week_later"),
).show(3)
```

`dayofweek` counts from Sunday, which is 1. So 2 is a Monday.

| Function | What it gives |
|---|---|
| `F.year("day")`, `F.month("day")` | 2026, 3 |
| `F.datediff(end, start)` | Days between two dates |
| `F.trim("name")` | Without spaces at the ends |
| `F.concat_ws(", ", "item", "category")` | Two columns glued with a comma |
| `F.coalesce("customer", F.lit("Guest"))` | The first value that isn't empty |

`F.lit("Guest")` means the word itself. Without `lit`, Spark would look for a column called Guest.

## Rename, drop, sort
```run
(sales
    .withColumnRenamed("pay_by", "paid_with")
    .drop("rating", "category")
    .orderBy(F.desc("price"), "id")
    .show(3))
```

## Pocket card
| Task | Command |
|---|---|
| Choose columns | `df.select("a", "b")` |
| Choose rows | `df.filter(F.col("a") > 5)` |
| Add or change | `df.withColumn("c", F.col("a") * 2)` |
| If and else | `F.when(cond, x).otherwise(y)` |
| Rename | `df.withColumnRenamed("old", "new")` |
| Remove | `df.drop("a")` |
| Sort | `df.orderBy(F.desc("a"))` |

### A "stupid" question: I wrote withColumn, and the new column isn't there!
You didn't catch it. The old table never changes, you get a *new* one. `df = df.withColumn(...)`. Everybody forgets that, at least once a week.

## Check yourself
::: ask You wrote sales.withColumn("x", F.lit(1)) and x isn't in sales. Why?
DataFrames never change. `withColumn` gives back a new one. Write `sales = sales.withColumn(...)`.
:::
::: ask What's the difference between "Guest" and F.lit("Guest")?
In many functions a plain text means a column name. `F.lit` says: take this value itself.
:::
::: ask Interview: withColumn or select for thirty new columns?
One `select` (or `withColumns` with a dictionary). Thirty calls of `withColumn` make thirty nested steps in the plan, and planning itself gets slow.
:::
::: ask Interview: where and filter, which is faster?
Neither. `where` is another name for `filter`.
:::
::: try Give every order a size: "party" from 4 pieces, "normal" for 2 or 3, "single" for 1. Count each.
Use `F.when(F.col("quantity") >= 4, "party").when(F.col("quantity") >= 2, "normal").otherwise("single")`, then `groupBy("size").count()`.
:::

::: remember
`select` for columns, `filter` for rows, `withColumn` for new values, `when` for decisions. And keep the result.
:::
