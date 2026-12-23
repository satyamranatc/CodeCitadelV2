# NumPy, Pandas and Matplotlib: Who Does What
part: The idea
> Three libraries that every data job starts with, what each one is for, and your first answer and chart in ten lines.
---
## Why not just Excel?
Excel is lovely until the file has 5 lakh rows, or until your boss wants the same report every Monday. Then you click the same forty clicks again, and one day you click a wrong one.

With Python you write the steps down once. Next Monday you press Run and drink your tea.

::: class
Cooking once is Excel. Writing the recipe is Python. A recipe can be repeated, corrected and handed to a friend. A cooked meal can't.
:::

## Three friends, three jobs
@art flow
{"items":[["NumPy","Fast sums on whole lists of numbers"],["Pandas","Tables: open, clean, filter, group, join"],["Matplotlib","Turns the answer into a picture"]]}
Pandas stands on NumPy's shoulders, and it draws with Matplotlib's pencil. That's why you learn them together.
@end

| Library | You ask it | Everyone writes |
|---|---|---|
| **NumPy** | "Add 20% to these million prices" | `import numpy as np` |
| **Pandas** | "Which item sold best in March?" | `import pandas as pd` |
| **Matplotlib** | "Show me that as bars" | `import matplotlib.pyplot as plt` |

The short names `np`, `pd` and `plt` are a habit of the whole world. Use them, and every example on the internet fits your code.

## Meet the café
In all these notes you work for one small café. The table is called `sales`, and it has twenty orders.

```run
sales
```

A few names and ratings are missing, shown as `NaN`. That isn't a mistake in the notes. Real files look like this, and you'll learn what to do about it.

There are three more tables: `menu` (seven items with their category), `people` (seven customers) and `year` (1,500 orders of a whole year, for the charts).

## Your first answer
How much did each item bring in? In words: price times quantity, one pile per item, add up each pile, biggest first.

```run
sales["total"] = sales["price"] * sales["quantity"]
best = sales.groupby("item")["total"].sum().sort_values(ascending=False)
best
```

Read it aloud from left to right. It says almost exactly what you said in words.

## Your first chart
```run more
#: Horizontal bars of money earned by each café item, the biggest at the top
best.sort_values().plot.barh(title="What earns the money?", xlabel="Rupees", ylabel="")
plt.show()
```

From a table to a picture in two lines. Now everyone in the room sees it, also the person who never reads tables.

## Where do I write this?
A **notebook** is the best place: a page of small boxes called cells. You run one cell, look at the result, and think about the next one. The result of a cell's last line shows by itself, without `print`.

| Where | What you do | Good to know |
|---|---|---|
| **This page** | Press "Run it yourself" under an example | Nothing to install |
| **Google Colab** | Open a new notebook at `colab.research.google.com` | Free, and all three libraries are there already |
| **Your laptop** | The three lines below | Works without internet |

```bash
python3 -m venv .venv
source .venv/bin/activate
pip install numpy pandas matplotlib jupyterlab
```

On Windows the second line is `.venv\Scripts\activate`. Then type `jupyter lab`, and a notebook opens in your browser.

::: mistake
Calling your own file `pandas.py` or `numpy.py`. Then `import pandas` opens *your* file, and you get strange errors such as "module has no attribute DataFrame". Call it `cafe.py` and all is well.
:::

## The road ahead
@art stairs
{"items":[["NumPy","Numbers in bulk"],["Pandas","Tables that answer"],["Charts","Pictures that explain"],["Statistics","Is it true, or only luck?"],["Data from outside","Files, databases, the web"],["Projects","A report of your own"]],"up":"small steps","over":"about two months"}
Half an hour a day is enough. Type the examples yourself. Fingers learn faster than eyes.
@end

### A "stupid" question: three libraries? Couldn't it be one?
They grew up one after the other, and each one does its own thing well. In practice you write three import lines and forget about it.

## Check yourself
::: ask Which library would you use to join two tables?
Pandas. Tables are its job.
:::
::: ask Why does Pandas need NumPy?
The numbers in a Pandas column usually live in a NumPy array. That's what makes it fast.
:::
::: ask Interview: why Pandas instead of Excel?
The steps are written down, so they can be repeated, checked and run every night by a computer. It also handles far more rows, and mistakes can be found by reading the code.
:::
::: try Change the first answer: count pieces sold instead of rupees.
Use `sales.groupby("item")["quantity"].sum()`. Is the winner still the same? Why not?
:::

::: remember
NumPy calculates, Pandas handles tables, Matplotlib draws. Write the recipe once, run it every Monday.
:::
