# Cheat Sheet, Your Own Project and Interview Questions
part: The real job
> Everything on one page, a project for your resume, and the questions you'll really be asked.
---
## The cheat sheet
### Start, read, write
| Task | Command |
|---|---|
| Start | `spark = SparkSession.builder.appName("x").getOrCreate()` |
| Read CSV | `spark.read.csv(p, header=True, schema="id int, name string")` |
| Read Parquet | `spark.read.parquet(p)` |
| Write | `df.write.mode("overwrite").partitionBy("day").parquet(p)` |
| Look | `df.show()`, `df.printSchema()`, `df.count()` |

### Change
| Task | Command |
|---|---|
| Columns | `df.select("a", F.col("b") * 2)` |
| Rows | `df.filter((F.col("a") > 1) & (F.col("b") == "x"))` |
| New column | `df.withColumn("c", F.when(F.col("a") > 1, "big").otherwise("small"))` |
| Repeated rows | `df.dropDuplicates(["id"])` |
| Empty cells | `df.fillna({"a": 0})`, `df.dropna(subset=["a"])` |
| Careful type | `F.col("a").try_cast("int")` |

### Bring together
| Task | Command |
|---|---|
| Group | `df.groupBy("a").agg(F.sum("b").alias("total"))` |
| Join | `a.join(b, on="id", how="left")` |
| Without a partner | `a.join(b, on="id", how="left_anti")` |
| Below each other | `a.unionByName(b)` |
| Latest row for each | `F.row_number().over(Window.partitionBy("id").orderBy(F.desc("day")))`, then keep 1 |
| SQL | `df.createOrReplaceTempView("t")`, `spark.sql("...")` |

### Fast
| Task | Command |
|---|---|
| See the plan | `df.explain()` |
| Small table | `F.broadcast(small)` |
| Use it twice | `df.cache()`, later `df.unpersist()` |
| Fewer files | `df.coalesce(4)` |

## Three questions, one after another
Do these without looking up. The answers are what Spark says for our café.

**1. The best customer of each area**

```run
spent = (sales
    .groupBy("customer")
    .agg(F.sum(F.col("price") * F.col("quantity")).alias("spent")))

best = Window.partitionBy("area").orderBy(F.desc("spent"))
(customers
    .join(spent, on="customer")
    .filter("area IS NOT NULL")
    .withColumn("place", F.row_number().over(best))
    .filter("place = 1")
    .select("area", "customer", "spent")
    .orderBy("area")
    .show())
```

**2. The share of each category**

```run
all_rows = Window.partitionBy()
(sales
    .groupBy("category")
    .agg(F.sum(F.col("price") * F.col("quantity")).alias("revenue"))
    .withColumn("percent", F.round(100 * F.col("revenue") / F.sum("revenue").over(all_rows), 1))
    .orderBy("category")
    .show())
```

**3. Customers who came in January and in March, but not in February**

```run
months = sales.select("customer", F.month("day").alias("m")).dropna().distinct()
jan, feb, mar = (months.filter(F.col("m") == n).select("customer") for n in (1, 2, 3))
jan.join(mar, "customer", "left_semi").join(feb, "customer", "left_anti").show()
```

## A project for your resume
Take the pipeline from chapter 11 and make it your own. Not another café! Take data that interests you: cricket matches, trains, weather, movies. `kaggle.com` and `data.gov.in` have plenty.

@art order
{"items":["Find a file with at least one lakh rows, and look at it for half an hour","Write down three questions somebody would really ask","Bronze: keep it as it came","Silver: clean it, and store the bad rows with a reason","Gold: one small table for each question","Run it on Databricks Free Edition, every night","A README with a drawing, the numbers, and what you'd do next"]}
Step 7 is the one most people leave out. It's also the one a recruiter reads.
@end

::: class
In the interview nobody asks how many tutorials you've watched. They ask: "What went wrong, and what did you do?" If you built it yourself, you have three stories. If you copied it, you have none.
:::

## The big interview questions
::: ask Explain Spark in one minute.
Spark is an engine that works on big data with many computers. A driver makes the plan, executors work on partitions in parallel. Transformations are lazy, an action starts the work, and Catalyst improves the plan first. If a machine fails, the lineage lets Spark compute the lost part again.
:::
::: ask What happens when you call df.count()?
An action, so a job starts. Catalyst makes a physical plan. It's split into stages at each shuffle, and each stage into one task per partition. Every task counts its rows, and a last small stage adds the counts and gives the driver one number.
:::
::: ask Narrow and wide transformations?
Narrow: each output partition needs only one input partition, like `filter`. Wide: it needs rows from many, like `groupBy`, so there's a shuffle and a new stage.
:::
::: ask cache or persist?
Both keep a result. `cache()` uses the standard storage level, for DataFrames memory and then disk. With `persist(level)` you choose the level yourself.
:::
::: ask One of 200 tasks runs forever. What do you do?
That smells of skew. Look into the Spark UI at the sizes of the tasks, count the rows for each key, treat the empty or huge key separately, check that AQE is on, broadcast the other table if it's small, and use salting last.
:::
::: ask How do you make sure that a pipeline doesn't count anything twice?
A key for each row, `dropDuplicates` or `row_number`, writing with overwrite for each partition or with `MERGE`, and a comparison of the numbers at the end.
:::
::: ask Hadoop MapReduce or Spark?
MapReduce writes to disk after every step. Spark keeps data in memory where it can and plans many steps together, so it's much faster for jobs with several steps. Spark can still use Hadoop's storage HDFS and its cluster manager YARN.
:::
::: ask When would you not use Spark?
When the data fits into one computer, when the answer must come within milliseconds as in an app, or when many single rows are changed all the time. That's the work of a database.
:::

## Ten small traps
1. A `DataFrame` never changes. Keep the result.
2. `&` and `|` with brackets, not `and` and `or`.
3. `show()` is for eyes. It gives nothing back, so never write `df = df.show()`.
4. Empty isn't equal to empty, and `<> 5` leaves out the empty ones.
5. Count the rows before and after every join.
6. No `collect()` on big data.
7. `orderBy` in the middle of a job is wasted. Sort at the end.
8. Money is `decimal`.
9. A window without `partitionBy` puts everything on one machine.
10. The first run is always with ten rows that you can check by hand.

### A "stupid" question: can I get a job without ever having seen a real cluster?
Yes, if you can explain what would happen on one. Build a project, run it on your laptop, and be able to say *why* you partitioned it like that. That's rarer than a certificate.

## Check yourself
::: ask You write result = df.groupBy("item").count().show() and then result.filter(...). What happens?
An error: `'NoneType' object has no attribute 'filter'`. `show()` prints and gives back nothing. Make the DataFrame first, then call `show()` on it.
:::
::: try Say each answer from "The big interview questions" aloud, without reading.
If you get stuck, go back to that chapter: 2 for the inside, 8 for joins, 13 for speed. Two rounds, one today and one in three days.
:::

::: remember
You can cut, share and combine. That's all Spark is. Now build something with it, and break it a few times.
:::
