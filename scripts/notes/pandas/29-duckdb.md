# DuckDB
part: Modern tools
> SQL directly on files and DataFrames, without a server, on your own laptop.
---
## Asking the archive without moving it
In the cellar of an office there are a thousand folders. The boss wants to know: "How much did we spend in March?" One employee has all the folders carried up. The other takes a lamp, goes *down*, opens the ones for March, writes down one number, comes up.

**DuckDB** is the one with the lamp. You give it a file and a question in SQL. It doesn't load anything into a table first. It asks the file itself.

```bash
pip install duckdb
```

```python
import duckdb

duckdb.sql("""
    SELECT item, SUM(total) AS money, COUNT(*) AS orders
    FROM 'sales_2025.csv'
    WHERE total >= 50
    GROUP BY item
    ORDER BY money DESC
""")
```

Look at the third line: `FROM 'sales_2025.csv'`. The *file* is the table. No server, no password, no `CREATE TABLE`.

## And it sees your DataFrames too
```python
result = duckdb.sql("SELECT item, AVG(wait) AS wait FROM year GROUP BY item").df()
```

`year` is your pandas table from the notebook. DuckDB finds it by its variable name. `.df()` gives pandas back again, `.pl()` Polars.

You know SQL better than `merge`? Then take SQL, in the middle of the notebook:

```python
duckdb.sql("""
    SELECT p.area, SUM(s.price * s.quantity) AS money
    FROM sales s JOIN people p USING (customer)
    GROUP BY p.area
""").df()
```

If you want to brush up your SQL: [the notes](/notes/sql) have everything, up to window functions.

## Many files at once
```python
duckdb.sql("SELECT * FROM 'sales/2025-*.parquet' LIMIT 5")

duckdb.sql("""
    COPY (SELECT * FROM 'big.csv') TO 'big.parquet' (FORMAT parquet)
""")
```

The star takes all twelve months. And the last command turns a slow CSV into a fast Parquet file, without it ever having to fit into your memory.

## A few pleasant extras
| Instead of | You may write |
|---|---|
| Listing 40 columns except one | `SELECT * EXCLUDE (password)` |
| `GROUP BY` with everything repeated | `GROUP BY ALL` |
| A quick overview | `SUMMARIZE 'file.csv'` |
| `SELECT *` | Just `FROM 'file.csv'` |

`SUMMARIZE` gives, for each column, smallest, largest, average and gaps. A first look in one word.

## Which one when?
| | SQLite | PostgreSQL, MySQL | DuckDB |
|---|---|---|---|
| Made for | Small apps | Many people writing at once | *Analysis* by one person |
| Good at | Single rows | Single rows, a lot of traffic | Adding up millions of rows |
| Server | No | Yes | No |
| A shop with orders | Small ones | **Yes** | No |
| "Revenue per month and city" | Slow | Fine | **Yes** |

The first two store row by row: "Everything about Asha." DuckDB stores column by column: "*all* amounts". If you only need the amounts, it doesn't have to touch the names.

::: mistake
Taking DuckDB as the database of a website. As soon as several programs want to *write* at the same time, it's the wrong tool. It's for questions, not for traffic.
:::

::: class
A library has a catalogue for borrowing single books, and it has a yearly report. Nobody searches for one novel in the yearly report. And nobody counts all novels by pulling out cards.
:::

### A "stupid" question: why is it called that? Duck?
One of the founders had a duck. Really. It was called Wilbur. And ducks can walk, swim and fly: they get along everywhere.

## Check yourself
::: ask Do you have to load a CSV into a table before asking DuckDB?
No. The file name stands directly after `FROM`.
:::
::: ask How do you get a DataFrame from a DuckDB query?
With `.df()` at the end.
:::
::: ask Why is column storage fast for sums?
Only the columns needed are read, and equal values can be compressed well.
:::
::: ask Interview: DuckDB or PostgreSQL?
PostgreSQL for an application in which many users read and write single records. DuckDB for analyses over many rows, on one machine, directly on files. They're made for different jobs.
:::
::: try Save the café's year as CSV and as Parquet, and let DuckDB answer: which hour of which weekday brings in most?
Then the same thing with pandas. Which one did you write faster?
:::

::: remember
Go into the archive with a lamp. The file is the table, SQL is the question. For analysing, not for traffic.
:::
