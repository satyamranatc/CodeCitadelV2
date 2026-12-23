# Just Enough Statistics
part: Statistics
> Mean, spread, correlation and "is this real or luck?", explained with a café and without a single Greek letter.
---
## Which middle do you mean?
```run
pay = pd.Series([12, 14, 15, 15, 18, 20, 200], name="salary in thousand")
print("mean:  ", pay.mean())
print("median:", pay.median())
print("mode:  ", pay.mode()[0])
```

The boss earns 200, and suddenly "on average" everybody earns 42. Nobody in this company earns anything like 42.

@art compare
{"left":{"title":"Mean","sub":"Shares everything equally","points":["Uses every value","One giant pulls it away"]},"right":{"title":"Median","sub":"Asks the one in the middle","points":["Half above, half below","Giants don't disturb it"]}}
Are both close together? Then take either. Are they far apart? Then there are giants, and you should say so.
@end

## How far apart are they?
Two teachers, both with an average of 60:

```run
a = pd.Series([58, 60, 61, 59, 62])
b = pd.Series([20, 95, 60, 30, 95])
print("average:", a.mean(), b.mean())
print("spread: ", a.std().round(1), b.std().round(1))
```

Same average, completely different classes. The **standard deviation** says how far away from the average a value usually lies. Never give an average without it.

When the values form a hill in the middle, about 68% lie within one standard deviation, and about 95% within two.

::: class
A river is one metre deep on average. Can you walk through it? You can drown in an average. Ask how deep the deepest place is.
:::

## Do two things go together? Correlation
```run
year[["temp", "hour", "wait", "rating", "total"]].corr().round(2)
```

A number from −1 to 1. Near 1: they rise together. Near −1: one goes up, the other down. Near 0: no straight line between them.

Look at `wait` and `rating`: clearly negative. Long waits cost stars.

| Size, without the sign | In words |
|---|---|
| Under 0.2 | Almost nothing |
| 0.2 to 0.5 | Something is there |
| 0.5 to 0.8 | Clear |
| Over 0.8 | Very strong. Perhaps both measure the same thing |

::: mistake
"They go together, so one causes the other." In summer, both ice cream sales and drownings rise. Ice cream isn't dangerous. The heat is behind both. Correlation is a hint where to look, not a proof.
:::

## Why you must draw it, too
```run
#: Two charts with the same correlation of about 0.82: left a cloud along a line, right a smooth curve that bends down again
x = np.array([10, 8, 13, 9, 11, 14, 6, 4, 12, 7, 5])
one = np.array([8.04, 6.95, 7.58, 8.81, 8.33, 9.96, 7.24, 4.26, 10.84, 4.82, 5.68])
two = np.array([9.14, 8.14, 8.74, 8.77, 9.26, 8.10, 6.13, 3.10, 9.13, 7.26, 4.74])
fig, axes = plt.subplots(1, 2, figsize=(8, 3.6), sharey=True)
for ax, y in zip(axes, [one, two]):
    ax.scatter(x, y)
    ax.set_title(f"Correlation {np.corrcoef(x, y)[0, 1]:.2f}")
fig.tight_layout()
plt.show()
```

These famous numbers come from the statistician Francis Anscombe. Same average, same correlation, and yet two different stories. One number can't see a curve. Your eyes can.

## Real, or only luck?
On the busy hours guests give fewer stars. But perhaps that's chance? You can ask the computer to try chance a thousand times:

```run
busy = year["hour"].between(17, 18)
real = year.loc[~busy, "rating"].mean() - year.loc[busy, "rating"].mean()

rng, stars = np.random.default_rng(0), year["rating"].to_numpy()
luck = []
for _ in range(1000):
    mixed = rng.permutation(stars)
    luck.append(mixed[~busy].mean() - mixed[busy].mean())

print(f"real difference: {real:.2f} stars")
print(f"biggest by luck: {max(luck):.2f} stars")
print("luck was as big:", sum(d >= real for d in luck), "times of 1000")
```

The trick: shuffle the stars, so that they belong to any hour at all. How often does pure luck make a difference as big as the real one? That share is called the **p-value**. If it's very small, luck is a bad explanation.

@art flow
{"items":[["Measure","The real difference"],["Shuffle","A thousand worlds without a reason"],["Compare","How often is luck that strong?"]]}
This is called a permutation test. No table, no formula, and it's the honest idea behind most tests in textbooks.
@end

## How sure is an average?
```run
rng = np.random.default_rng(0)
waits = year["wait"].to_numpy()
many = [rng.choice(waits, len(waits)).mean() for _ in range(2000)]
low, high = np.percentile(many, [2.5, 97.5])
print(f"average wait {waits.mean():.2f} minutes, 95% interval: {low:.2f} to {high:.2f}")
```

You draw a new year out of the old one, two thousand times, and see how much the average wobbles. That's the **bootstrap**. "Between five and a half and six minutes" is more honest than "5.70 minutes".

## Small groups shout the loudest
```run
sales.groupby("item")["rating"].agg(["mean", "count"]).round(2).sort_values("mean", ascending=False)
```

::: mistake
"Poha is our best item, 5.0 stars!" That was one single vote. The top and the bottom of every ranking belong to the small groups, because luck has an easy game there. Always show the `count` next to the `mean`, and leave out groups that are too small.
:::

## Pocket card
| You want | You write |
|---|---|
| Middle | `s.mean()`, `s.median()` |
| Spread | `s.std()` |
| The middle half | `s.quantile([0.25, 0.75])` |
| How many percent below x? | `(s < x).mean() * 100` |
| Go together? | `df["a"].corr(df["b"])` |
| All pairs | `df.corr(numeric_only=True)` |
| Standard scale | `(s - s.mean()) / s.std()` |

### A "stupid" question: if I have a computer, why must I understand it?
Because it will calculate the average of phone numbers for you without blinking. It never asks whether that makes sense. That's your part of the job.

## Check yourself
::: ask The correlation of two columns is 0. Do they have nothing to do with each other?
Not necessarily. There's no *straight* line. A curve like a U also gives about 0. Draw it.
:::
::: ask Why does the average alone say little about a class?
It hides the spread. An average of 60 can mean everyone has 60, or half have 95 and half have 25.
:::
::: ask Interview: correlation and causation?
Correlation means two things move together. Causation means one makes the other happen. A third factor or chance can cause a correlation. An experiment such as an A/B test is the best way to show a cause.
:::
::: ask Interview: what is a p-value?
The probability of seeing a difference at least this large if in truth there were none. It's not the probability that your idea is right.
:::
::: try Are the ratings different at the weekend? Test it by shuffling.
`weekend = year["day"].dt.dayofweek >= 5`, then the same nine lines. Ask in both directions with `abs(...)`. What if luck is just as strong in 300 of 1000 cases?
:::

::: remember
Never an average without the spread and the count. Going together isn't a reason. And draw it.
:::
