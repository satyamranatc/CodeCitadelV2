# Cleaning Messy Data
part: Work with data
> Repeated rows, empty cells, "twenty" instead of 20, and four ways to spell Indore. How to fix it without losing anything.
---
## What really arrives
In tutorials data is clean. In life it looks like this. Somebody typed the café's orders into a sheet:

```text file=typed.csv
id,city,item,amount,ordered_at
1,Indore,Masala Chai,40,2026-03-01 09:15:00
2, indore,Samosa,60,2026-03-01 09:40:00
2, indore,Samosa,60,2026-03-01 09:40:00
3,INDORE,Poha,thirty,2026-03-01 10:05:00
4,Bhopal,,80,2026-03-02 11:00:00
5,Bhopal,Cookie,-25,2026-03-02 12:30:00
6,,Samosa,15,yesterday
```

Find the problems yourself before you read on. There are six kinds.

@art family
{"items":[["Repeated","The same order came twice","Id 2","dropDuplicates"],["Badly written","Spaces and capitals","Three times Indore","trim, initcap"],["Wrong type","A word where a number belongs","thirty","try_cast"],["Empty","Nothing there","The item of order 4","fillna, or a question"],["Impossible","A number that can't be","Minus 25 rupees","filter"],["No real date","Only a human understands it","yesterday","try_to_timestamp"]]}
Nearly every dirty file in the world is a mix of these six.
@end

## Rule one: read everything as text
```run
raw = spark.read.csv("typed.csv", header=True)
raw.show()
```

Sounds wrong after the last chapter? There you knew the file was clean. A dirty file you first read as text, so nothing gets lost at the door. Then you change the types yourself, and you see what doesn't fit.

## Repeated rows
```run
raw = spark.read.csv("typed.csv", header=True)
print("before:", raw.count())
print("after:", raw.dropDuplicates(["id"]).count())
```

`dropDuplicates(["id"])` keeps one row for each id. Without a list it only removes rows where *everything* is the same.

::: mistake
Which of the repeated rows stays? Spark doesn't promise anything. If the later one is the right one, you must say so. That's done with a window function, in chapter 9.
:::

## Text that means the same
```run
raw = spark.read.csv("typed.csv", header=True)
raw.select("city", F.initcap(F.trim("city")).alias("clean")).distinct().orderBy("clean").show()
```

`trim` cuts the spaces at the ends, `initcap` makes the first letter large. Three spellings became one. Without this, your report would have three cities called Indore.

## Text to number: cast or try_cast?
```run fails
raw = spark.read.csv("typed.csv", header=True)
raw.select(F.col("amount").cast("int")).show()
```

One word, and the whole job stops. Since Spark 4, `cast` is strict. That's good: earlier versions put in an empty value and said nothing, and nobody noticed.

If you *expect* bad values, use `try_cast`. What doesn't fit becomes empty, and the job goes on:

```run
raw = spark.read.csv("typed.csv", header=True)
raw.select(
    "id", "amount",
    F.col("amount").try_cast("int").alias("number"),
    F.try_to_timestamp("ordered_at").alias("time"),
).dropDuplicates(["id"]).orderBy("id").show()
```

::: class
The security check at the airport. `cast` is the officer who closes the whole airport because of one bottle. `try_cast` puts the bottle aside and lets the queue move. But then somebody has to look at the things put aside!
:::

## Empty is not zero
An empty cell is called `NULL`. It means: *we don't know*. That's something else than 0, and something else than "".

```run
print("rating is 5:    ", sales.filter("rating = 5").count())
print("rating is not 5:", sales.filter("rating <> 5").count())
print("rating is empty:", sales.filter("rating IS NULL").count())
```

6 and 10 are only 16. The four empty ones are in neither group, because "is unknown different from 5?" has only one honest answer: unknown.

What you can do with empty cells:

| Way | Command | When |
|---|---|---|
| Leave them | nothing | Often the honest choice |
| Fill | `df.fillna({"customer": "Guest"})` | When you really know what empty means |
| Remove the row | `df.dropna(subset=["item"])` | When the row is worth nothing without it |

```run
sales.fillna({"customer": "Guest"}).filter("customer = 'Guest'").select("id", "customer", "item", "rating").show()
```

::: mistake
Filling an empty rating with 0. Suddenly the average falls, and the café looks terrible, only because four guests didn't rate. `avg` leaves empty values out by itself. Let it.
:::

## Never throw away silently
Now everything together. The good rows go on. The bad ones go into their own table, with a reason.

```run
raw = spark.read.csv("typed.csv", header=True)

tidy = (
    raw.dropDuplicates(["id"])
    .withColumn("city", F.initcap(F.trim("city")))
    .withColumn("amount", F.col("amount").try_cast("int"))
    .withColumn("ordered_at", F.try_to_timestamp("ordered_at"))
    .withColumn("problem",
        F.when(F.col("amount").isNull(), "amount is no number")
         .when(F.col("amount") <= 0, "amount too small")
         .when(F.col("ordered_at").isNull(), "no real date")
         .when(F.col("item").isNull(), "item missing"))
)

good = tidy.filter("problem IS NULL").drop("problem")
bad = tidy.filter("problem IS NOT NULL")
good.orderBy("id").show()
bad.select("id", "problem").orderBy("id").show(truncate=False)
```

Two good rows, four with a reason. Now you can call the shop and ask. And if someone wants to know where order 5 went, you have an answer.

## Pocket card
| Problem | Medicine |
|---|---|
| Same row twice | `dropDuplicates(["id"])` |
| Spaces, capitals | `F.initcap(F.trim("city"))` |
| Text to number, bad values possible | `F.col("x").try_cast("int")` |
| Text to time | `F.try_to_timestamp("x")` |
| Fill empty | `fillna({"customer": "Guest"})` |
| Remove empty | `dropna(subset=["item"])` |
| Replace | `df.replace("Bombay", "Mumbai", subset=["city"])` |

### A "stupid" question: why is everything text at first? Spark can guess!
It can, and to do so it must read the whole file once extra. And it guesses wrong as soon as someone types "ten". Read it as text, then decide yourself.

## Check yourself
::: ask filter("rating <> 5") loses the orders without a rating. How do you keep them?
Say it: `filter("rating <> 5 OR rating IS NULL")`.
:::
::: ask Money: int, double or decimal?
`decimal(12,2)`, or whole paise as a number. `double` stores 0.1 only roughly, and over millions of rows the paise go wrong.
:::
::: ask Interview: how do you handle bad records in a pipeline?
Read as text, convert with `try_cast`, separate rows that break a rule, store them with a reason, and count them. If there are far more than usual, stop the job and raise an alarm.
:::
::: ask Interview: what changed with casts in Spark 4?
ANSI mode is on by default. A bad cast or an overflow raises an error instead of giving `NULL`. `try_cast` gives the old, forgiving behaviour where you want it.
:::
::: try In typed.csv, treat a missing city as a problem too.
Add `.when(F.col("city").isNull(), "city missing")`. Order 6 now has two problems, but `when` only names the first. How would you list all of them? A hint: one column for each check.
:::

::: remember
Read as text, convert carefully, put bad rows aside with a reason. Empty means "we don't know", not zero.
:::
