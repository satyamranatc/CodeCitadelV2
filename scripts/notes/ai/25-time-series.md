# Time Series
> Predict tomorrow from yesterday. Trend, season and noise, the guess you must beat, features from the past, and the only honest way to test.
---
## The order is the information
In every chapter so far you could shuffle the rows and nothing changed. A tall person is tall, whether they come first or last in the file.

Sales by day are different. Friday comes after Thursday, December after November. Data where the order matters is a **time series**: temperature, shares, visitors, electricity.

## Three things in one line
Look at the sales of an ice cream shop. You see one jumpy line, but three things are hidden in it.

@art plot
{"panels":[{"title":"Trend","points":[],"lines":[{"pts":[[4,28],[96,66]],"wide":true}],"say":"The shop is growing slowly"},{"title":"Season","points":[],"lines":[{"pts":[[4,50],[10,68],[16,78],[22,68],[28,50],[34,32],[40,22],[46,32],[52,50],[58,68],[64,78],[70,68],[76,50],[82,32],[88,22],[96,42]],"wide":true,"tone":"gold"}],"say":"Up in summer, down in winter, every year"},{"title":"Noise","points":[],"lines":[{"pts":[[4,52],[10,44],[16,58],[22,50],[28,62],[34,46],[40,54],[46,40],[52,52],[58,60],[64,47],[70,55],[76,43],[82,57],[88,49],[96,53]],"tone":"quiet","wide":true}],"say":"Rain, a wedding, chance. Nobody can predict it"}]}
Add the three together and you have the sales. Forecasting means finding the first two and leaving the third in peace.
@end

```run
import numpy as np, pandas as pd
rng = np.random.default_rng(2)
days = pd.date_range("2026-01-05", periods=140, freq="D")
week = np.array([0, -4, -2, 3, 12, 30, 24])                        # Monday to Sunday
sales = pd.Series(100 + 0.3 * np.arange(140) + np.tile(week, 20) + rng.normal(0, 4, 140), index=days)

trend = sales.rolling(7, center=True).mean()                        # one whole week, so the season cancels out
season = (sales - trend).groupby(days.dayofweek).mean()
print("trend: from", trend.dropna().iloc[0].round(), "to", trend.dropna().iloc[-1].round())
print("season:", dict(zip(["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"], season.round().astype(int).tolist())))
```

A **moving average** over exactly one week makes the weekdays disappear, and the trend is left. Subtract it, and you see the week.

## The guess you must beat
Before any model, try these two:

- **Tomorrow is like today.** Very hard to beat for share prices.
- **Next Friday is like last Friday.** Very hard to beat for shops.

If your model isn't better, throw it away and save yourself the trouble.

## The past as features
You can use every model you have learned. You only have to turn the past into columns. "What did we sell yesterday? A week ago? What was the average of the last seven days?" These columns are called **lags**.

@art grids
{"items":[{"name":"A series","head":["day","sales"],"rows":[["Mon","90"],["Tue","84"],["Wed","88"],["Thu","95"]]},{"name":"An ordinary table","head":["yesterday","two days ago","y"],"rows":[["84","90","88"],["88","84","95"]],"tone":[0,0]}],"arrows":["look back"]}
Each row now knows its own past. From here on it's supervised learning.
@end

```run
import numpy as np, pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error as mae
rng = np.random.default_rng(2)
days = pd.date_range("2026-01-05", periods=140, freq="D")
week = np.array([0, -4, -2, 3, 12, 30, 24])
df = pd.DataFrame({"y": 100 + 0.3 * np.arange(140) + np.tile(week, 20) + rng.normal(0, 4, 140)}, index=days)

df["yesterday"] = df["y"].shift(1)
df["last_week"] = df["y"].shift(7)
df["mean_7"] = df["y"].shift(1).rolling(7).mean()      # shift first, or today leaks in
df = df.join(pd.get_dummies(days.dayofweek, prefix="d").set_index(days).astype(int)).dropna()

old, new = df[:-28], df[-28:]                          # the last four weeks are the exam
X = df.columns.drop("y")
model = LinearRegression().fit(old[X], old["y"])
print("like yesterday:", round(mae(new["y"], new["yesterday"]), 1))
print("like last week:", round(mae(new["y"], new["last_week"]), 1))
print("our model:     ", round(mae(new["y"], model.predict(new[X])), 1))
```

The noise we put in has an average size of about 3.2, so no model can get below that. Ours is close to it.

::: mistake
`rolling(7).mean()` without `shift(1)`. Today's sales are then part of today's feature. The score is fantastic, and in real life you don't have that number yet. It's the leak from chapter 20 in its favourite disguise.
:::

## Testing without a time machine
Never shuffle. Always learn from the past and test on what comes after. To test several times, move forward step by step.

@art folds
{"k":4,"walk":true}
Each round learns a bit more of the past, and is tested on the piece that follows. In scikit-learn it's called TimeSeriesSplit.
@end

## The classic models
There are models made only for time. Know them by name:

| Name | Idea |
|---|---|
| **Exponential smoothing** | a weighted average in which recent days count more |
| **ARIMA** | tomorrow from the last values and the last mistakes, after taking away the trend |
| **SARIMA** | the same, plus a season |
| **Prophet** | a trend, seasons and holidays added up. Made for people who aren't statisticians |

ARIMA wants a series that is **stationary**: its mean and its spread stay the same over time. If it climbs, look at the *change* from day to day instead, with `series.diff()`.

With many series at once, such as 500 shops, boosting on lag features often wins. For very long and tangled ones there are neural networks, which you'll meet in chapter 34.

## Say how sure you are
"We will sell 140" will be wrong. "Between 130 and 150, most likely" is useful, because the shop then knows how much milk to buy. And the further you look ahead, the wider the range has to be.

::: remember
Keep the order. Beat the simple guess. Use only what you would have known on that day.
:::

### A "stupid" question: why can't I shuffle the rows? I've always done that!
Because then you'd learn from next Tuesday to guess last Monday. Test only on days that come *after* what was learnt, as in real life.

## Check yourself
::: ask Why must you not shuffle before splitting?
The model would learn from days after the ones it is tested on. It would know the future.
:::
::: ask A moving average over 7 days makes the weekly pattern disappear. Why 7?
Every window then has each weekday exactly once, so their ups and downs cancel.
:::
::: ask Your model has an average error of 8, and "same as last Friday" has 7. What do you do?
Use last Friday, and look for features that the model lacks, such as holidays and weather.
:::
::: try Add a column `df["festival"]` with a 1 on two days, add 60 to the sales on those days, and train again. What happens if the festival days are only in the last four weeks?
The model can't learn the effect, since it has never seen a festival. A new kind of event needs at least one example in the past, or a person who adds it by hand.
:::
