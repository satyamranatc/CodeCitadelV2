# Charts That Tell a Story
part: Charts
> The same chart, before and after. How to clean up, point at what matters, put several on one sheet and save it sharp.
---
Everybody has an uncle who tells a joke with all the side roads, and at the end nobody knows any more what it was about. And one who needs two sentences. Charts have such uncles too.

## Before
```run
#: A messy chart: seven coloured bars in no order, a heavy grid and the title total by item
total = year.groupby("item")["total"].sum()
fig, ax = plt.subplots()
ax.bar(total.index, total.values, color=["r", "g", "b", "c", "m", "y", "k"])
ax.set_title("total by item")
ax.grid(True, linewidth=1.5)
ax.spines[["top", "right"]].set_visible(True)
plt.show()
```

Nothing here is wrong. But what should I see? Seven colours without a meaning, names that bump into each other, and a title that only repeats the scale.

## After
```run
#: The same numbers tidied: sorted lying bars in grey, only cold coffee in colour, with amounts at the end and a title that says the result
total = year.groupby("item")["total"].sum().sort_values()
star = total.index[-1]
fig, ax = plt.subplots()
bars = ax.barh(total.index, total.values, color=["#4f46e5" if i == star else "#cbd5e1" for i in total.index])
ax.bar_label(bars, labels=[f"₹{v:,.0f}" for v in total], padding=5)
ax.set_title(f"{star} brings in {total[star] / total.sum():.0%} of the money")
ax.spines[["bottom", "left"]].set_visible(False)
ax.set_xticks([])
ax.tick_params(length=0)
plt.show()
```

What changed?

1. **Sorted**, so the eye can walk down.
2. **One colour** for the one thing it's about. Grey for all others.
3. **The title is the answer**, not the topic.
4. **Numbers on the bars**, so the scale and the grid can go.

::: class
Tidying up a room doesn't mean buying new furniture. It means carrying things out until you can see the nice chair. With charts it's the same: take away, take away, and then point.
:::

## An arrow says more than a legend
```run
#: A line of weekly income in 2025 with an arrow and a short text at its highest point
weekly = year.groupby("day")["total"].sum().resample("W").sum().iloc[1:-1]
best, most = weekly.idxmax(), weekly.max()
fig, ax = plt.subplots()
ax.plot(weekly.index, weekly.values, linewidth=2)
ax.scatter([best], [most], color="#f59e0b", zorder=3, s=60)
ax.annotate(f"Best week: ₹{most:,.0f}", xy=(best, most), xytext=(-150, -4), textcoords="offset points", arrowprops={"arrowstyle": "->"})
ax.set(title="Income per week, 2025", ylabel="Rupees")
ax.set_ylim(0)
plt.show()
```

`xy` is where the arrow points, `xytext` where the words stand. `textcoords="offset points"` means: so many steps away from the tip. `iloc[1:-1]` leaves out the first and last week, because they aren't complete.

## Nice numbers and dates on the scale
```run
#: Monthly bars from January to December with short month names and amounts such as 6k on the scale
import matplotlib.dates as mdates
monthly = year.groupby("day")["total"].sum().resample("MS").sum()
fig, ax = plt.subplots()
ax.bar(monthly.index, monthly.values, width=22)
ax.xaxis.set_major_locator(mdates.MonthLocator())
ax.xaxis.set_major_formatter(mdates.DateFormatter("%b"))
ax.yaxis.set_major_formatter(lambda v, _: f"₹{v / 1000:.0f}k")
ax.set_title("Income per month, 2025")
plt.show()
```

A **locator** says where the marks are, a **formatter** says what's written on them.

