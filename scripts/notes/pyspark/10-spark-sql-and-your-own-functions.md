# Spark SQL and Your Own Functions
part: Work with data
> You know SQL? Then you know half of Spark. And what to do when no ready-made function fits.
---
## The same thing, in SQL
Give a DataFrame a name, and you can ask it in SQL:

```run
sales.createOrReplaceTempView("sales")

spark.sql("""
    SELECT item, SUM(price * quantity) AS revenue
    FROM sales
    GROUP BY item
    HAVING revenue >= 100
    ORDER BY revenue DESC
""").show()
```

The answer is a DataFrame again. So you can mix: a hard question in SQL, the rest in Python.

The view is only a name, not a copy. It's gone when your program ends.

## Which one is faster?
Neither. Both go through the same optimizer and end up as the same plan.

@art flow
{"items":[["You write","SQL, or DataFrame code. It doesn't matter"],["Catalyst","Looks for the shortest way: fewer columns, filter early"],["Plan","The same steps in the end"],["Executors","Do the work"]]}
So take the one that your team can read more easily.
@end

::: class
You tell the auto driver in Hindi or in English: "Rajwada, please." The road he takes is the same.
:::

| SQL is nicer for | Python is nicer for |
|---|---|
| One question with joins and groups | Many small steps with names |
| People who come from databases | Loops, functions, tests |
| Copying a query from a report | The same step for 40 columns |

### Small pieces of SQL inside Python
`selectExpr` and `F.expr` take SQL in the middle of your code:

```run
sales.selectExpr("item", "price * quantity AS total", "upper(pay_by) AS paid").show(3)
```

## A step with a name
When a chain gets long, cut it into functions. Each takes a DataFrame and gives one back. `transform` puts them in a row:

```run
def with_total(df):
    return df.withColumn("total", F.col("price") * F.col("quantity"))

def only(kind):
    return lambda df: df.filter(F.col("category") == kind)

(sales
    .transform(with_total)
    .transform(only("Snack"))
    .agg(F.sum("total").alias("snack_revenue"))
    .show())
```

Now each step can be tested alone, with three rows, on your laptop. That's what separates a script from a job people trust.

## Your own function: the UDF
Sometimes nothing in `F` fits. Then you write a **user-defined function**:

```run
from pyspark.sql.functions import udf

@udf("string")
def token(name, number):
    return f"{name[:2].upper()}-{number:03d}" if name else "GUEST"

sales.select("customer", "id", token("customer", "id").alias("token")).show(5)
```

You have to say what comes back: `"string"`. And think of the empty value, because Python crashes at `None[:2]`.

## Why you should avoid it
For Spark, your function is a closed box. It can't look inside, so it can't improve anything. And every row has to walk from Java to Python and back.

@art compare
{"left":{"title":"Your own UDF","sub":"A guest cook","points":["Every plate is carried out and back in","Spark can't see what's happening","Only when nothing else works"]},"right":{"title":"Function from F","sub":"The own kitchen","points":["Stays where the data is","Spark understands and improves it","Several hundred are ready"]}}
Before you write a UDF, search the list of functions for five minutes. It's nearly always there.
@end

Here's the same token without a UDF:

```run
(sales
    .withColumn("token", F.when(F.col("customer").isNull(), "GUEST").otherwise(
        F.concat(F.upper(F.substring("customer", 1, 2)), F.lit("-"), F.format_string("%03d", "id"))))
    .select("customer", "id", "token")
    .show(5))
```

::: mistake
A UDF for upper case, for a difference of dates, for if and else. All of that is in `F`. In many slow PySpark jobs, a small harmless UDF is the reason.
:::

If you really need Python, for example for a library, there's a middle way: `pandas_udf`. It gets whole columns at once instead of single rows, so far fewer plates are carried. It needs `pip install pandas pyarrow`.

## Pocket card
| Task | Command |
|---|---|
| Name a table | `df.createOrReplaceTempView("sales")` |
| Ask in SQL | `spark.sql("SELECT ...")` |
| SQL inside Python | `F.expr("price * 2")`, `df.selectExpr(...)` |
| Put steps in a row | `df.transform(step)` |
| Your own function | `@udf("string")` |
| Faster, with whole columns | `@pandas_udf("string")` |

### A "stupid" question: SQL or Python, which do professionals use?
Both, in the same file. Joining and grouping often read more nicely in SQL, long chains of steps in Python. It becomes the same plan either way.

## Check yourself
::: ask You close the notebook. Is the view "sales" still there tomorrow?
No. A temp view lives as long as the session. To keep a table, write it, for example with `df.write.saveAsTable("sales")`.
:::
::: ask Your UDF returns a number, but the column is empty everywhere. Why?
You probably named the wrong type. If you promise `"int"` and your function returns `2.5` or a text, Spark says nothing and puts in `NULL`.
:::
::: ask Interview: why are Python UDFs slow?
Rows are packed up, sent from the JVM to a Python process, and sent back. And the optimizer can't look inside, so it can't push filters or skip columns through it.
:::
::: ask Interview: is Spark SQL slower than the DataFrame API?
No. Both become the same plan in the Catalyst optimizer.
:::
::: try Write chapter 7's "revenue by month and category" in SQL.
`SELECT date_format(day, 'yyyy-MM') AS month, category, SUM(price * quantity) AS revenue FROM sales GROUP BY 1, 2 ORDER BY 1, 2`. Compare the numbers.
:::

::: remember
SQL or Python: same plan, same speed. A ready function from `F` first, your own UDF last.
:::
