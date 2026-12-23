# Cleaning Messy Data
part: Pandas
> Gaps, repeats, spelling and numbers that are really words. The least glamorous part of the job, and the biggest.
---
## A typical Monday file
This is what arrives in your inbox:

```run
raw = pd.DataFrame({
    "name": ["Asha ", "ravi", "Ravi", "MEERA", "Kabir", "Kabir"],
    "city": ["Indore", "indore", "Indore", None, "Bhopal", "Bhopal"],
    "spent": ["₹1,200", "350", "350", "abc", "₹90", "₹90"],
    "age": [21, 34, 34, 27, 220, 220],
})
raw
```

How many problems do you see? Extra spaces, big and small letters, a missing city, rupee signs, a word instead of a number, a man of 220 years, and people who are there twice.

@art flow
{"items":[["Look","isna, duplicated, describe"],["Words","strip, title, replace"],["Types","to_numeric, to_datetime"],["Repeats","drop_duplicates"],["Gaps","drop or fill, with a reason"],["Check","Does it add up?"]]}
Always in this order. Only when "Asha " and "asha" are spelled the same can you find repeats.
@end

## Step 1: words into one spelling
```run more
clean = raw.copy()
clean["name"] = clean["name"].str.strip().str.title()
clean["city"] = clean["city"].str.strip().str.title()
clean["name"].tolist()
```

## Step 2: words into numbers
```run more
clean["spent"] = pd.to_numeric(clean["spent"].str.replace(r"[₹,]", "", regex=True), errors="coerce")
clean["spent"]
```

First the ₹ and the comma go. Then `errors="coerce"` means: what isn't a number becomes a gap, and don't stop the program. But count the gaps afterwards, or you lose data without a sound.

## Step 3: away with the repeats
```run more
print("repeated rows:", clean.duplicated().sum())
clean = clean.drop_duplicates()
clean
```

Often only one column decides: `drop_duplicates(subset="phone", keep="last")` keeps the newest row for each phone number.

## Step 4: values that can't be true
```run more
clean.loc[~clean["age"].between(5, 100), "age"] = np.nan
clean
```

220 years isn't an age. You don't guess what was meant. You say: we don't know.

## Step 5: the gaps
Now comes the only question that needs a human: what does the gap *mean*?

| The gap means | Do | Code |
|---|---|---|
| Nobody wrote it down, and I need it | Leave the row out | `dropna(subset=["spent"])` |
| It's really zero | Fill in 0 | `fillna(0)` |
| Unknown, but keep the row | Say so | `fillna("Unknown")` |
| A number, only a few are missing | Take the median | `fillna(df["age"].median())` |
| A measurement in time | Take the last known one | `ffill()` |

```run more
clean["city"] = clean["city"].fillna("Unknown")
clean["age"] = clean["age"].fillna(clean["age"].median())
clean = clean.dropna(subset=["spent"])
clean
```

::: class
A gap is an empty chair in class. Is the student ill? On the wrong bus? Did they leave the school? If you put a cushion on every empty chair, the room looks full, and you know less than before.
:::

::: mistake
`df.dropna()` without anything in the brackets. It throws out every row that has a gap *anywhere*. In a table with thirty columns, that's often most of the table. Always name the columns: `subset=[...]`.
:::

## The gaps in our café
```run
print(sales.isna().sum())
print("average without gaps:", sales["rating"].mean())
print("average if gaps are 0:", sales["rating"].fillna(0).mean())
```

Pandas leaves gaps out of `mean`, `sum` and `count`. With `fillna(0)` you'd say that four guests gave zero stars. They only forgot to vote.

## Strange numbers: the outliers
A usual rule: everything far outside the middle half is suspicious.

```run
q1, q3 = year["wait"].quantile([0.25, 0.75])
limit = q3 + 1.5 * (q3 - q1)
late = year[year["wait"] > limit]
print(f"middle half: {q1} to {q3} minutes, limit: {limit:.1f}")
print(f"{len(late)} of {len(year)} orders waited longer")
late.nlargest(3, "wait")[["day", "hour", "item", "wait"]]
```

An outlier isn't automatically a mistake. Perhaps it's the most interesting row of the table. Look first, then decide.

## Lock the door behind you
```run
assert sales["id"].is_unique
assert sales["price"].gt(0).all()
assert sales["day"].between("2026-01-01", "2026-12-31").all()
print("All good. You can trust this table.")
```

If something is wrong next month, the program stops right here with an error, and not in front of your boss with a wrong number.

## Pocket card
| You want | You write |
|---|---|
| Count the gaps | `df.isna().sum()` |
| Rows without a value | `df[df["a"].isna()]` |
| Fill | `df["a"].fillna(0)` |
| Leave out | `df.dropna(subset=["a"])` |
| Repeats | `df.drop_duplicates(subset="id")` |
| Spaces and capitals | `df["a"].str.strip().str.title()` |
| Word to number | `pd.to_numeric(df["a"], errors="coerce")` |
| Replace | `df["a"].replace({"Indor": "Indore"})` |

### A "stupid" question: should I fill the gaps or throw the rows away?
Ask *why* it's empty. Forgotten? Then perhaps estimate. "Doesn't apply"? Then leave it empty, because that *is* the information. A zero is nearly always a lie.

## Check yourself
::: ask Why clean the words before removing repeats?
"ravi" and "Ravi" are different for a computer. Only with the same spelling does it see that they're one person.
:::
::: ask Mean or median to fill a gap in salaries?
Median. One very high salary would pull the mean up, and then you'd fill in a number that nobody earns.
:::
::: ask Interview: how do you treat missing values?
First ask why they're missing and how many there are. Then drop the rows, fill in a constant, a median or a value per group, or keep a separate column "was missing". And write down what you did.
:::
::: ask Interview: how do you find outliers?
With the IQR rule (below Q1 − 1.5·IQR or above Q3 + 1.5·IQR), a z-score, or a box plot. Then check whether they are errors or real.
:::
::: try In raw, someone wrote "Indor" and "INDORE ". Bring all to "Indore".
`.str.strip().str.title().replace({"Indor": "Indore"})`. Afterwards `value_counts()` shows whether another spelling is hiding.
:::

::: remember
Spelling, types, repeats, impossible values, gaps, in this order. A gap means "we don't know", not zero.
:::
