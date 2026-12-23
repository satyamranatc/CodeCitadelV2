# Matplotlib: Your First Charts
part: Charts
> Figure, axes, and why there seem to be two ways to do everything. After this chapter, every example on the internet makes sense.
---
You could describe your friend's face for ten minutes. Or you show a photo. A chart is the photo of your table. And before you can take one, you need paper and a frame.

## Paper and frame
@art nest
{"layers":[["Figure","The sheet of paper"],["Axes","The frame on it, with two scales"],["What you draw","Lines, bars, dots, words"]]}
One sheet can hold several frames. Nearly everything you do, you do to the frame.
@end

```run
#: A line of chai cups sold from Monday to Sunday, low in the week and high at the weekend
days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
cups = [12, 15, 11, 18, 22, 35, 40]

fig, ax = plt.subplots()
ax.plot(days, cups, marker="o")
ax.set_title("The weekend drinks our chai")
ax.set_ylabel("Cups")
plt.show()
```

@art lines
{"title":"Line by line","rows":[["fig, ax = plt.subplots()","One sheet, one frame"],["ax.plot(x, y)","Draw a line in this frame"],["marker=\"o\"","A dot on each value"],["ax.set_title(...)","The heading says what you should see"],["plt.show()","Finished, show it"]]}
These five lines are the skeleton of every chart you'll ever draw.
@end

::: class
The Figure is the wall, the Axes is the picture frame on it. "Paint the wall" and "paint in the frame" are different orders. If something lands in the wrong place, you talked to the wrong one.
:::

## Two ways that look alike
You'll see `plt.plot(...)` with `plt.title(...)`, and `ax.plot(...)` with `ax.set_title(...)`. Both work.

@art compare
{"left":{"title":"plt.plot","sub":"Quick","points":["Draws into the frame used last","Good for one fast look"]},"right":{"title":"ax.plot","sub":"Clear","points":["You say which frame","Good for everything you'll show"]}}
Learn the right side. With two charts on one sheet, the left side becomes guesswork.
@end

## Several lines
```run
#: Two lines from Monday to Sunday. This week lies above last week on nearly every day
days = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
fig, ax = plt.subplots()
ax.plot(days, [10, 14, 13, 15, 19, 30, 33], color="#94a3b8", linestyle="--", label="Last week")
ax.plot(days, [12, 15, 11, 18, 22, 35, 40], linewidth=2.5, label="This week")
ax.legend(frameon=False)
ax.set(title="Better than last week, almost every day", ylabel="Cups")
plt.show()
```

`label` gives each line a name, and `legend()` shows the names. The important line gets the colour, the other one goes grey. The eye knows at once where to look.

## Bars
```run
#: Horizontal bars of pieces sold per item in the café, the largest at the top
pieces = sales.groupby("item")["quantity"].sum().sort_values()
fig, ax = plt.subplots()
bars = ax.barh(pieces.index, pieces.values)
ax.bar_label(bars, padding=4)
ax.set(title="Masala Chai is the star of the counter", xlabel="Pieces sold")
plt.show()
```

`barh` is lying down, `bar` is standing up. Take the lying one when the names are long, so nobody has to tilt their head. `bar_label` writes the number at the end of each bar.

## Dots
```run
#: A cloud of dots, one per order. The longer the wait, the lower the rating
few = year.sample(300, random_state=1)
fig, ax = plt.subplots()
ax.scatter(few["wait"], few["rating"] + np.random.default_rng(1).uniform(-.18, .18, 300), alpha=0.45, s=28)
ax.set(title="Who waits long, gives fewer stars", xlabel="Minutes waited", ylabel="Stars")
plt.show()
```

`alpha` makes the dots see-through. Where many lie on top of each other, it gets darker. The ratings are whole numbers, so all dots would lie on five lines. That's why each was moved by a tiny random step. This trick is called **jitter**.

## Straight from Pandas
A Series and a DataFrame can draw themselves. That's the shortest way:

```run
#: Standing bars of income per month in 2025, highest in May and July
income = year.groupby(year["day"].dt.month)["total"].sum()
ax = income.plot.bar(rot=0, title="Income per month, 2025", xlabel="Month", ylabel="Rupees")
plt.show()
```

`plot.bar()` gives you the `ax` back. So you start quickly with Pandas and do the fine work with Matplotlib.

::: mistake
An empty picture after saving. If you write `plt.show()` first and `plt.savefig("a.png")` after it, the sheet is already gone. Save first, then show: `fig.savefig("chart.png", dpi=200, bbox_inches="tight")`.
:::

## Pocket card
| You want | You write |
|---|---|
| Sheet and frame | `fig, ax = plt.subplots(figsize=(8, 4))` |
| Line | `ax.plot(x, y)` |
| Bars | `ax.bar(x, y)`, `ax.barh(names, y)` |
| Dots | `ax.scatter(x, y, alpha=0.4)` |
| Heading and names | `ax.set(title=, xlabel=, ylabel=)` |
| Names of the lines | `label="..."` and `ax.legend()` |
| Numbers on bars | `ax.bar_label(bars)` |
| Save | `fig.savefig("a.png", dpi=200, bbox_inches="tight")` |

### A "stupid" question: plt or ax, which one now?
Use `fig, ax = plt.subplots()` always, and then speak to `ax`. The other way works too, until you have two charts, and then nobody knows which one you mean.

## Check yourself
::: ask What's the difference between Figure and Axes?
The Figure is the whole sheet. An Axes is one frame with its two scales. A Figure can have many Axes.
:::
::: ask Your legend is empty. What did you forget?
The `label="..."` in each `plot`.
:::
::: ask Interview: plt.plot or ax.plot?
`plt` works on the "current" axes and is handy for a quick look. `ax` is explicit, so it's safer in functions, with several charts and in code that others read.
:::
::: try Draw the average rating per item as lying bars, with the number at the end.
`sales.groupby("item")["rating"].mean().sort_values()`, then `barh` and `bar_label(bars, fmt="%.1f", padding=4)`.
:::

::: remember
`fig, ax = plt.subplots()`, then talk to `ax`. Save before you show.
:::
