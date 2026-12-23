# Pandas for Grown-Ups
part: Pandas
> Several index levels, map and apply, joining by the nearest time, long chains, and tables that take up less room.
---
## The second year in the same kitchen
In the first year you learn the recipes. In the second you notice other things: that you always walk past the fridge twice. That the big pot is too big. You don't cook *different* things. You cook with fewer steps.

You already know the pandas you need every day. This chapter is about those fewer steps.

## Two names for one row
Group by two things, and look at the left side:

```run
year["month"] = year["day"].dt.month
two = year[year["month"] <= 2].groupby(["month", "item"])["total"].sum()
two.head(9)
```

Each row now has *two* names: month and item. This is called a **MultiIndex**. Like an address: town, then street.

```run more
print(two.loc[1].head(3))
print(two.loc[(1, "Poha")])
two.unstack("month")
```

`loc[1]` gives the whole town, `loc[(1, "Poha")]` one house. `unstack` lifts a level up into the columns.

And if the two levels only get in your way? Down with them:

```run more
two.reset_index().head(3)
```

Honestly: in nine out of ten cases that's the best thing. A MultiIndex is for looking at, normal columns are for working with.

## map, apply, and which is slow
"Do this with *each* value." There are several ways, and people mix them up:

| | Works on | For |
|---|---|---|
| `column.map(…)` | Every value of one column | Translating with a dictionary, small functions |
| `df.map(…)` | Every single cell | Formatting. It used to be called `applymap`, which no longer exists |
| `df.apply(…, axis=1)` | Every row | When you need several columns, and nothing else works |

```run
size = {"Drink": "in a glass", "Snack": "on a plate"}
menu["served"] = menu["category"].map(size)
menu[["price"]].map(lambda x: f"₹{x}").head(2)
```

`apply(axis=1)` is a hidden loop. See for yourself:

```run
from time import perf_counter

big = pd.concat([year] * 20, ignore_index=True)
def seconds(job):
    t = perf_counter(); job(); return perf_counter() - t

slow = seconds(lambda: big.apply(lambda r: r["price"] * r["quantity"], axis=1))
fast = seconds(lambda: big["price"] * big["quantity"])
print(f"{len(big):,} rows. More than 50 times faster: {slow / fast > 50}")
```

So always ask first: does it work with whole columns? `np.where`, `.str`, `.dt` and `.map` can do nearly everything.

## Not the same time, but the nearest
Orders at 10:03, 10:17 and 10:41. The price list changes at 10:00 and 10:30. Which price applied? An ordinary `merge` finds nothing, because no two times are equal.

```run
orders = pd.DataFrame({"at": pd.to_datetime(["2026-01-05 10:03", "2026-01-05 10:17", "2026-01-05 10:41"]), "n": [2, 1, 4]})
prices = pd.DataFrame({"at": pd.to_datetime(["2026-01-05 10:00", "2026-01-05 10:30"]), "price": [20, 25]})

pd.merge_asof(orders, prices, on="at")
```

`merge_asof`: "the last one *before* it". Both tables have to be sorted by time. Whoever works with sensors, shares or price lists needs this every week, and hardly anybody knows it.

## A chain instead of ten names
```run
(
    year
    .query("item != 'Cookie'")
    .assign(weekend=lambda d: d["day"].dt.dayofweek >= 5)
    .groupby(["item", "weekend"], as_index=False)
    .agg(orders=("total", "size"), money=("total", "sum"))
    .assign(per_order=lambda d: (d["money"] / d["orders"]).round(1))
    .sort_values("money", ascending=False)
    .head(4)
)
```

Read it from top to bottom like a recipe. No `df2`, no `df3`. With round brackets outside, you may break the line before each dot. If something goes wrong: comment out the last line, run, look. Then the one before.

But not more than eight steps. After that, give the thing in the middle a name.

## Lighter luggage
```run
big = pd.concat([year] * 50, ignore_index=True)
before = big.memory_usage(deep=True).sum()

big["item"] = big["item"].astype("category")
big["hour"] = pd.to_numeric(big["hour"], downcast="integer")
big["rating"] = pd.to_numeric(big["rating"], downcast="integer")
after = big.memory_usage(deep=True).sum()

print(f"{before / 1e6:.1f} MB before, {after / 1e6:.1f} MB after")
```

Seven different words, 75,000 times. As a `category`, each word is stored *once*, and after that only a small number. Do that with columns in which few words come up often. And when reading, `usecols=[…]`: only take off the shelf what you're going to cook.

::: class
A beginner in the kitchen runs. An experienced cook hardly moves, and is finished sooner. If you watch her, she seems slow.
:::

::: mistake
Showing off with a chain of 20 steps that nobody understands, not even you on Thursday. Being clever isn't the goal. Being *read* is.
:::

### A "stupid" question: why does everyone still write applymap?
Because old tutorials live for ever. It was renamed to `map` for tables, and pandas 3 has thrown the old name out. If something in a video doesn't work for you, look at the date of the video first.

## Check yourself
::: ask What does reset_index() do after a groupby with two columns?
It turns both index levels back into normal columns.
:::
::: ask Why do you avoid apply(axis=1)?
It calls a Python function for every row. Whole columns are calculated many times faster.
:::
::: ask When merge_asof?
When rows should be joined by the nearest earlier value, usually a time, instead of an equal one.
:::
::: ask Interview: how do you make a pandas job use less memory?
Read only the columns I need, turn repeating text into categories, use smaller number types, and read in chunks. If that isn't enough: Parquet with DuckDB or Polars.
:::
::: try In the café's year: the best-selling item for each month. One chain, no loop.
Hint: after grouping, sort, and take the first per month with `.drop_duplicates("month")`.
:::

::: remember
Whole columns instead of rows. A chain you can read aloud. And a MultiIndex is for looking at, `reset_index` for working.
:::
