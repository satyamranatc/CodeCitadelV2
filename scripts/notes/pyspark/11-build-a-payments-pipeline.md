# Project: A Payments Pipeline
part: The real job
> The main use of PySpark, start to finish: raw payments come in at night, a clean report is ready in the morning.
---
## What the boss wants
Your café now takes payments online. Every night the payment company sends a file. Every morning at eight the boss wants to know: how much came in yesterday, in which city, and how many payments failed?

You could do it by hand in Excel. Once. But this is every day, and in a year the file is 100 times as big. So you build a **pipeline**: a program that does the same steps every night while you sleep.

@art flow
{"items":[["1. Bronze: raw","Exactly what arrived. Never changed, never deleted"],["2. Silver: clean","No repeats, right types, bad rows put aside"],["3. Gold: ready","Small tables that answer a question"],["Report","The boss opens it at eight"]]}
Bronze, silver, gold. You'll hear these three words in every data team. It's called the medallion design.
@end

::: class
A kitchen. The vegetables as they came from the market (bronze). Washed and cut (silver). The dish on the plate (gold). If the dish goes wrong, you don't go to the market again. You still have the vegetables.
:::

## The file that arrives
Ten payments, small enough to check by hand. That's how you should always begin.

```text file=raw/payments.csv
payment_id,customer,city,method,status,amount,created_at
P001,Asha,Indore,UPI,success,240.00,2026-03-01 09:15:00
P002,Ravi,Indore,Card,success,560.50,2026-03-01 09:40:00
P002,Ravi,Indore,Card,success,560.50,2026-03-01 09:40:00
P003,Meera,Bhopal,UPI,failed,120.00,2026-03-01 10:05:00
P004,Kabir,Bhopal,UPI,success,error,2026-03-01 11:20:00
P005,Neha,Indore,UPI,success,99.50,2026-03-02 08:55:00
P006,Arjun,Bhopal,Card,success,1200.00,2026-03-02 12:10:00
P007,Sana,Indore,UPI,failed,75.00,2026-03-02 13:45:00
P008,Dev,Bhopal,UPI,success,-50.00,2026-03-02 15:00:00
P009,Asha,Indore,UPI,success,310.00,2026-03-02 19:30:00
```

Count with me: P002 came twice. P004 has a word as its amount. P008 has a minus. So 7 good payments must be left, and 2 go aside.

## The whole program
Save it as `pipeline.py`. Every part is something you already know.

```run lone file=pipeline.py args=raw/payments.csv,lake
import sys
from pyspark.sql import SparkSession, functions as F

source, lake = sys.argv[1], sys.argv[2]
spark = SparkSession.builder.appName("payments").getOrCreate()

# Bronze: read everything as text, so nothing is lost at the door
raw = spark.read.csv(source, header=True)

# Silver: one row for each payment, real types, and a reason for every bad row
checked = (
    raw.dropDuplicates(["payment_id"])
    .withColumn("amount", F.col("amount").try_cast("decimal(12,2)"))
    .withColumn("created_at", F.try_to_timestamp("created_at"))
    .withColumn("day", F.to_date("created_at"))
    .withColumn("problem",
        F.when(F.col("amount").isNull(), "amount is no number")
         .when(F.col("amount") <= 0, "amount too small")
         .when(F.col("created_at").isNull(), "no real date"))
)
clean = checked.filter("problem IS NULL").drop("problem")
rejected = checked.filter("problem IS NOT NULL")

# Gold: one line for each day and city
paid = F.col("status") == "success"
daily = clean.groupBy("day", "city").agg(
    F.count("*").alias("payments"),
    F.sum(F.when(paid, F.col("amount"))).alias("revenue"),
    F.count(F.when(~paid, 1)).alias("failed"),
)

clean.write.mode("overwrite").partitionBy("day").parquet(f"{lake}/silver/payments")
rejected.write.mode("overwrite").parquet(f"{lake}/silver/rejected")
daily.coalesce(1).write.mode("overwrite").parquet(f"{lake}/gold/daily")

# Look at what was really saved
arrived = raw.select("payment_id").distinct().count()
good = spark.read.parquet(f"{lake}/silver/payments").count()
bad = spark.read.parquet(f"{lake}/silver/rejected").count()
print(f"arrived {arrived}, good {good}, rejected {bad}")
if arrived != good + bad:
    raise SystemExit("Some payments are missing!")

spark.read.parquet(f"{lake}/gold/daily").orderBy("day", "city").show()
spark.stop()
```

Run it with:

```bash
python pipeline.py raw/payments.csv lake
```

Check by hand: Indore on 1 March, 240.00 + 560.50 = 800.50. It fits. Bhopal on 1 March has one payment, and it failed, so there's no revenue at all: `NULL`.

