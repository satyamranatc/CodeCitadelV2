# Exploring a New Dataset
part: The analyst's day
> EDA from the first look to the first findings, a checklist, and what an automatic report can't do.
---
## The new doctor in the village
A new doctor comes to a village. On the first day she doesn't prescribe anything. She walks around. Where's the well? Who's coughing? Why does nobody live in that house? In the evening she knows more than any file could have told her.

**EDA**, *exploratory data analysis*, is this walk. You aren't looking for an answer yet. You're looking for *good questions*. And for potholes, before you step into one.

Let's walk together through the café's year. Pretend that you've never seen it.

## 1. How large, and what's one row?
```run
print(year.shape)
year.sample(3, random_state=1)
```

"What is *one row*?" is the most important question of the day. An order? A guest? An item in an order? If you're wrong here, *everything* after it is wrong. Here: one order of one item. A guest who has chai and poha stands there twice!

`sample` instead of `head`: the first rows are often especially tidy.

## 2. Types and gaps
```run
pd.DataFrame({"type": year.dtypes.astype(str), "missing": year.isna().sum(), "different": year.nunique()})
```

Go through each line and ask: "Does that make sense?" A column with *one* different value says nothing. One in which every value is different is probably an id. A number with 7 different values is perhaps not a quantity but a category.

## 3. Can that be true?
```run
year[["price", "quantity", "total", "wait", "temp", "rating"]].describe().loc[["min", "50%", "mean", "max"]].round(1)
```

Read *min* and *max* aloud. "The longest wait was about 20 minutes. All right." "The coldest day 15 degrees. In Indore, in winter. Fine." An age of 214 or a price of -1 shows itself here.

And calculate something twice:

```run
print((year["total"] == year["price"] * year["quantity"]).all())
print(year.duplicated().sum(), "rows are exactly the same as another")
```

One pair. Stop, think: a mistake, or two guests at the same hour with the same wish? With a daily date and hour, the second is quite possible. **Not every double is a mistake.** Here you'd have to ask the owner.

## 4. Each one by itself
```run
#: Three charts: chai is ordered most, waiting time leans to the right, and most guests come around ten and around half past five
fig, axes = plt.subplots(1, 3, figsize=(10, 3.2))
year["item"].value_counts().sort_values().plot.barh(ax=axes[0], title="Item", ylabel="")
year["wait"].plot.hist(ax=axes[1], bins=30, title="Wait in minutes", ylabel="")
year["hour"].value_counts().sort_index().plot.bar(ax=axes[2], title="Hour", xlabel="")
fig.tight_layout()
plt.show()
```

Two peaks in the day, a hole at noon. *There's* the first good question: why does nobody come for lunch?

## 5. In pairs
```run
#: Two charts: waiting by hour with a clear jump at five in the evening, and revenue per month rising through the year
fig, (a, b) = plt.subplots(1, 2, figsize=(9, 3.2))
year.groupby("hour")["wait"].median().plot.bar(ax=a, title="Typical wait by hour", xlabel="")
year.groupby(year["day"].dt.month)["total"].sum().plot(ax=b, marker="o", title="Money per month", xlabel="Month", ylim=(0, None))
fig.tight_layout()
plt.show()
```

The second question: do we lose guests in the evening because they have to wait? The third: does it grow, or is it only the hot months with the dear cold coffee?

## 6. Write it down
> **What it is:** 1,500 orders in 2025, one row per item ordered.
> **Clean?** No gaps. Totals add up. One identical pair of rows, to be asked.
> **Stands out:** Two rushes, 10 am and 5 to 7 pm. In the second, people wait clearly longer and give fewer stars.
> **Not in it:** guests who left again without ordering.
> **Next question:** Would one more person from 5 to 7 pay for itself?

Look at the fourth line. *Who's missing in the data?* The people you never see are often the most important ones.

## The checklist
1. What is one row? Where does it come from? For which time?
2. Size, types, gaps, doubles.
3. Smallest and largest value of every column.
4. Calculate something twice that ought to agree.
5. Each column: a picture.
6. The interesting pairs: a picture.
7. What's not in there?
8. Three findings, two questions, one doubt.

## And the automatic report?
```python
from ydata_profiling import ProfileReport

ProfileReport(year, title="The café's year", minimal=True).to_file("report.html")
```

One line, and you get all of 2, 3, 5 as a web page. Wonderful for a first impression. But it doesn't know what one row is. It doesn't ask why nobody comes at noon. And it doesn't notice who's missing. It takes the *hands* off you, not the head.

::: class
In the famous story, engineers looked at bullet holes in the planes that came *back*, and wanted to put armour there. A statistician said: "No. Where there are no holes." The planes hit *there* hadn't come back.
:::

::: mistake
Beginning with a conclusion: "Show that our advertising works." You'll find something. You always do. Write your guess down before you look, and then be ready to have been wrong.
:::

### A "stupid" question: when is EDA finished?
When you can explain to somebody in two minutes what's in this dataset and what isn't, *without* looking. Then the real work begins.

## Check yourself
::: ask What's the first question about any dataset?
What does one row stand for?
:::
::: ask Why sample instead of only head?
The first rows are often not typical, for example only from the first day.
:::
::: ask You find 40 completely identical rows. Do you delete them?
Not straight away. First clear up whether they're errors or real repeats.
:::
::: ask Interview: how do you go about EDA?
Understand what one row is and where it comes from. Check types, gaps, doubles and impossible values. Look at single columns, then at pairs, always with a question. Finally I write down findings, doubts, and what's not in the data.
:::
::: try Take a dataset you don't know from Kaggle, and set a clock to 45 minutes. At the end: three findings, two questions, one doubt.
Do that once a week for a month. Nothing will make you better faster.
:::

::: remember
First walk around, then prescribe. What is one row? Can that be true? And who's missing?
:::
