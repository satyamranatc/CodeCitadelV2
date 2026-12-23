# Project: A Year in a Café
part: Put it together
> From the first look to a one-page report: the whole path a data analyst walks, with 1,500 orders and one real recommendation.
---
## The order
The owner writes: *"Guests are complaining. Is it getting worse? What should I do? I can pay for one change."*

Notice what isn't in there: no column names, no chart type. Making a question out of that is half of your job.

@art flow
{"items":[["Ask","What will be decided?"],["Look","Is the data sound?"],["Explore","Where, when, who?"],["Check","Real, or luck?"],["Tell","One page, one advice"]]}
Beginners start with charts. Professionals start with the question.
@end

The questions, made smaller:

1. Is the rating falling during the year?
2. What goes together with bad ratings?
3. Which one change would help most?

## Step 1: look
```run
print(year.shape, "| gaps:", year.isna().sum().sum(), "| repeated rows:", year.duplicated().sum())
year.describe().loc[["min", "50%", "max"], ["temp", "hour", "price", "quantity", "wait", "rating"]]
```

No gaps, hours from morning to evening, ratings from 2 to 5. Two rows are exactly equal, and that's fine here: two guests can order the same thing in the same hour. Nothing impossible, so go on.

## Step 2: is it getting worse?
```run
#: A line of the average rating per month in 2025, almost flat a little above four stars
stars = year.groupby(year["day"].dt.month)["rating"].mean()
fig, ax = plt.subplots()
ax.plot(stars.index, stars.values, marker="o")
ax.set(ylim=(1, 5), xticks=range(1, 13), title="The rating isn't falling. It stays the same", xlabel="Month", ylabel="Stars")
plt.show()
```

The first surprise: no, it isn't getting worse. So where does the feeling come from? Let's call everyone with 3 stars or fewer *unhappy*, and count them:

```run
year["unhappy"] = year["rating"] <= 3
half = np.where(year["day"].dt.month <= 6, "January to June", "July to December")
year.groupby(half)["unhappy"].agg(orders="count", unhappy="sum", share="mean").round(3)
```

The *share* is the same, about 14 in 100. The *number* has grown, because the café has more guests. So the owner is right about the feeling, only not about the reason.

## Step 3: what goes together with bad ratings?
```run
year[["temp", "hour", "price", "quantity", "wait"]].corrwith(year["rating"]).round(2).sort_values()
```

One number stands out: `wait`. Price, heat and amount don't matter.

```run
groups = pd.cut(year["wait"], [0, 4, 8, 12, 100], labels=["up to 4", "4 to 8", "8 to 12", "over 12"])
year.groupby(groups, observed=True)["rating"].agg(["mean", "count"]).round(2)
```

Up to 4 minutes, and people are happy. Over 12, and the average falls below 3. `count` says that each group is big enough to be trusted.

## Step 4: where does the waiting come from?
```run
#: Bars of the average waiting time per hour. The bars for 17 and 18 o'clock are coloured and clearly taller than the grey ones
by_hour = year.groupby("hour")["wait"].agg(["mean", "count"]).query("count >= 20")
rush = by_hour.index.isin([17, 18])
fig, ax = plt.subplots()
bars = ax.bar(by_hour.index, by_hour["mean"], color=np.where(rush, "#e11d48", "#cbd5e1"))
ax.bar_label(bars, fmt="%.0f", padding=3)
ax.set(title="Two hours cause the trouble", xlabel="Hour", ylabel="Average minutes", xticks=by_hour.index)
plt.show()
```

Not the whole day. Two hours. But is it the hour, or is it perhaps an item that's ordered at that time and takes long?

```run
rush = year["hour"].between(17, 18).map({True: "17 to 18", False: "other hours"})
year.pivot_table(index="item", columns=rush, values="wait", aggfunc="mean").round(1)
```

Every single item is slower in those two hours. So it isn't the recipe. It's the crowd.

## Step 5: what would it bring?
```run
rush = year["hour"].between(17, 18)
unhappy = year["rating"] <= 3
print(f"orders in the rush:        {rush.mean():.0%} of all")
print(f"unhappy in the rush:       {unhappy[rush].mean():.0%}")
print(f"unhappy at other hours:    {unhappy[~rush].mean():.0%}")
print(f"unhappy in the whole year: {unhappy.mean():.0%}")
print(f"from the rush alone:       {unhappy[rush].sum()} of {unhappy.sum()} unhappy guests")
```

Under a third of the orders, but half of all unhappy guests. If the rush were like the rest of the day, the share would fall from 14% to 10%.

This is an estimate, and you should say so. It assumes that nothing changes except the waiting time.

## Step 6: one page
### Put a second person at the counter from 17 to 19 o'clock
- The rating isn't falling. But we have more guests than in January, so more of them are unhappy.
- What costs us stars is the waiting. In those two hours every item takes longer.
- Half of all unhappy guests come from these two hours. If they were like the rest of the day, about 10 in 100 would be unhappy instead of 14.
- *To be sure: try it for four weeks and compare.*

Four lines and one chart: the one with the two red bars. The other charts stay in your notebook, for the moment someone asks "how do you know?".

::: class
A doctor doesn't show you the whole laboratory. She says: "It's your knee. Two weeks of rest. Here's the picture." If you want to know more, she opens the file.
:::

::: mistake
Showing everything you did, in the order you did it. Nobody wants to walk your road again. The answer comes first, then the proof, and only then the way, if someone asks.
:::

## Your turn
Find a table that you care about: your expenses, cricket scores, the weather in Indore, marks of your class. On `kaggle.com/datasets` and `data.gov.in` you'll find thousands.

- One question that somebody really asks.
- The five looks and a cleaning, with the reasons written down.
- At most three charts, each with its answer as the title.
- One recommendation, and one sentence about what you *don't* know.
- On GitHub, with a short README. That's worth more in an interview than a certificate.

### A "stupid" question: what if I find something else than you did?
Wonderful! Check that no row was counted twice, and then trust yourself. With real data there's no page of answers at the back of the book.

## Check yourself
::: ask Why did we look at every item separately in step 4?
Because a slow item that's popular in the evening could have been the real reason. If all items are slower, that explanation is out.
:::
::: ask What don't we know from this data?
Whether a second person would really shorten the wait. And what the guests think who saw the queue and walked away. They aren't in the table at all.
:::
::: ask Interview: tell me about a data project.
Question, data, what was difficult, what you found, what was decided. Two minutes. Name one thing that surprised you, and one you'd do differently today.
:::
::: ask Interview: your result contradicts the boss. What do you do?
Check it once more, then show it calmly with the numbers, starting with the part where they're right. Suggest a small test instead of an argument.
:::
::: try Which day should the new person begin? Look at rush hours per weekday.
Filter 17 to 18 o'clock, group by `day.dt.day_name()`, and compare the average wait and the number of orders.
:::

::: remember
A question first, an answer first. In between lies the work, and it belongs in the notebook, not on the slide.
:::
