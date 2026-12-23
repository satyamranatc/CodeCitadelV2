# Time: Per Week, Per Month and the Trend
part: Pandas
> Daily numbers jump up and down like a child on a sofa. resample, rolling and shift show where they are really going.
---
Step on the scales every morning. 71.2, 71.9, 70.8. Are you getting thinner? You can't tell from two days. Look at the average of each week, and suddenly you see the road. That's what this chapter does with money.

## The date becomes the index
From here on you use `year`: 1,500 orders in 2025.

```run
daily = year.groupby("day")["total"].sum().asfreq("D", fill_value=0)
daily
```

`asfreq("D")` fills in the days without orders. Without it they're simply not there, and your average per day is too high.

## resample: groupby for time
```run more
monthly = daily.resample("MS").sum()
monthly
```

| Letter | Meaning |
|---|---|
| `D` | Day |
| `W` | Week, up to Sunday |
| `MS`, `ME` | Month, named after its first or its last day |
| `QS` | Quarter |
| `YS` | Year |
| `h` | Hour |

::: class
Coins in a jar. Every day some fall in. `resample("MS")` means: at the first of each month, take a new jar. At the end you count twelve jars, not 365 days.
:::

## Drawing the noise
```run more
#: A very restless line of daily income through 2025, jumping between zero and high peaks
daily.plot(title="Income per day, 2025", xlabel="", ylabel="Rupees", linewidth=0.9)
plt.show()
```

When is the strong season? Hard to say. Too many spikes.

## rolling: the average that walks along
```run more
#: The same restless daily line in pale grey, with a calm line on top, the average of 28 days: it climbs in May, stays high until August and then settles a little above January
ax = daily.plot(color="#cbd5e1", linewidth=0.9, label="Each day")
daily.rolling(28).mean().plot(ax=ax, linewidth=2.5, label="Average of 28 days")
ax.set(title="Now you can see it: summer is the strong season", xlabel="", ylabel="Rupees")
ax.legend(frameon=False)
plt.show()
```

`rolling(28).mean()` looks back over the last 28 days, on every day again. The summer hill is cold coffee. You met it in the last chapter. Why 28 and not 30? Because it's exactly four weeks, so every weekend counts the same.

@art flow
{"items":[["Day 28","Average of day 1 to 28"],["Day 29","Average of day 2 to 29"],["Day 30","Average of day 3 to 30"]]}
A window that moves along by one day. The first 27 days have no answer yet, so they're `NaN`.
@end

## shift: compared with last month
```run more
table = monthly.to_frame("income")
table["month before"] = table["income"].shift(1)
table["change %"] = (100 * table["income"].pct_change()).round(1)
table.head(6)
```

`shift(1)` pushes everything down by one row. Then today and yesterday stand side by side. `pct_change()` does the calculation for you. The first month has nobody before it, hence the gap.

## cumsum: the till that fills up
```run more
goal = 40_000
so_far = daily.cumsum()
print("first day over the goal:", so_far[so_far >= goal].index[0].date())
so_far.resample("QS").last()
```

## Which weekday is strong?
```run
daily = year.groupby("day")["total"].sum().asfreq("D", fill_value=0)
names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
daily.groupby(daily.index.day_name()).mean().reindex(names).round(0)
```

First add up per day, then take the average of the days. `reindex` brings the week into the right order, because the alphabet begins with Friday.

::: mistake
Comparing a month that isn't over yet. On 10 December, December looks like a disaster in every chart. Leave out the unfinished month, or compare the first ten days with the first ten days.
:::

## Pocket card
| You want | You write |
|---|---|
| Date as index | `df.set_index("day").sort_index()` |
| Sum per month | `s.resample("MS").sum()` |
| Fill missing days | `s.asfreq("D", fill_value=0)` |
| Moving average | `s.rolling(7).mean()` |
| The value before | `s.shift(1)` |
| Change in percent | `s.pct_change()` |
| Running total | `s.cumsum()` |
| One month | `s.loc["2025-03"]` |

### A "stupid" question: why is the first part of my rolling average empty?
Because the average of the last 28 days doesn't exist on day three. Pandas would rather say nothing than something half true. With `min_periods=1` you can force it.

## Check yourself
::: ask Why 7 or 28 days for a moving average, and not 10?
A week has weak and strong days. With a multiple of 7, each weekday is in the window equally often, and the weekly up and down disappears.
:::
::: ask resample gives "Only valid with DatetimeIndex". What's missing?
The index isn't a date. `df["day"] = pd.to_datetime(df["day"])`, then `df = df.set_index("day")`.
:::
::: ask Interview: resample or groupby?
`resample` is a groupby for regular time steps. It also returns periods in which nothing happened, which a groupby on months would leave out.
:::
::: ask Interview: how do you calculate growth compared with the same month last year?
With monthly values: `s.pct_change(12)`. It compares each month with the one twelve rows above, so the season doesn't disturb.
:::
::: try Which week was the best of the year?
`daily.resample("W").sum()`, then `.idxmax()` for the date and `.max()` for the amount. What might have been going on that week?
:::

::: remember
`resample` for bigger steps, `rolling` against the noise, `shift` for "compared with before".
:::
