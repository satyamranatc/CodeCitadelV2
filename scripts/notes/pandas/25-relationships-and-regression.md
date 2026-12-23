# Lines Through Dots: Regression
part: Statistics
> How much does one thing change with another? SciPy and statsmodels, and why a connection isn't a cause.
---
## The storks and the babies
In villages with many storks, more babies are born. It's really true, you can calculate it. So do storks bring babies?

Large villages have more roofs, so more storks. And more people, so more babies. Behind the two stands a *third*. Statisticians call it the **confounder**, and it's the most dangerous person in every dataset.

Correlation you already know from the last chapters: *do* two things go together. Now we ask: **how much?** And we keep an eye open for storks.

## The best line
How many stars does a minute of waiting cost?

```run away
#: Dots of minutes waited against stars, slightly scattered so they don't cover each other, with a red line falling to the right
from scipy import stats

line = stats.linregress(year["wait"], year["rating"])
x = np.array([0, year["wait"].max()])

fig, ax = plt.subplots()
ax.scatter(year["wait"], year["rating"] + np.random.default_rng(0).uniform(-0.2, 0.2, len(year)), s=8, alpha=0.3)
ax.plot(x, line.intercept + line.slope * x, color="#e11d48")
ax.set(title="Each minute costs stars", xlabel="Minutes waited", ylabel="Stars", ylim=(0.5, 5.6))
plt.show()
print(f"stars = {line.intercept:.2f} + ({line.slope:.3f}) x minutes    r² = {line.rvalue ** 2:.2f}")
```

`linregress` looks for the line that comes closest to all the dots. Read it aloud: "Someone who doesn't wait at all gives about the first number. Every minute takes away the second."

- **slope:** how much y changes when x grows by one. *That's* the number you want to talk about.
- **intercept:** where the line starts, at x = 0.
- **r²:** how much of the ups and downs the line explains. 0 nothing, 1 all. The rest has other reasons: taste, mood, the weather.

People are happy about a high r². But a low one isn't "bad". Human beings are simply not lines.

## Several reasons at once
Perhaps in the evening the ratings are lower *because* one waits longer? Or is it something about the evening itself? For that you put both in at the same time. **statsmodels** is made for this:

```python
import statsmodels.formula.api as smf

model = smf.ols("rating ~ wait + temp + C(item)", data=year).fit()
print(model.summary())
```

Read `~` as "depends on". `C(item)` means: this is a category, not a number. The result is a long table. Look at three things:

| Column | Tells you |
|---|---|
| `coef` | How much rating changes per unit, *if everything else stays the same* |
| `P>t` | Could it be chance? |
| `[0.025  0.975]` | The true value probably lies between these |

"If everything else stays the same" is the magic. You compare people with the same item and the same temperature, who only waited for a different time. That's how you catch *some* of the storks. Only those you've put in, though.

| | SciPy | statsmodels | scikit-learn |
|---|---|---|---|
| For | Single tests, one line | *Understanding* why | *Predicting* |
| Gives you | A few numbers | A whole report | A model for new data |

## The dots that go astray
Before you believe a line, look at what it *doesn't* explain: the **residuals**, so real minus predicted.

```run away
#: Two charts of what the line leaves over: one is an even cloud around zero, the other a clear curve
from scipy import stats

rng = np.random.default_rng(1)
x = np.linspace(0, 10, 120)
fig, axes = plt.subplots(1, 2, figsize=(8, 3.2), sharey=True)
for ax, y, name in [(axes[0], 2 * x + rng.normal(0, 3, 120), "Good: a cloud"), (axes[1], 0.4 * x ** 2 + rng.normal(0, 3, 120), "Bad: there's still a shape")]:
    l = stats.linregress(x, y)
    ax.scatter(x, y - (l.intercept + l.slope * x), s=10); ax.axhline(0, color="#e11d48"); ax.set_title(name)
fig.tight_layout()
plt.show()
```

A cloud without a pattern: the line has taken everything there was. A curve: something's still in there that a straight line can't say.

## Cause or only connection?
Four explanations for every connection. Go through them aloud:

1. A causes B. *Waiting makes people angry.*
2. B causes A. *Perhaps angry guests are served more slowly?*
3. A third causes both. *The stork.*
4. Chance. *With 1,000 pairs of columns you'll always find some that fit.*

Only an **experiment** gives certainty: decide by chance who waits longer, and compare. That was the A/B test. If you can't do that, be modest: "goes along with", not "causes".

::: class
When the cock crows, the sun rises. Every day, a hundred percent. Try locking up the cock.
:::

::: mistake
Drawing the line on past the edge. A baby grows 2 cm a month. At thirty it would be over seven metres tall. A line is only true where there were dots.
:::

### A "stupid" question: what does "regression" have to do with going back?
Francis Galton compared the heights of parents and their grown children around 1886. Very tall parents had tall children, but *less* extreme ones. They "regressed" towards the middle. The name stuck, even though today we use it for something else.

## Check yourself
::: ask The slope is -0.16. What does that mean here?
For each additional minute of waiting, the rating falls by about 0.16 stars on average.
:::
::: ask What is a confounder?
A third thing that influences both, and so makes them look as if they were connected.
:::
::: ask Why do you look at the residuals?
If a pattern is left in them, a straight line doesn't fit the relationship.
:::
::: ask Interview: correlation and causation, what's the difference?
Correlation means that two things change together. Causation means that one brings about the other. For causation you need a random experiment, or very careful reasoning about other explanations.
:::
::: try Look for a headline "X makes you Y" in today's news. Write down the other three explanations.
It works at breakfast, every day. After a week you read the newspaper differently.
:::

::: remember
The slope tells the story. Look at what's left over. And always look for the stork.
:::