## Why it's built this way
| Decision | Reason |
|---|---|
| `decimal(12,2)` for money | `double` is only nearly right. With rupees, nearly isn't enough |
| `try_cast`, not `cast` | One bad row must not stop a million good ones |
| A table `rejected` | You can say where every missing rupee went |
| `partitionBy("day")` | One folder for each day. Who asks for March 2nd reads only that folder |
| Counting at the end | The program finds its own mistakes, before the boss does |

@art nest
{"layers":[["lake/silver/payments","The table is a folder"],["day=2026-03-02","One folder for each day"],["part-00000.snappy.parquet","The rows themselves"]]}
This is what partitionBy makes on the disk. The day is in the folder's name.
@end

::: mistake
`partitionBy("payment_id")`. A million payments, a million folders, each with one tiny file. Spark then spends its time opening files. Partition by something with few values that people ask for: day, month, country.
:::

## Run it twice. What happens?
A good question, because at night things fail, and then the job starts again. With `mode("overwrite")` the second run replaces the first. The result is the same. This is called **idempotent**, and it's one of the most important words in this job.

With `append`, every payment would be there twice, and nobody would notice until the end of the month.

For a file that comes every day you don't want to replace everything, only that one day. This setting does it:

```python
spark.conf.set("spark.sql.sources.partitionOverwriteMode", "dynamic")
```

::: class
Pressing the lift button twice doesn't bring two lifts. That's idempotent. Ordering a pizza twice brings two pizzas. That isn't.
:::

## Now with one lakh payments
Your program is ready for more. This makes a big file with mistakes on purpose:

```run lone
import csv, os, random
from datetime import datetime, timedelta

random.seed(7)
os.makedirs("raw", exist_ok=True)
start, rows = datetime(2026, 11, 1), 0

with open("raw/big.csv", "w", newline="") as f:
    out = csv.writer(f)
    out.writerow(["payment_id", "customer", "city", "method", "status", "amount", "created_at"])
    for i in range(1, 100_001):
        row = [f"P{i:06}", f"C{random.randint(1, 5000):04}", random.choice(["Indore", "Bhopal", "Pune", "Delhi"]),
               random.choice(["UPI", "Card"]), random.choices(["success", "failed"], [95, 5])[0],
               "error" if i % 1000 == 0 else round(random.uniform(50, 20000), 2),
               start + timedelta(minutes=random.randrange(30 * 24 * 60))]
        for _ in range(2 if i % 500 == 0 else 1):   # every 500th comes twice
            out.writerow(row); rows += 1
print(rows, "rows written")
```

Then `python pipeline.py raw/big.csv lake`. Not a single line of the pipeline changes. Before you start it, work out what must come: how many arrived, how many good, how many rejected?

## Every night by itself
Your program doesn't know what time it is. Something else has to start it: a job in Databricks, *Airflow*, or for a small beginning `cron` on a server. A real one also sends a message when something fails. We'll put it into the cloud in chapter 14.

## Pocket card
| Word | In one line |
|---|---|
| **Pipeline** | The same steps, by themselves, every time |
| **Bronze, silver, gold** | Raw, clean, ready to use |
| **Data lake** | Cheap storage for all files, such as S3 |
| **Idempotent** | Run twice, same result |
| **Orchestrator** | Starts jobs at the right time and in the right order. Airflow is one |

### A "stupid" question: why keep the raw file when I've cleaned it?
Because in three months you'll find a mistake in your cleaning. With the raw file you simply run it again. Without it you apologise.

## Check yourself
::: ask With the big file: what will the program print?
`arrived 100000, good 99900, rejected 100`. The 200 repeated rows are gone before counting, and every 1000th amount is the word "error".
:::
::: ask Why keep the raw file when you have the clean table?
Because your cleaning may be wrong. If you find a mistake in June, you repair the program and run it again over the raw files.
:::
::: ask Interview: explain an ETL pipeline you've built.
Use this one. What arrives, which checks, where bad rows go, how it's stored, why a second run does no harm, and how you know that nothing is missing. Tell it in two minutes, in this order.
:::
::: ask Interview: ETL or ELT?
ETL cleans first and then stores. ELT stores raw first and cleans inside the lake or warehouse. Bronze, silver and gold is ELT in spirit: the raw data is stored before anybody touches it.
:::
::: try Add a second gold table: revenue for each payment method.
`clean.filter(paid).groupBy("method").agg(F.sum("amount").alias("revenue"))`, written to `lake/gold/by_method`. Check with the ten payments first, by hand.
:::

::: remember
Raw stays raw, bad rows get a reason, a second run changes nothing, and the program counts its own work.
:::
