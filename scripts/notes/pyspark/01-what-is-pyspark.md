# What PySpark Is and When You Need It
part: The idea
> One computer is full. What now? How many computers can share one job, and when you shouldn't bother.
---
## When one computer isn't enough
Your café has one shop and 20 orders a day. A sheet is enough. Then it becomes 3,000 shops, and every night a file with 5 crore orders arrives.

You double-click the file. The laptop thinks for a while, the fan gets loud, and then: *out of memory*.

There are two ways out. You buy a bigger computer, and next year a bigger one again. Or you take many ordinary computers and let them **share** the work.

::: class
10,000 answer sheets after the board exam. One teacher needs weeks. So the head examiner makes bundles of 100, gives them to 100 teachers, and at the end adds up the lists. No teacher ever sees all the sheets, and still the result is complete.
:::

**Apache Spark** is that head examiner. It cuts the data into bundles, hands them out, and puts the answers together. **PySpark** is how you give it orders in Python.

@art flow
{"items":[["Cut","A big file becomes many small slices"],["Share","Every computer works on its own slices, all at the same time"],["Combine","The small answers become one big answer"]]}
Nearly everything Spark does is some form of these three steps.
@end

## What it looks like
Here are the café's orders, and the question: how much did each kind of thing bring in?

```run
(sales
    .withColumn("total", F.col("price") * F.col("quantity"))
    .groupBy("category")
    .agg(F.sum("total").alias("revenue"))
    .orderBy("category")
    .show())
```

Read it aloud, from top to bottom: take the sales, work out a total, group by category, add up, sort, show. You already know these ideas from SQL or pandas.

And now the nice part. These lines stay the same for 20 orders and for 20 crore. Only the number of computers behind them changes.

## pandas or PySpark?
@art compare
{"left":{"title":"pandas","sub":"One cook in a kitchen","points":["Works on one computer","The data should fit into memory","Answers at once, great for trying things"]},"right":{"title":"PySpark","sub":"A wedding caterer with fifty cooks","points":["Works on one computer or on hundreds","Data can be far bigger than memory","Needs some seconds just to get going"]}}
You don't call the caterer to make one omelette.
@end

::: mistake
"PySpark is always faster." With a small file it's *slower*. Organising the helpers takes time, and with 20 rows there's nothing to share. If your data fits comfortably into memory, stay with pandas and be happy.
:::

A simple rule for beginners:

| Your data | Use |
|---|---|
| Fits into memory easily | pandas, or SQL |
| Too big for memory, or grows every day | PySpark |
| Already lives in Databricks or a data lake | PySpark or Spark SQL |

## What companies use it for
- **ETL**, the big one. *Extract, transform, load*: fetch raw data, clean it, and store it ready for reports. Every night, without anybody watching.
- **Reports over a long time**: five years of payments, by city and month.
- **Streams**: orders that keep arriving all day, counted while they come in.
- **Machine learning** on big tables, with Spark's own library MLlib.

We build a complete ETL job in chapter 11. Everything before it is what you need to understand it.

### Is Spark a database?
No. Spark **works** on data, it doesn't **keep** it. The files lie somewhere else: on your disk, in Amazon S3, in a data warehouse. Spark reads them, does its job, writes the result, and goes home.

## How to use these notes
All examples use the same small café: 20 orders in a table called `sales`. If you've read our SQL notes, you know Asha, Ravi and the masala chai already.

Every example was really run, and you see what Spark printed. The **copy button** also copies the café's tables, so you can paste an example into an empty notebook and it works.

## Pocket card
| Word | In one line |
|---|---|
| **Spark** | A program that spreads one job over many computers |
| **PySpark** | Spark, spoken in Python |
| **Cluster** | A group of computers that work together |
| **ETL** | Fetch, clean, store. The daily work of a data engineer |

### A "stupid" question: my data fits into Excel. Am I wrong here?
Not wrong, only early. For your data pandas is quicker, honestly. But the job ads for data engineers say Spark, and you can learn it with twenty rows.

## Check yourself
::: ask You have an Excel file with 4,000 students. pandas or PySpark?
pandas. 4,000 rows are tiny. Spark would need longer to start than pandas needs for everything.
:::
::: ask Where does Spark store your data?
Nowhere for good. It reads from files or databases, works on the data, and writes the result back to files or databases.
:::
::: ask Interview: what's the difference between Spark and PySpark?
Spark is the engine, written mostly in Scala, and it runs on Java. PySpark is its Python interface. You write Python, and the engine does the heavy work.
:::
::: ask Interview: why not simply buy a bigger computer?
That works up to a limit, and big machines get expensive fast. With a cluster you add another ordinary machine when the data grows. If one fails, the others go on.
:::
::: try Think of something in your college where a job is cut, shared and combined.
Counting votes in an election, checking exam papers, counting the canteen's stock. Say who cuts, who shares, and who adds up at the end. In the next chapter these people get their Spark names.
:::

::: remember
Spark cuts the data, shares the work, and combines the answers. Small data? Use pandas.
:::
