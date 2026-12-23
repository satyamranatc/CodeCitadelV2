# NumPy and pandas, Just What ML Needs
> A short warm-up with the few NumPy and pandas moves that machine learning uses every day: shapes, whole-column sums, axes, picking rows, missing values and a first look at data.
---
## Why not plain lists?
You have the prices of a million orders and want 18% tax on each. With a list you walk through them one at a time. A NumPy **array** does the same sum on all of them in one go.

::: class
Imagine carrying cups of chai to a class of sixty. One cup at a time means sixty trips. With a tray it's one. NumPy is the tray.
:::

```run
import numpy as np, time

prices = list(range(1_000_000))
t = time.perf_counter()
slow = [p * 1.18 for p in prices]
a = time.perf_counter() - t

arr = np.array(prices)
t = time.perf_counter()
fast = arr * 1.18
b = time.perf_counter() - t
print("same answer:", round(slow[500], 2) == round(float(fast[500]), 2))
print("the array was faster:", b < a)
```

Writing `arr * 1.18` instead of a loop is called **vectorization**. Every ML library works this way inside.

## Shape: the first thing to check
Half of all ML errors are about shape. The **shape** says how many rows and columns there are.

```run
import numpy as np

marks = np.array([[70, 80], [60, 90], [85, 75]])
print(marks.shape)        # 3 students, 2 subjects
print(marks[0])           # the first row
print(marks[:, 1])        # the second column, for everyone

one = np.array([70, 60, 85])
print(one.shape)          # just a row of numbers
print(one.reshape(-1, 1).shape)   # now a table with one column
```

That last line matters. A model wants `X` as a table, even if there is only one feature. `reshape(-1, 1)` means "one column, and you work out how many rows".

::: mistake
`Expected 2D array, got 1D array instead`. You will meet this error in your first week. You gave the model a list where it wanted a table. With pandas, write `df[["area"]]` with two brackets for a table, and `df["area"]` with one for a single column.
:::

## Down or across?
`axis=0` goes down the rows and gives one answer for each column. `axis=1` goes across and gives one for each row.

@art grids
{"items":[{"name":"Marks","head":["maths","english"],"rows":[["70","80"],["60","90"],["85","75"]]},{"name":"axis=0, the mean of each subject","head":["maths","english"],"rows":[["71.7","81.7"]],"on":[0]}],"arrows":["squash the rows"]}
Think of axis as the direction that disappears. With axis=0, the rows are gone.
@end

```run
import numpy as np
marks = np.array([[70, 80], [60, 90], [85, 75]])
print("each subject:", marks.mean(axis=0).round(1))
print("each student:", marks.mean(axis=1))
```

## The dot product
This one small operation is under nearly everything that follows: lines, neural networks, even ChatGPT. Multiply in pairs, then add.

Two samosas at ₹15, one chai at ₹10, three jalebis at ₹20. What's the bill?

```run
import numpy as np
how_many = np.array([2, 1, 3])
price = np.array([15, 10, 20])
print(2*15 + 1*10 + 3*20)
print(how_many @ price)

# Two customers at once: a table times a list
orders = np.array([[2, 1, 3], [0, 4, 1]])
print(orders @ price)
```

The `@` sign is the dot product. You have been doing it at every shop counter since childhood.

## The pandas moves you will use
You know pandas already, so here is the short list that ML work leans on.

```run
import pandas as pd, numpy as np

flats = pd.DataFrame({
    "area":  [500, 750, 900, 1200, None, 650],
    "city":  ["Indore", "Indore", "Bhopal", "Indore", "Bhopal", "Indore"],
    "price": [25, 38, 41, 62, 30, 33],
})
print(flats.isna().sum())                                   # 1 what is missing?
flats["area"] = flats["area"].fillna(flats["area"].median())  # 2 fill the gap
print(flats[flats["price"] > 35])                           # 3 pick rows
print(flats.groupby("city")["price"].mean())                # 4 compare groups
flats["rate"] = (flats["price"] * 100000 / flats["area"]).round()  # 5 a new column
print(flats[["area", "rate"]].head(3))
```

## Look before you train
A model never complains about bad data. It quietly learns the nonsense. So look first, every time.

1. `df.head()` shows a few rows. Do the columns mean what you think?
2. `df.info()` shows the types. Is a number stored as text?
3. `df.describe()` shows the smallest and largest. Is somebody 250 years old?
4. `df["y"].value_counts()` shows how many of each label you have.

```run
import pandas as pd
people = pd.DataFrame({"age": [21, 34, 250, 45, -3], "salary": ["30000", "52000", "48000", "61000", "27000"]})
print(people.dtypes.to_string())
print(people.describe().loc[["min", "max"]])
```

Two problems in five rows: impossible ages, and a salary that is text. You will find such things in almost every real file.

### Four pictures that tell you most
| You want to see | Draw a | What to look for |
|---|---|---|
| How one number is spread | histogram | two humps, or a long tail |
| Odd values | boxplot | dots far outside the box |
| Two numbers together | scatter plot | a line, a curve or a cloud |
| All pairs at once | heatmap of `df.corr()` | pairs close to 1 or -1 |

```python
import matplotlib.pyplot as plt
df["price"].hist(bins=30); plt.show()
df.plot.scatter("area", "price"); plt.show()
```

@art plot
{"panels":[{"title":"Rise together","points":[[10,14],[22,30],[30,26],[42,45],[55,52],[63,68],[76,70],[90,92]],"say":"Correlation near 1"},{"title":"One up, one down","points":[[10,90],[20,76],[33,72],[45,55],[56,48],[68,30],[80,26],[92,10]],"say":"Near −1"},{"title":"Nothing to see","points":[[12,50],[20,85],[30,20],[42,64],[50,34],[62,90],[70,15],[84,58],[92,38]],"say":"Near 0"}]}
Correlation is one number for how closely two things move together along a straight line.
@end

::: mistake
"Ice cream sales and drowning go up together, so ice cream is dangerous." Both go up because it's summer. Two things moving together doesn't mean that one causes the other.
:::

### A "stupid" question: why do I need tables? I wanted to learn AI!
Because AI *eats* tables. A picture, a voice, a whole book: before a model sees any of it, it's a table of numbers. Whoever can hold tables steadily will find everything after this easier.

## Check yourself
::: ask `X.shape` prints `(200, 5)`. What do the two numbers mean?
200 examples, which are rows, and 5 features, which are columns.
:::
::: ask You want the highest mark of each student, one row per student. Which axis?
`axis=1`. You go across the columns, and one answer is left for every row.
:::
::: ask Why is the median often better than the mean for filling a missing salary?
One person who earns crores pulls the mean far up. The median is the person in the middle, and they don't move.
:::
::: try Work out `[3, 2] @ [10, 5]` by hand, then check it in Python.
3 × 10 plus 2 × 5 is 40.
:::
