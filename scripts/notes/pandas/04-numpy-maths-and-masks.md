# NumPy Maths: Totals, Conditions and Chance
part: NumPy
> Adding up by row or by column, picking numbers by a condition, and the one word that confuses everybody: axis.
---
## Two arrays, one sum
```run
price = np.array([20, 40, 80, 15])
quantity = np.array([10, 4, 3, 20])
print(price * quantity)
print((price * quantity).sum())
```

First with first, second with second. That's the whole day's income in one line.

## Numbers that describe numbers
```run
waits = np.array([3, 4, 4, 5, 6, 7, 45])
print("mean  ", waits.mean().round(1))
print("median", np.median(waits))
print("min   ", waits.min(), " max", waits.max())
print("std   ", waits.std().round(1))
```

One person waited 45 minutes, and the average jumps above 10. But six of seven waited 7 minutes or less. The **median**, the one in the middle, tells the truth better here. The **standard deviation** (std) says how far the numbers usually lie from the average.

## Axis, once and for all
Two weeks, seven days. Do you want one total per week, or one per day?

```run
week = np.array([[12, 15, 11, 18, 22, 35, 40],
                 [10, 14, 13, 17, 25, 38, 44]])
print("per day :", week.sum(axis=0))
print("per week:", week.sum(axis=1))
```

@art compare
{"left":{"title":"axis=0","sub":"The rows disappear","points":["Goes down each column","7 answers, one per day"]},"right":{"title":"axis=1","sub":"The columns disappear","points":["Goes along each row","2 answers, one per week"]}}
Don't think "axis 0 is rows". Think: this is the side that gets squashed.
@end

::: class
Put your hand flat on top of the table and press down: that's `axis=0`, everything is squashed into one row. Put your hands on the left and right and press together: that's `axis=1`.
:::

## Picking by a condition: the mask
Which days sold more than 20 cups?

```run
cups = np.array([12, 15, 11, 18, 22, 35, 40])
mask = cups > 20
print(mask)
print(cups[mask])
print("busy days:", mask.sum())
```

The comparison gives a row of yes and no. Put it into the brackets, and only the yes numbers stay. And because `True` counts as 1, `sum()` counts them for you, and `mean()` gives you their share.

@art match
{"left":["cups",["12","15","22","35"]],"right":["cups[cups > 20]",["22","35"]],"links":[[2,0],[3,1]],"keep":"inner"}
A mask is a sieve. The same idea picks the rows of a table in Pandas, so it's worth understanding now.
@end

Two conditions need `&` (and) or `|` (or), and **brackets around each**:

```run more
print(cups[(cups > 12) & (cups < 30)])
print(cups[(cups < 12) | (cups > 38)])
```

::: mistake
Writing `cups > 12 and cups < 30`. Python answers "The truth value of an array with more than one element is ambiguous". It means: I have seven answers here, which one do you want? Use `&`, with brackets.
:::

## This or that: np.where
```run more
np.where(cups > 20, "busy", "quiet")
```

If yes, then this, otherwise that, for every number at once. For three or more cases there's `np.select`.

## Broadcasting: small meets big
A tray with 2 rows and 3 prices, and a different discount for each column:

```run
prices = np.array([[20, 40, 80],
                   [25, 45, 90]])
discount = np.array([0, 5, 10])
prices - discount
```

The small row was used for both rows, as if you had copied it. That's **broadcasting**. The rule: compare the shapes from the right. Each pair must be equal, or one of them must be 1.

@art lines
{"title":"Does it fit?","rows":[["(2, 3) and (3,)","Yes. 3 meets 3, and the row is used twice"],["(2, 3) and (2, 1)","Yes. The 1 stretches to 3"],["(2, 3) and (2,)","No. 3 meets 2, and neither is 1"]]}
In the last case you want one number per row. Turn it into a column with reshape(2, 1).
@end

## Chance that can be repeated
Test data, a lucky draw, a sample: for all of them you need random numbers.

```run
rng = np.random.default_rng(42)
print(rng.integers(1, 7, size=5))                # five throws of a dice
print(rng.normal(60, 10, size=4).round(1))       # marks around 60
print(rng.choice(["Asha", "Ravi", "Meera"], 2, replace=False))
```

The 42 is a **seed**. With the same seed, everybody gets the same numbers. So your teacher can check your result, and you can find a bug again tomorrow.

## Missing numbers
```run
marks = np.array([70, np.nan, 90])
print(marks.mean())
print(np.nanmean(marks))
print(np.nan == np.nan)
```

`nan` means "not a number": we don't know it. Anything plus unknown is unknown. And two unknowns aren't equal, so ask with `np.isnan(marks)`, never with `==`.

## Pocket card
| You want | You write |
|---|---|
| One total per column | `a.sum(axis=0)` |
| One total per row | `a.sum(axis=1)` |
| Only big ones | `a[a > 20]` |
| How many are big? | `(a > 20).sum()` |
| What share is big? | `(a > 20).mean()` |
| This or that | `np.where(a > 20, "busy", "quiet")` |
| Where is the biggest? | `a.argmax()` |
| Different values | `np.unique(a)` |
| Skip the unknown | `np.nanmean(a)` |

### A "stupid" question: why does chance always come out the same?
Because it isn't real chance. It's a very long recipe that begins at a number, the *seed*. The same seed, the same "chance". That's a gift: others can check your result.

## Check yourself
::: ask marks has the shape (30, 4). How do you get one average per student?
`marks.mean(axis=1)`. The four subjects are squashed, and 30 numbers stay.
:::
::: ask What does (marks >= 33).mean() tell you?
The share of marks that are 33 or more. 0.9 means 90% passed.
:::
::: ask Interview: explain broadcasting.
NumPy stretches the smaller array over the larger one without copying. Shapes are compared from the right; each pair of sizes must be equal, or one must be 1.
:::
::: ask Interview: mean or median for salaries?
Median. A few very high salaries pull the mean up, and then "the average person" earns more than almost everyone does.
:::
::: try Throw two dice 10,000 times. How often is the sum 7?
`a = rng.integers(1, 7, (10_000, 2))`, then `(a.sum(axis=1) == 7).mean()`. In theory it's 1 in 6. How close are you?
:::

::: remember
The axis you name is the one that disappears. Conditions make a mask, and a mask picks the numbers.
:::
