# Parquet and Arrow
part: Modern tools
> Why the same data is ten times smaller in another file, and what all these tools have in common.
---
## The bookshelf and the index cards
You've got 100,000 index cards: name, city, amount. The question is: "What's the sum of all amounts?" You have to pick up *every* card, although on each one only a single number interests you.

Now imagine that instead you had three lists: all names, all cities, all amounts. You take the third. Done.

CSV is the cards. **Parquet** is the lists. That's the whole idea, and everything else follows from it.

```run away
big = pd.concat([year] * 60, ignore_index=True)
big.to_csv("big.csv", index=False)
big.to_parquet("big.parquet")

import os
csv, parquet = os.path.getsize("big.csv"), os.path.getsize("big.parquet")
print(f"{len(big):,} rows")
print(f"CSV {csv / 1e6:.1f} MB, Parquet {parquet / 1e6:.2f} MB")
```

(Here it's especially extreme, because the same year stands in it sixty times. With real data, a quarter to a tenth is usual.)

Why so small? In the list of cities, "Indore, Indore, Indore, Indore..." stand together. So you write "Indore, 4,000 times". On cards that doesn't work.

## Reading only what you need
```run away
big = pd.concat([year] * 60, ignore_index=True)
big.to_parquet("big.parquet")

two = pd.read_parquet("big.parquet", columns=["item", "total"])
print(two.shape)
print(two.dtypes)
```

And look at a second thing: the **types are still there**. In a CSV a date is only text, and you have to explain again each time what's what. Parquet remembers. No more `parse_dates`, no `007` that turns into 7.

| | CSV | Parquet |
|---|---|---|
| Open it in an editor | Yes | No |
| Remembers types | No | Yes |
| Size | Large | Small |
| Read single columns | Always reads everything | Only those |
| Send it to an uncle | Yes | He'll ring you |

**Rule of thumb:** what a *person* opens is CSV or Excel. What a *program* will read again is Parquet.

## Folders as a filter
```python
df.to_parquet("sales", partition_cols=["year", "month"])
```

```text
sales/year=2026/month=1/…parquet
sales/year=2026/month=2/…parquet
```

If somebody asks for January, only one folder is opened. The others aren't even touched. That's how companies store billions of rows. But don't take a column with thousands of values, or you'll have thousands of tiny files, and that's slower than before.

## Arrow: the common language
pandas, Polars, DuckDB, Spark: each used to have its own way of keeping a table in memory. If one wanted to give something to another, everything was translated. Row by row.

**Apache Arrow** is an agreement: "*This* is what a column looks like in memory." If two tools both keep to it, one can hand over its table without copying anything. You notice it as "That was quick".

```run away
import pyarrow as pa
import pyarrow.compute as pc

table = pa.Table.from_pandas(year[["item", "total"]])
print(table.schema.field("total"))
print(pc.sum(table["total"]).as_py())
```

You'll seldom write that by hand. It's enough to know: **Parquet** is the format on the *disk*, **Arrow** the one in *memory*. pandas 3 uses Arrow for text, if it's installed. That's why text has become so much faster.

::: class
At an Indian railway station you hear thirty languages. But the platform number is written the same for everybody. Because of it, everything works.
:::

::: mistake
Saving intermediate results as CSV, "because I can look inside". Ten notebooks later nobody knows whether `amount` was text or a number. Parquet for the kitchen, CSV for the table.
:::

### A "stupid" question: how do I look into a Parquet file, then?
With two lines: `pd.read_parquet("x.parquet").head()`. Or DuckDB: `FROM 'x.parquet' LIMIT 5`. And for VS Code there are extensions that show it like a table.

## Check yourself
::: ask Why is Parquet smaller than CSV?
It stores by column. Similar values stand together and can be compressed well.
:::
::: ask What's the difference between Arrow and Parquet?
Arrow is an agreement for tables in memory, Parquet a file format for the disk.
:::
::: ask When would you still use CSV?
When people or old programs have to open the file.
:::
::: ask Interview: what is a columnar format, and when does it help?
Values of one column lie together. That helps with analyses that need few columns from many rows. For single whole records, a row format is better.
:::
::: try Turn your largest CSV into Parquet. Compare size, and the time for reading two columns.
Write down both numbers. You'll use them in an interview one day.
:::

::: remember
Cards or lists. Parquet on the disk, Arrow in memory. People get CSV, programs get Parquet.
:::
