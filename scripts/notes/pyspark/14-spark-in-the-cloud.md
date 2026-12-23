# PySpark in the Cloud
part: The real job
> From your laptop to Databricks for free, then to AWS. What it costs, what changes in the code, and how not to get a shock at the end of the month.
---
## Why the cloud?
Your pipeline needs fifty computers for twenty minutes, and then none for the rest of the day. Nobody buys fifty computers for that. You **rent** them, for exactly these twenty minutes.

::: class
For your sister's wedding you don't buy 300 chairs. They come in the morning and are fetched in the evening, and you pay for one day. But if you forget to send them back, you pay on, every day.
:::

## Where Spark runs
@art family
{"items":[["Databricks","Made by the inventors of Spark","A notebook, and everything around it is ready","Free Edition for learning"],["Amazon EMR","Spark on AWS","Reads straight from S3. The serverless kind starts and stops by itself","You pay for what a job uses"],["Google Cloud","Managed Service for Apache Spark","It used to be called Dataproc","You pay by the second"],["Azure","Databricks or Microsoft Fabric","Common in companies that already use Microsoft","You pay for what you use"]]}
Learn it on Databricks. The code is the same everywhere, and that's the beauty of it.
@end

## First stop: Databricks, for free
The **Free Edition** needs no server and costs nothing. There's a daily limit. If you use it up, your notebook usually pauses until the next day, but your files stay.

1. Search for *Databricks Free Edition* and sign up.
2. Open **Catalog**, make a *volume*, and upload `payments.csv`. A volume is a folder for files. Its path begins with `/Volumes/`.
3. Make a new **notebook**, and paste the pipeline from chapter 11.
4. Change three things:

| In your file | In the notebook |
|---|---|
| `spark = SparkSession.builder...` | Delete it. `spark` is already there |
| `sys.argv[1]`, `sys.argv[2]` | Your paths, such as `"/Volumes/workspace/default/raw/payments.csv"` |
| `spark.stop()` | Delete it. The session isn't yours to close |

5. Press Run. With `display(daily)` you get a table you can sort, and a chart with one click.
6. Go to **Jobs**, choose your notebook and a time. Now it runs every night. You've just built a real data pipeline.

::: mistake
Copying old code with `spark.sparkContext` or `.rdd`. On the Free Edition the computers are serverless, and there the old RDD commands don't work. Use DataFrames, and you'll never notice.
:::

## Second stop: AWS
### Before anything else: the bill
Go to *Billing*, *Budgets*, and make a budget of a few dollars with an email alarm. Do it **now**, before you start the first job.

::: mistake
"I set a budget, so nothing can happen." A budget sends an email. By itself it doesn't stop anything. What really protects you is a limit on the size, and switching off what you no longer need.
:::

### The parts
@art graph
{"nodes":["S3: raw file and pipeline.py","EMR Serverless: runs Spark","IAM role: who may do what","S3: the finished tables"],"links":[[0,1,"read"],[2,1,"allows"],[1,3,"write"]]}
S3 is the storage, EMR is the kitchen, and the role is the key to the right rooms.
@end

1. **Bucket.** Upload the program and the data.

```bash
aws s3 cp pipeline.py s3://my-cafe-data/code/
aws s3 cp raw/payments.csv s3://my-cafe-data/raw/
```

2. **Role.** Make an IAM role that EMR Serverless may use, and that can read and write only this one bucket. The "Getting started" page of EMR Serverless has the text to copy.
3. **Application.** With an upper limit, so that a mistake can't grow without end.

```bash
aws emr-serverless create-application \
  --name cafe --type SPARK \
  --release-label emr-spark-8.2.0 \
  --maximum-capacity '{"cpu": "16 vCPU", "memory": "64 GB"}'
```

4. **Start the job.** You get the application id from step 3.

```bash
aws emr-serverless start-job-run \
  --application-id YOUR_APP_ID \
  --execution-role-arn YOUR_ROLE_ARN \
  --job-driver '{"sparkSubmit": {
    "entryPoint": "s3://my-cafe-data/code/pipeline.py",
    "entryPointArguments": ["s3://my-cafe-data/raw/payments.csv", "s3://my-cafe-data/lake"]
  }}'
```

5. **Look.** The answer in step 4 only means *accepted*. It's finished when the state is `SUCCESS`.

```bash
aws emr-serverless get-job-run --application-id YOUR_APP_ID --job-run-id YOUR_RUN_ID
```

6. **Clean up.** Stop and delete the application, and delete files in S3 that you don't need.

Do you see what we did *not* change? The pipeline. Only the two paths are different. That's why we took them from `sys.argv` and didn't write them into the program.

## What's different from your laptop
| | Laptop | Cloud |
|---|---|---|
| Paths | `raw/payments.csv` | `s3://...` or `/Volumes/...` |
| `.master("local[4]")` | Yes | Leave it out |
| Files | Every program sees your disk | Workers see only the shared storage |
| Passwords | In a `.env` file | In a role or a secret store, **never** in the code |
| Mistakes cost | Time | Time and money |

::: mistake
An AWS key inside a notebook, and the notebook on GitHub. Bots find such keys within minutes and rent computers in your name. Use roles. Then there's no key that could be lost.
:::

## A table that can do more: Delta Lake
Parquet files have a weak point. If a job dies in the middle of writing, half a table lies there. **Delta Lake** adds a diary to the Parquet files, and with it you get:

- All or nothing: readers never see a half-finished table.
- `MERGE`: change some rows and add others, in one step.
- Time travel: look at the table as it was yesterday.

On Databricks every table is a Delta table by default. *Apache Iceberg* is a similar idea, and you'll meet both names in job ads.

## Pocket card
| Word | In one line |
|---|---|
| **Serverless** | You start a job, someone else looks after the machines |
| **S3** | Amazon's storage for files |
| **IAM role** | A right to do certain things, without a password |
| **Volume** | A folder for files in Databricks |
| **Delta Lake** | Parquet with a diary |

### A "stupid" question: what does it cost if I forget to switch it off?
The whole night, times the number of computers. So before the first cluster, set the automatic stop and a budget alarm. Before. Not after.

## Check yourself
::: ask Your job runs on the laptop, but in the cloud it says "Path does not exist: raw/payments.csv". Why?
The workers don't have your disk. The file must be in S3 or a volume, and the path must point there.
:::
::: ask What are the two easiest ways to get a surprise bill?
Leaving a cluster running that nobody uses, and a job without an upper limit that starts itself again and again.
:::
::: ask Interview: how would you run a daily PySpark job in the cloud?
Data in S3, the job on Databricks or EMR Serverless, a scheduler such as Databricks Jobs or Airflow, rights through roles, an alarm on failure, and a job that can run twice without harm.
:::
::: ask Interview: what does Delta Lake add to Parquet?
A transaction log. It brings ACID transactions, updates and merges, checks on the schema, and older versions of the table.
:::
::: try Bring the pipeline to Databricks Free Edition today, with the ten payments.
Compare with chapter 11: arrived 9, good 7, rejected 2. If the numbers are the same, you've moved a Spark job to the cloud. Write it into your resume.
:::

::: remember
The code stays, only the paths change. First the budget alarm, then the job, and at the end switch off the lights.
:::
