# Large Data, Maps and Automation
part: The analyst's day
> Dask, PySpark, GeoPandas and Airflow: special tools, what they're for, and how to recognise the day you need one.
---
## The hospital with specialists
If you have a cough, you go to your family doctor. She helps you nine times out of ten. The tenth time she says: "You should go to the eye specialist." She doesn't have to be able to operate on eyes. But she has to *recognise* when it's time.

This chapter makes you into the family doctor. Four specialists: who they are, and when you send somebody there. Learning them comes when you need them.

## 1. Too large for memory
Before you fetch the big machine, go through the cheap things:

@art stairs
{"items":[["Only the columns you need","`usecols=`"],["Smaller types","`category`, `int8`"],["Parquet instead of CSV","Often enough by itself"],["DuckDB or Polars, lazily","100 GB on one laptop is possible"],["Dask","pandas on all cores, or on several computers"],["PySpark","A whole room full of computers"]]}
Most people who say "big data" are at step 3.
@end

**Dask** looks like pandas and cuts the table into many small ones:

```python
import dask.dataframe as dd

df = dd.read_parquet("sales/*.parquet")
result = df.groupby("city")["total"].sum().compute()
```

Up to `.compute()` it only plans, as Polars does. Good if you've already got pandas code and it has become too large.

**PySpark** is the standard in large companies, when data lies on many machines anyway. There are notes of their own for it, from the first DataFrame to streaming: [PySpark](/notes/pyspark).

## 2. Data with places
"Which of our branches is nearest to this customer?" "How many schools are there in this district?" For that, ordinary tables aren't enough. **GeoPandas** gives them one more column: `geometry`, so points, lines or areas.

```python
import geopandas as gpd

areas = gpd.read_file("wards.geojson")
shops = gpd.GeoDataFrame(shops, geometry=gpd.points_from_xy(shops["lon"], shops["lat"]), crs="EPSG:4326")

inside = gpd.sjoin(shops, areas, predicate="within")   # a join by "lies inside"
areas.plot(column="people", legend=True)
```

Two traps you'll walk into for certain: **longitude first**, then latitude, so x before y. And distances in *degrees* are useless. First convert with `.to_crs(…)` into a system with metres.

## 3. Every night, by itself
You've built a report. It runs every Monday. *You* run it. Then you're ill. Or on holiday.

The smallest solution is one line for **cron**, the alarm clock of every Linux computer:

```text
0 7 * * 1  /home/me/venv/bin/python /home/me/report.py >> /home/me/report.log 2>&1
```

"Mondays at seven." That's enough for a surprisingly long time.

When does it stop being enough? When there are several steps that wait for each other. When one can fail, and should be repeated. When somebody asks: "Did it work on Thursday?" Then you need **Airflow**:

```python
from datetime import datetime
from airflow.sdk import dag, task

@dag(schedule="0 7 * * 1", start_date=datetime(2026, 1, 1), catchup=False)
def cafe_report():
    @task(retries=3)
    def fetch(): ...

    @task
    def clean(path): ...

    @task
    def send(path): ...

    send(clean(fetch()))

cafe_report()
```

A **DAG** is a plan with arrows and no circles: first fetch, then clean, then send. If fetching fails, it tries three times, and `clean` waits. On a page you see green and red squares for each day.

Smaller relatives are called Prefect and Dagster. And for "once a day, one script", GitHub Actions is often enough.

### What a job that runs alone must be able to do
1. **Run twice without harm.** Not "add 100 rows", but "*replace* the rows for Monday". It's called *idempotent*.
2. **Shout when something's wrong.** An empty file is worse than an error.
3. **Check before it sends.** Fewer than 50 rows? Then something's odd. Don't send.
4. **Write down** what it did.

## 4. Specialists for databases
**SQLAlchemy** you know already: the plug between Python and nearly every database. If you're building an *application* and not only an analysis, its ORM turns tables into Python classes. For analysing, `read_sql` is enough.

## Who for what?
| You hear | You think of |
|---|---|
| "My laptop is swapping" | Types, Parquet, DuckDB, Polars |
| "The data lies in the cluster" | PySpark |
| "On a map" | GeoPandas |
| "Every morning at six" | cron, then Airflow |
| "For the management, to click" | Streamlit, Power BI |
| "In the last 30 seconds" | Streaming: Kafka, Spark |

::: class
A man buys a drill with 600 watts to hang up one picture. It hangs beautifully. The hole in the wall is as big as the picture.
:::

::: mistake
Setting up Airflow for one script. Now you've got a script *and* a system with a database, a web server and a scheduler that wants to be looked after. First cron. When it hurts, you'll know what you need it for.
:::

### A "stupid" question: from when on is it "big data"?
When it no longer fits onto *one* computer. In 2015 that was quick. Today a laptop with DuckDB calculates through a few hundred million rows while you drink your tea.

## Check yourself
::: ask What do you try before you use a cluster?
Fewer columns, smaller types, Parquet, DuckDB or Polars.
:::
::: ask What does idempotent mean?
Running it twice gives the same result as running it once.
:::
::: ask What is a DAG?
A plan of steps with a direction and without circles: which one waits for which?
:::
::: ask Interview: how do you automate a daily report?
Small steps that can safely be repeated, checks of the data before sending, retries and an alarm on failure, a log. For one script cron, for several dependent ones an orchestrator such as Airflow.
:::
::: try Let one of your scripts run tomorrow at seven, by itself, and write a line into a file.
And then unplug the internet and see what it does. *That* is the interesting part.
:::

::: remember
Be the family doctor. Recognise when a specialist is needed. Cheap steps first. And whatever runs alone must be able to run twice.
:::
