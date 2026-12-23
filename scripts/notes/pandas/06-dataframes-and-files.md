# DataFrames: Opening a File and Looking Around
part: Pandas
> What a DataFrame is, how to open a CSV or an Excel file, and the five looks you take before you calculate anything.
---
The first day in a new job. You don't rearrange the furniture. You walk around, look into the rooms, ask who sits where. With a new table it's the same. *Pehle dekho, phir karo.*

## A table with a memory
A **DataFrame** is a table. Each column is a **Series**: a row of values with a name. On the left stands the **index**, the name tag of each row.

@art grids
{"items":[{"name":"a DataFrame","head":["index","item","price"],"rows":[["0","Masala Chai","20"],["1","Samosa","15"],["2","Poha","30"]],"on":[]},{"name":"one column: a Series","head":["index","price"],"rows":[["0","20"],["1","15"],["2","30"]],"on":[]}],"arrows":["[\"price\"]"]}
Take one column out and the name tags come along. That's how Pandas always knows which value belongs to which row.
@end

```run
df = pd.DataFrame({
    "item": ["Masala Chai", "Samosa", "Poha"],
    "price": [20, 15, 30],
})
df
```

## Opening a file
Most of the time you don't type tables. You open them.

```run
cafe = pd.read_csv("cafe.csv")
cafe.head()
```

`head()` shows the first five rows, `tail()` the last five, and `sample(5)` five from anywhere. That last one is the most honest, because trouble likes to hide in the middle.

| File | Open | Save |
|---|---|---|
| CSV | `pd.read_csv("a.csv")` | `df.to_csv("a.csv", index=False)` |
| Excel | `pd.read_excel("a.xlsx", sheet_name="May")` | `df.to_excel("a.xlsx", index=False)` |
| JSON | `pd.read_json("a.json")` | `df.to_json("a.json")` |
| SQL | `pd.read_sql("SELECT * FROM sales", con)` | `df.to_sql("sales", con)` |
| Parquet | `pd.read_parquet("a.parquet")` | `df.to_parquet("a.parquet")` |

For Excel you also need `pip install openpyxl`, for Parquet `pip install pyarrow`.

## The five looks
A doctor looks at you before writing a medicine. Do the same with every new table.

**One: how big is it?**

```run
print(sales.shape)
```

**Two: which columns, which types, what is missing?**

```run
sales.info()
```

This is the most useful line of the chapter. 20 rows, but `customer` has only 18 values and `rating` only 16. So something is missing there.

**Three: what do the numbers look like?**

```run
sales[["price", "quantity", "rating"]].describe().round(2)
```

`50%` is the median. Look at `min` and `max` too. A price of 0 or a quantity of 9,999 shows up right here.

**Four: what's inside the word columns?**

```run
sales["pay_by"].value_counts()
```

**Five: is anything there twice?**

```run
print(sales.duplicated().sum())
```

::: class
A new table is a new flat. Before you put your sofa in, you walk through every room, open the taps and knock on the walls. Five minutes now, or five days of repairs later.
:::

## Types decide what you can do
| Type | What it holds |
|---|---|
| `int64` | Whole numbers |
| `float64` | Decimals, and numbers with gaps |
| `str` | Words. Before Pandas 3 it says `object` |
| `bool` | True and False |
| `datetime64` | Dates |

The CSV doesn't know types. For Pandas, `day` in `cafe.csv` is just a word:

```run
print(pd.read_csv("cafe.csv")["day"].dtype)
print(pd.read_csv("cafe.csv", parse_dates=["day"])["day"].dtype)
```

With `parse_dates` it becomes a real date, and you can ask for its month or weekday.

## When the file is stubborn
@art lines
{"title":"pd.read_csv(\"file.csv\", ...)","rows":[["sep=\";\"","The columns are split by semicolons, not commas"],["encoding=\"latin-1\"","For the UnicodeDecodeError with old Excel files"],["skiprows=3","The first three lines are only a title"],["usecols=[\"day\", \"item\"]","Open only these columns. Saves memory"],["nrows=1000","Only the first thousand. Good for a first look"],["dtype={\"phone\": str}","Keep the 0 at the front of a phone number"],["na_values=[\"-\", \"NA\"]","These signs mean: missing"]]}
Seven switches that solve nearly every problem with opening a file.
@end

::: mistake
`FileNotFoundError`, although the file is right there. Pandas looks in the folder where the program runs, not where you're looking. Ask `import os; os.getcwd()` and put the file there. On Windows write `r"C:\data\cafe.csv"` with an `r` in front.
:::

::: mistake
Forgetting `index=False` when saving. Then the row numbers are saved as a column, and the next time you open the file a visitor called `Unnamed: 0` is sitting there.
:::

## Pocket card
| You want | You write |
|---|---|
| First rows | `df.head()` |
| Rows and columns | `df.shape` |
| Types and gaps | `df.info()` |
| Statistics | `df.describe()` |
| Count each value | `df["a"].value_counts()` |
| How many different? | `df["a"].nunique()` |
| Names of the columns | `df.columns` |
| Gaps per column | `df.isna().sum()` |

### A "stupid" question: what is the index good for? I never asked for it!
It's the name of each row. Mostly it's just a number and you may ignore it. It becomes useful with dates: "Give me March" works because the dates are the names of the rows.

## Check yourself
::: ask What is the difference between a Series and a DataFrame?
A Series is one column with an index. A DataFrame is several Series that share the same index.
:::
::: ask info() says customer has 18 non-null of 20. What does that mean?
Two rows have no customer. They still count as rows.
:::
::: ask Interview: you get a CSV of 8 GB, and your laptop has 8 GB of memory. What do you do?
Read only the columns you need (`usecols`), choose small types, or read it in pieces with `chunksize=100_000` and add up the partial results. If it happens every day: Parquet, DuckDB, Polars or PySpark.
:::
::: try Open cafe.csv with only the columns item and rating, and count how many ratings are missing.
`pd.read_csv("cafe.csv", usecols=["item", "rating"]).isna().sum()`. You should find 4.
:::

::: remember
First look, then calculate: shape, info, describe, value_counts, duplicated. Five looks, every time.
:::
