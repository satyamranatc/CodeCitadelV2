# Cheat Sheet and Interview Questions
part: Put it together
> Everything on one page, the errors everyone googles, and the questions that really come up.
---
Before an exam, some people make a tiny slip of paper with everything on it. The funny thing is: after writing it, they no longer need it. Here's ours. Better still, write your own.

## NumPy on a card
| You want | You write |
|---|---|
| Make | `np.array([1, 2])`, `np.arange(0, 10, 2)`, `np.linspace(0, 1, 5)` |
| Look | `a.shape`, `a.dtype`, `a.ndim` |
| Pick | `a[0]`, `a[1, 2]`, `a[:, 0]`, `a[a > 5]` |
| Calculate | `a.sum(axis=0)`, `a.mean()`, `a.std()`, `a.argmax()` |
| Decide | `np.where(a > 5, "big", "small")` |
| Shape | `a.reshape(3, -1)`, `a.T` |
| Chance | `np.random.default_rng(42)` |

## Pandas on a card
| You want | You write |
|---|---|
| Open, save | `pd.read_csv("a.csv")`, `df.to_csv("a.csv", index=False)` |
| Look | `df.head()`, `df.info()`, `df.describe()` |
| Choose | `df.loc[df["a"] > 5, ["a", "b"]]` |
| Sort | `df.sort_values("a", ascending=False)` |
| New column | `df["c"] = df["a"] * df["b"]` |
| Gaps | `df.isna().sum()`, `fillna(0)`, `dropna(subset=["a"])` |
| Repeats | `df.drop_duplicates()` |
| Group | `df.groupby("a").agg(total=("b", "sum"))` |
| Join | `a.merge(b, on="id", how="left")` |
| Stack | `pd.concat([a, b], ignore_index=True)` |
| Pivot | `df.pivot_table(index="a", columns="b", values="c", aggfunc="sum")` |
| Dates | `pd.to_datetime(df["d"], dayfirst=True)`, `df["d"].dt.month` |
| Per month | `df.set_index("d")["x"].resample("MS").sum()` |

## Matplotlib on a card
| You want | You write |
|---|---|
| Begin | `fig, ax = plt.subplots(figsize=(8, 4))` |
| Draw | `ax.plot`, `ax.barh`, `ax.scatter`, `ax.hist`, `ax.boxplot` |
| Name | `ax.set(title=, xlabel=, ylabel=)` |
| Save | `fig.savefig("a.png", dpi=200, bbox_inches="tight")` |

## The same question in SQL and Pandas
| SQL | Pandas |
|---|---|
| `SELECT item, price` | `df[["item", "price"]]` |
| `WHERE price > 20` | `df[df["price"] > 20]` |
| `ORDER BY price DESC` | `df.sort_values("price", ascending=False)` |
| `LIMIT 5` | `df.head(5)` |
| `GROUP BY item` with `SUM(x)` | `df.groupby("item")["x"].sum()` |
| `HAVING SUM(x) > 100` | `g[g > 100]` |
| `LEFT JOIN` | `a.merge(b, how="left")` |
| `UNION ALL` | `pd.concat([a, b])` |
| `COUNT(DISTINCT x)` | `df["x"].nunique()` |

If you know one of them, you already know half of the other. More in the [SQL notes](/notes/sql).

## The errors everyone googles
| What you see | What it means | What helps |
|---|---|---|
| `KeyError: 'price'` | There's no such column | `df.columns`. Often a hidden space: `"price "` |
| `The truth value of a Series is ambiguous` | `and`, `or` or `if` with a whole column | `&`, `\|` and brackets, or `np.where` |
| `Can only use .dt accessor` | The column is words, not dates | `pd.to_datetime(...)` |
| `could not convert string to float` | A word is hiding between the numbers | `pd.to_numeric(..., errors="coerce")` |
| `operands could not be broadcast` | The shapes don't fit | Print both `.shape` |
| `ChainedAssignmentError` | Choosing in two steps, then writing | One step: `df.loc[rows, "a"] = x` |
| `UnicodeDecodeError` | An old file from Excel | `encoding="latin-1"` |

## A small test under time pressure
In interviews you often get a table and ten minutes. For example: *"The three customers who spent the most, with their number of orders and their favourite item."*

```run
sales["total"] = sales["price"] * sales["quantity"]
(sales
    .dropna(subset=["customer"])
    .groupby("customer")
    .agg(
        spent=("total", "sum"),
        orders=("id", "count"),
        favourite=("item", lambda s: s.mode()[0]),
    )
    .nlargest(3, "spent"))
```

Think aloud while you write. "First I leave out the orders without a name, because..." They want to hear how you think, more than they want to see a perfect line.

And the classic, "second highest":

```run
marks = pd.DataFrame({"name": ["Asha", "Ravi", "Meera", "Kabir"], "marks": [91, 85, 91, 78]})
marks[marks["marks"].rank(method="dense", ascending=False) == 2]
```

`dense` because two people share the first place. `nlargest(2)` would have given you Asha and Meera, and that's the trap.

## Questions about ideas
::: ask What is the difference between a NumPy array and a DataFrame?
An array holds one type and is reached by position. A DataFrame has columns of different types with names and an index. Arrays for maths, DataFrames for tables.
:::
::: ask What is an index for?
It names the rows. Pandas lines up values by it when you calculate with two Series or join on it, and it makes looking up by label fast.
:::
::: ask How do you make a DataFrame smaller in memory?
Open only the columns you need, turn repeating words into `category`, take smaller number types with `pd.to_numeric(downcast="integer")`, and store as Parquet. Check with `df.memory_usage(deep=True)`.
:::
::: ask What does copy-on-write mean in Pandas 3?
Every selection behaves like a copy. The data is only really copied when you change something. So changing a part never changes the original by accident, and the `SettingWithCopyWarning` is gone.
:::
::: ask merge gave you more rows than before. Why?
The key is there more than once on the other side. Check with `duplicated()`, or let `validate="many_to_one"` stop you.
:::
::: ask apply, map or a vectorised operation?
Vectorised first, because it's the fastest. `map` for looking up values in one column. `apply` only when there's no other way.
:::
::: ask How do you work with a file that doesn't fit into memory?
`usecols` and small types, `chunksize` to go through it in pieces, or a tool made for it: DuckDB, Polars, or [PySpark](/notes/pyspark).
:::
::: ask Which chart for the relationship of two numbers, and which for their spread?
Scatter for the relationship, histogram or box plot for the spread.
:::

## Where to go from here
@art flow
{"items":[["Practise","The Python data lab, level by level"],["SQL","Most data lives in a database"],["Power BI","Reports that others can click"],["Machine learning","From what was, to what will be"]]}
You can already do the part that takes up most of every data job. Everything else builds on it.
@end

Practise here on real tables in the [Python data lab](/data-lab/python). Then go on with [SQL](/notes/sql), or with [how machines learn](/notes/ai).

::: try Without looking: open a CSV, count the gaps, group by one column, draw the result. Four lines.
`df = pd.read_csv("a.csv")`, `df.isna().sum()`, `s = df.groupby("item")["total"].sum()`, `s.sort_values().plot.barh()`. If you can write that from memory, you've arrived.
:::

### A "stupid" question: do I have to know all this by heart?
No. You have to know that it *exists*. How it's spelt, you look up, and so do people with twenty years of experience.

::: remember
Look, clean, group, draw, tell. Five verbs, and that's the whole job.
:::
