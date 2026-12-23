# Polars
part: Modern tools
> A faster table library that thinks before it works, and when switching from pandas is worth it.
---
## The two errand boys
You say to the first one: "Fetch the big sack of rice. Take out the broken grains. Then bring me a handful." He drags the whole sack up to the third floor, sorts it, and gives you a handful.

The second one listens *to the end*. Then he says: "So you only need a handful of good ones?" He goes to the sack, picks out a handful and comes back up.

pandas is the first one. He does everything immediately, in order. **Polars** can be the second one: it hears the whole plan first, and then finds the shortest way.

```bash
pip install polars
```

## The same question, twice
```python
# pandas
(year[year["total"] >= 50]
    .groupby("item", as_index=False)
    .agg(money=("total", "sum"), orders=("total", "size"))
    .sort_values("money", ascending=False))
```

```python
# Polars
import polars as pl

(df.filter(pl.col("total") >= 50)
    .group_by("item")
    .agg(money=pl.col("total").sum(), orders=pl.len())
    .sort("money", descending=True))
```

It reads nearly the same. The new word is `pl.col("total")`: not the column itself, but "*what I'd like to do* with this column". It's called an **expression**. You can put them together, and Polars works them out side by side on all the cores of your processor.

```python
df.with_columns(
    total=pl.col("price") * pl.col("quantity"),
    month=pl.col("day").dt.month(),
    kind=pl.when(pl.col("price") >= 50).then(pl.lit("dear")).otherwise(pl.lit("cheap")),
)
```

## What takes getting used to
| | pandas | Polars |
|---|---|---|
| Index | Has one | Has none. Rows are only rows |
| New column | `df["x"] = …` | `df.with_columns(x=…)`, gives a new table |
| Choosing | `df[["a", "b"]]` | `df.select("a", "b")` |
| Filtering | `df[df["a"] > 1]` | `df.filter(pl.col("a") > 1)` |
| Missing | `NaN` or `NA` | `null`, always the same |
| Cores | Mostly one | All of them |
| Order after grouping | Sorted | Not fixed, unless `maintain_order=True` |

No index! After a year of pandas you'll feel relieved.

## Lazy is clever
Here's the second errand boy. `scan` instead of `read`, and at the end `collect`:

```python
plan = (
    pl.scan_parquet("sales/*.parquet")
    .filter(pl.col("city") == "Indore")
    .group_by("item")
    .agg(pl.col("total").sum())
)

print(plan.explain())   # what are you going to do?
result = plan.collect() # do it now
```

Until `collect`, *nothing* happens. Then it sees: "Only Indore, only two columns." It doesn't even read the rest from the disk. With large files that isn't a little faster, it's often a different world.

## When is switching worth it?
@art compare
{"left":{"title":"Stay with pandas","sub":"Most days","points":["Up to a few million rows","Notebooks, quick looks","Every other library understands it","Your team knows it"]},"right":{"title":"Take Polars","sub":"When it hurts","points":["It takes minutes","Memory runs out","A job that runs every night","Large Parquet files"]}}
And in between, you can jump: df.to_pandas() and pl.from_pandas(df).
@end

::: class
You don't buy a truck because it can carry more. You buy it when you have to go four times with the car.
:::

::: mistake
Learning Polars because "pandas is dead". It isn't. Nearly every job, every tutorial and every interview speaks pandas. Learn that first, properly. After that, Polars takes you a weekend.
:::

### A "stupid" question: why isn't pandas simply made as fast?
It has become faster. But millions of programs rely on it behaving just as it always has. A new library may do things differently. An old one has to be considerate, like a grandfather with many grandchildren.

## Check yourself
::: ask What's the difference between read_parquet and scan_parquet?
`read` loads at once. `scan` only makes a plan, and loads with `collect` only what's needed.
:::
::: ask What is pl.col("total")?
An expression, a description of what's to be done with the column.
:::
::: ask What does Polars not have that pandas has?
An index.
:::
::: ask Interview: why is Polars often faster than pandas?
It's written in Rust, uses all cores, stores data by column in the Arrow format, and can optimise a whole query before it runs, for example by filtering while reading.
:::
::: try Rewrite one of your pandas chains in Polars, and measure both with %timeit.
With 1,500 rows, and then with the same ones a thousand times over. From when on does it matter?
:::

::: remember
Listens to the end, then takes the shortest way. No index, expressions, `scan` and `collect`. But pandas first.
:::
