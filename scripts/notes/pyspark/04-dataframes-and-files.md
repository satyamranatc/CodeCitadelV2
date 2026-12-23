# DataFrames: Reading Files and Looking Inside
part: Work with data
> What a DataFrame is, how to read CSV, JSON and Parquet, and why you should say the types yourself.
---
A book with 900 pages is too heavy for one bag. So nine friends each take a hundred pages. It's still *one* book, and if you ask, "What's on page 412?", the right friend answers. A Spark DataFrame is such a book.

## A table that lives in many places
A **DataFrame** is a table with named columns, and every column has a type. It feels like a pandas table. The difference: its rows may lie on fifty computers, and you hold only the plan.

```run
sales.show(5)
```

`show()` prints 20 rows if you don't give a number. Long text is cut off at 20 letters. `show(truncate=False)` shows all of it.

## Four questions for every new table
Before you do anything clever, ask these:

```run
sales.printSchema()                 # which columns, which types?
print("rows:", sales.count())       # how many?
print("columns:", len(sales.columns))
sales.select("price", "quantity", "rating").summary("count", "min", "max").show()
```

Look at the first line of the last table. 20 prices, but only 16 ratings. Four orders have no rating. You found your first gap in the data, in one minute.

`nullable = true` only means: this column *may* be empty.

## Reading a CSV file
Here's a small file as it might come from a shop:

```text file=shops.csv
shop,city,opened,seats
Palasia,Indore,2024-03-01,40
Rajwada,Indore,2025-07-15,25
MP Nagar,Bhopal,2026-01-10,60
```

```run
shops = spark.read.csv("shops.csv", header=True)
shops.printSchema()
```

Everything is text! CSV has no types, so Spark doesn't guess. You have two ways out.

**Let Spark guess**, with `inferSchema=True`. Fine for a first look.

**Say it yourself.** That's what you do in real work:

```run
shops = spark.read.csv("shops.csv", header=True, schema="shop string, city string, opened date, seats int")
shops.printSchema()
shops.show()
```

::: mistake
`inferSchema=True` in a job that runs every night. Spark has to read the file one extra time to guess, and one odd file with "n/a" turns your number column into text. Everything after it breaks. Guess while you explore, be exact when it counts.
:::

::: class
Guests at the door of a wedding. Without a list, the guard looks at everyone and guesses which side they belong to. With a list he only ticks the names. It's faster, and a stranger is noticed.
:::

## CSV, JSON or Parquet?
```run
sales.write.mode("overwrite").parquet("out/sales")
back = spark.read.parquet("out/sales")
print(back.count(), "orders came back")
print(back.dtypes[1], back.dtypes[5])
```

The types are still there. **Parquet** remembers them, and it stores the data column by column.

@art compare
{"left":{"title":"CSV","sub":"Row by row","points":["Everyone can open it","No types, everything is text","To read one column, the whole file is read"]},"right":{"title":"Parquet","sub":"Column by column","points":["Made for programs, not for eyes","Types are inside","Reads only the columns you need, and is packed small"]}}
CSV to receive from others, Parquet for everything you store yourself.
@end

| You want to read | Command |
|---|---|
| CSV | `spark.read.csv("a.csv", header=True)` |
| JSON, one object on each line | `spark.read.json("a.json")` |
| One big JSON list | `spark.read.json("a.json", multiLine=True)` |
| Parquet | `spark.read.parquet("folder")` |
| All files of a folder | `spark.read.csv("2026-03/*.csv", header=True)` |

### Why did I get a folder and not a file?
Because several workers write at the same time, each its own part. In the folder you find `part-00000...`, `part-00001...` and an empty file `_SUCCESS`, which says: finished, nothing is missing. To read, you name the folder, and Spark takes all the parts.

## Back to Python
Sometimes you need a value in your program, not on the screen.

```run
first = sales.orderBy("id").first()
print(first["customer"], "bought", first["quantity"], first["item"])

few = sales.filter("price = 80").select("customer").collect()
print([row.customer for row in few])
```

`collect()` brings **all** rows to the driver. With three rows that's fine.

::: mistake
`collect()` or `toPandas()` on a big table. Fifty computers throw everything into the lap of one, and the driver dies of *out of memory*. Filter or group first, or take only a few with `take(10)`.
:::

## Pocket card
| Task | Command |
|---|---|
| A few rows | `df.show(5)` |
| Columns and types | `df.printSchema()` |
| Number of rows | `df.count()` |
| Min, max, average | `df.summary().show()` |
| Read with types | `spark.read.csv(path, header=True, schema="a int, b string")` |
| Save | `df.write.mode("overwrite").parquet(path)` |

### A "stupid" question: why can't I look at row 5?
Because nobody knows which one that is. The rows lie on many computers, and there's no first one until you sort. Ask for what you *mean* instead: the newest, the dearest.

## Check yourself
::: ask Your price column is suddenly a string. What probably happened?
It came from a CSV without a schema, or a single odd value such as "n/a" made Spark guess text.
:::
::: ask What does mode("overwrite") do, and what happens without it?
It replaces what's there. Without it, Spark refuses to write if the folder already exists. `append` adds to it.
:::
::: ask Interview: why is Parquet better than CSV for analytics?
It's stored by column, so a query reads only what it needs. It's compressed, it keeps the types, and it stores the smallest and largest value of each block, so whole blocks can be skipped.
:::
::: ask Interview: DataFrame or RDD?
An RDD is the older, lower layer: a spread-out list of Python or Java objects. Spark can't look inside your functions, so it can't optimise them. Use DataFrames, and know that RDDs are underneath.
:::
::: try Read shops.csv with inferSchema=True and compare the types with ours.
Look at `opened` and `seats`. Spark guesses well here. Now write "many" as the seats of one shop and try again.
:::

::: remember
Look first: schema, count, a few rows. Give the types yourself, and store in Parquet.
:::
