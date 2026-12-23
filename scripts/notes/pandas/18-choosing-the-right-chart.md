# Which Chart for Which Question?
part: Charts
> Not "which chart looks nice?" but "what do I want to know?". Five questions, five charts, and one you'd better leave alone.
---
Somebody asks you the way. You could describe it, draw a map or walk along. Which is best? It depends on what they *need*. A chart is the same. The question comes first, the picture second.

## The question chooses the chart
| Your question | Chart | Code |
|---|---|---|
| How does it change over time? | Line | `ax.plot` |
| Which is bigger? | Bars | `ax.barh` |
| How are the values spread? | Histogram | `ax.hist` |
| Are the groups different? | Box plot | `ax.boxplot` |
| Do two things go together? | Scatter | `ax.scatter` |
| How do two categories mix? | Heatmap | `ax.imshow` |

::: class
A map, a photo and a sketch can all show the same house. If someone asks "how do I get there?", you don't hand them the photo.
:::

## Spread: the histogram
How long do guests wait? The average is only one number. The histogram shows all of them.

```run
#: A histogram of waiting minutes: most guests wait three to nine minutes, with a long thin tail to the right
fig, ax = plt.subplots()
ax.hist(year["wait"], bins=30, edgecolor="white")
ax.axvline(year["wait"].mean(), color="#e11d48", linestyle="--", label=f"Mean {year['wait'].mean():.1f}")
ax.axvline(year["wait"].median(), color="#f59e0b", label=f"Median {year['wait'].median():.1f}")
ax.set(title="Most wait a little, a few wait very long", xlabel="Minutes", ylabel="Orders")
ax.legend(frameon=False)
plt.show()
```

The long tail on the right pulls the mean away from the median. When you see such a tail, talk about the median.

::: mistake
Taking the first number of `bins` that comes along. With 5 boxes, everything looks smooth. With 200, it looks like grass. Try 10, 30 and 60, and see which hills stay. Those are real.
:::

## Comparing groups: the box plot
```run
#: Box plots of waiting time for each hour. The boxes at 17 and 18 o'clock sit clearly higher than all others
hours = sorted(h for h in year["hour"].unique() if (year["hour"] == h).sum() >= 20)
fig, ax = plt.subplots()
ax.boxplot([year.loc[year["hour"] == h, "wait"] for h in hours], tick_labels=hours)
ax.set(title="At 17 and 18 o'clock the kitchen can't keep up", xlabel="Hour", ylabel="Minutes waited")
plt.show()
```

@art lines
{"title":"How to read a box","rows":[["The line in the box","The median. Half are above, half below"],["The box","The middle half of all values"],["The whiskers","The normal range"],["The circles","Outliers. Unusually long waits"]]}
Five facts per group in one small drawing. Compare the lines first, then the size of the boxes.
@end

## Two things together: the scatter
```run
#: Dots of temperature against cold coffees sold on each day, rising from left to right, with a straight line through them
cold = year[year["item"] == "Cold Coffee"].groupby("day")["quantity"].sum()
warm = year.groupby("day")["temp"].first()
both = pd.concat([warm, cold.rename("cups")], axis=1).fillna({"cups": 0})
fig, ax = plt.subplots()
ax.scatter(both["temp"], both["cups"], alpha=0.4)
m, b = np.polyfit(both["temp"], both["cups"], 1)
x = np.array([both["temp"].min(), both["temp"].max()])
ax.plot(x, m * x + b, color="#e11d48", linewidth=2)
ax.set(title="The hotter the day, the more cold coffee", xlabel="Temperature in °C", ylabel="Cold coffees that day")
plt.show()
```

`polyfit(x, y, 1)` finds the straight line that fits best. The line helps the eye. It proves nothing yet: more about that in the chapter on statistics.

## Two categories: the heatmap
```run
#: A grid of weekdays and hours. The darkest cells are in the late afternoon at the weekend
names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
grid = pd.crosstab(year["day"].dt.day_name(), year["hour"]).reindex(names)
fig, ax = plt.subplots(figsize=(8, 3.6))
picture = ax.imshow(grid, cmap="Purples", aspect="auto")
ax.set_xticks(range(len(grid.columns)), grid.columns)
ax.set_yticks(range(7), [n[:3] for n in names])
ax.set(title="When is the café full?", xlabel="Hour")
fig.colorbar(picture, label="Orders in the year")
plt.show()
```

You see at one glance when you need a second person at the counter. That's a chart that saves somebody money.

## The pie: better not
```run
#: On the left a pie with seven slices, the small ones hard to tell apart. On the right the same numbers as sorted bars that are easy to compare
share = year.groupby("item")["total"].sum().sort_values()
fig, (left, right) = plt.subplots(1, 2, figsize=(9, 3.8))
left.pie(share, labels=share.index, textprops={"fontsize": 8})
left.set_title("Who is fourth?")
right.barh(share.index, share.values)
right.set_xticks([0, 15_000, 30_000])
right.set_title("Ah, Poha")
fig.tight_layout()
plt.show()
```

Our eyes compare lengths well and angles badly. A pie is fine with two or three slices, such as "yes" and "no". With more, take bars.

## Four ways to lie with a chart
```run
#: The same two numbers twice: left with a cut scale, where one bar looks many times taller, right from zero, where both are nearly equal
fig, (a, b) = plt.subplots(1, 2, figsize=(8, 3.6))
a.bar(["2024", "2025"], [970, 1000]); a.set_ylim(960, 1005); a.set_title("Sensational growth!")
b.bar(["2024", "2025"], [970, 1000]); b.set_title("Plus 3 percent")
fig.tight_layout()
plt.show()
```

1. Bars that don't start at zero. The left picture above.
2. Two scales, left and right, until the lines cross where you like it.
3. Showing only the month that suits you.
4. 3D. What stands in front looks bigger.

Bars always start at 0. A line may start elsewhere, if the scale can be read clearly.

## Pocket card
| You want | You write |
|---|---|
| Spread | `ax.hist(x, bins=30)` |
| Compare groups | `ax.boxplot([a, b], tick_labels=["A", "B"])` |
| Together? | `ax.scatter(x, y, alpha=0.4)` |
| A line through dots | `np.polyfit(x, y, 1)` |
| Heatmap | `ax.imshow(table, cmap="Purples")` |
| A line across | `ax.axhline(5)`, `ax.axvline(5)` |

### A "stupid" question: why does everybody complain about pie charts?
Because our eyes compare lengths well and angles badly. For "half" or "nearly everything" a pie is fine. For five similar slices, take bars.

## Check yourself
::: ask Marks of 200 students: which chart shows whether there are two groups, strong and weak?
A histogram. Two hills mean two groups. The average alone would hide that.
:::
::: ask Income of 12 months: bars or line?
Both are fine. A line shows the direction, bars show each month's amount. For many years take a line.
:::
::: ask Interview: what does a box plot show?
Median, the first and third quartile (the box), whiskers up to 1.5 times the IQR, and outliers as dots. It doesn't show whether there are two hills.
:::
::: ask Interview: how would you show 40 categories?
Not all of them. The ten largest as sorted bars and the rest as "Others", or a table if every number counts.
:::
::: try Compare the waiting time of the seven items with box plots. Is one item slow?
`items = year["item"].unique()`, then a list of `year.loc[year["item"] == i, "wait"]`. If all boxes look alike, that's a result too: it isn't the item, it's the hour.
:::

::: remember
First the question, then the chart. Bars start at zero. And before you take a pie, count the slices.
:::