## Several charts on one sheet
```run
#: Four small charts on one sheet: orders per hour, spread of waiting time, stars, and payment by item
fig, axes = plt.subplots(2, 2, figsize=(9, 6), layout="constrained")
a, b, c, d = axes.flat
year["hour"].value_counts().sort_index().plot.bar(ax=a, rot=0, title="Orders per hour", xlabel="")
b.hist(year["wait"], bins=30, color="#f59e0b"); b.set_title("Minutes waited")
year["rating"].value_counts().sort_index().plot.bar(ax=c, rot=0, color="#10b981", title="Stars", xlabel="")
year.groupby("item")["quantity"].sum().sort_values().plot.barh(ax=d, color="#8b5cf6", title="Pieces per item", ylabel="")
fig.suptitle("The café on one page", fontweight="bold")
plt.show()
```

`subplots(2, 2)` gives four frames, and `axes.flat` puts them in a row, so you can hand them out. With Pandas, `ax=a` says which frame to draw in. `layout="constrained"` keeps the words from bumping into each other.

::: mistake
Letting each small chart choose its own scale when you want to compare them. Then two bars look equal and one is ten times bigger. Use `plt.subplots(2, 2, sharey=True)`.
:::

## Colours for everyone
About one man in twelve can't tell red from green well. So don't let the colour carry the message alone: write a name at the line, or use another kind of dot. For heatmaps, `viridis` and `cividis` are good for nearly everyone.

## Your own style, once
```python
plt.rcParams.update({
    "figure.figsize": (8, 4),
    "axes.spines.top": False,
    "axes.spines.right": False,
    "axes.titleweight": "bold",
    "axes.titlelocation": "left",
    "font.size": 11,
})
```

Put it at the top of your notebook, and all charts look like one family. These notes do exactly that. If you're in a hurry: `plt.style.use("ggplot")`, or have a look at `plt.style.available`.

## Saving it sharp
| For | You write |
|---|---|
| WhatsApp, slides | `fig.savefig("a.png", dpi=200, bbox_inches="tight")` |
| Printing | `fig.savefig("a.pdf", bbox_inches="tight")` |
| A website | `fig.savefig("a.svg", bbox_inches="tight")` |

PDF and SVG stay sharp at any size, because they store lines and not dots.

## What about Seaborn?
**Seaborn** stands on Matplotlib, and draws the charts of statistics in one line, already pretty: `sns.boxplot(data=year, x="hour", y="wait")`. You can use everything from this chapter on it, because it gives you a Matplotlib `ax`. First Matplotlib, then Seaborn. The other way round, you're helpless as soon as something should look different.

## Pocket card
| You want | You write |
|---|---|
| Words with an arrow | `ax.annotate("text", xy=, xytext=, arrowprops={})` |
| Remove the frame | `ax.spines[["top", "right"]].set_visible(False)` |
| Limits | `ax.set_ylim(0, 100)` |
| Turn the names | `ax.tick_params(axis="x", rotation=45)` |
| Four charts | `fig, axes = plt.subplots(2, 2, layout="constrained")` |
| One title for all | `fig.suptitle("...")` |

### A "stupid" question: isn't it cheating to take things away?
Taking away gridlines and seven colours, no. That's tidying. Taking away the month that doesn't fit your story, yes. *Safai alag cheez hai, chhupana alag.*

## Check yourself
::: ask "Sales by month" or "Sales doubled after Diwali": which title is better?
The second. It says what you should see, and the chart is the proof. The first only says what the scales already say.
:::
::: ask Why should most bars be grey?
Colour is a pointing finger. If you point at everything, you point at nothing.
:::
::: ask Interview: how do you make a chart ready for a meeting?
One message per chart, the message as the title, sorted, no unnecessary lines, direct labels instead of a legend, readable size, units named, and colours that colour-blind people can tell apart.
:::
::: try Take your chart from the last chapter and remove things until it breaks.
Take away the grid, the frame, the legend, the second colour. After each step ask: is something missing now? When the answer is yes, put that one thing back. You're done.
:::

::: remember
Sort, go grey, one colour, and the answer as the title. Take away until only the message is left.
:::
