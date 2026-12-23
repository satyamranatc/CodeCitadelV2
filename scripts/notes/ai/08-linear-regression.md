# Linear Regression
> Predict a number with a straight line. What best really means, how the line is found, how to read the weights, and when a line is the wrong shape.
---
## The broker's rule
You note the size and the price of a few flats. Bigger ones cost more. You take a ruler and draw a line that passes close to all the dots. Now somebody asks about 800 square feet. You go up from 800 to the line, and read off the price.

That's linear regression. The only question is: **which** line? You and I would draw slightly different ones.

## What "best" means
Take any line. For each flat, look at the gap between the real price and the line. Those red gaps are the mistakes, also called **residuals**.

@art plot
{"x":"area","y":"price","points":[[10,18],[22,34],[32,30],[44,52],[55,48],[66,70],[78,66],[90,88]],"fit":true,"gaps":true}
The best line is the one where the red gaps, squared and added up, are as small as possible.
@end

Why squared? Two reasons. A mistake of −5 and one of +5 must not cancel out. And one big mistake should hurt more than several small ones: 10 squared is 100, but two 5s give only 50.

The average of the squared gaps is the **mean squared error**, MSE. That is the loss.

```run
area  = [500, 650, 800, 1000, 1200]
price = [26, 33, 39, 52, 59]          # lakh

def loss(w, b):
    return sum((w * a + b - p) ** 2 for a, p in zip(area, price)) / len(area)

for w, b in [(0.04, 10), (0.05, 0), (0.05, 2), (0.06, 0)]:
    print(f"price = {w} x area + {b:<3} loss {loss(w, b):.2f}")
```

Four guesses, four losses. The second line is the best of these. There is one still better, and you don't have to find it by guessing.

## Finding it
For a straight line there is an exact answer. It looks at how much area and price move together, and divides by how much area moves alone.

```run
import numpy as np
from sklearn.linear_model import LinearRegression

area  = np.array([500, 650, 800, 1000, 1200])
price = np.array([26, 33, 39, 52, 59])

w = ((area - area.mean()) * (price - price.mean())).sum() / ((area - area.mean()) ** 2).sum()
b = price.mean() - w * area.mean()
print("by hand:     ", round(w, 4), round(b, 2))

model = LinearRegression().fit(area.reshape(-1, 1), price)
print("scikit-learn:", model.coef_[0].round(4), model.intercept_.round(2))
print("900 sq ft ->", model.predict([[900]]).round(1), "lakh")
```

The same numbers, to the last digit. There is no magic inside the library.

With millions of rows or very many columns people use gradient descent instead. It has the next chapter to itself, because all of deep learning runs on it.

## More than one feature
Real prices depend on more than area. Each feature gets its own weight:

`price = w1·area + w2·age + w3·metro + b`

```run
import numpy as np
from sklearn.linear_model import LinearRegression
rng = np.random.default_rng(0)
area  = rng.integers(400, 1500, 200)
age   = rng.integers(0, 30, 200)
metro = rng.integers(0, 2, 200)
price = 0.05 * area - 0.4 * age + 6 * metro + 5 + rng.normal(0, 2, 200)   # the hidden truth

m = LinearRegression().fit(np.column_stack([area, age, metro]), price)
for name, w in zip(["per sq ft", "per year old", "near the metro"], m.coef_):
    print(f"{name:<15} {w:+.2f} lakh")
print("start", m.intercept_.round(1))
```

We hid a rule in the data, added some noise, and the model dug it out again, nearly exactly.

### Reading the weights
"Each extra year takes off 0.4 lakh, **if everything else stays the same**." That last part is important. It's what makes linear regression so loved in business: you can read it aloud in a meeting.

::: mistake
"The weight of area is 0.05 and the weight of metro is 6, so metro matters more." You can't compare them. One is per square foot, the other per metro station. Scale the columns first if you want to compare.
:::

## How good is it?
| Mark | In words | Good because |
|---|---|---|
| **MAE** | the average mistake | easy to say: "about 2 lakh off" |
| **RMSE** | root of the average squared mistake | punishes big mistakes, in the same unit |
| **R²** | how much better than always guessing the mean | 1 is perfect, 0 is no better than the mean |

```run
import numpy as np
from sklearn.metrics import mean_absolute_error, r2_score, root_mean_squared_error
real  = np.array([26, 33, 39, 52, 59])
good  = np.array([27, 32, 40, 50, 60])
oneoff = np.array([26, 33, 39, 52, 49])   # perfect, but for one
for name, p in [("small mistakes", good), ("one big mistake", oneoff)]:
    print(f"{name:<16} MAE {mean_absolute_error(real, p):.1f}  RMSE {root_mean_squared_error(real, p):.1f}  R2 {r2_score(real, p):.2f}")
```

The first has the smaller RMSE by far, though it's never exactly right. If one huge mistake is a disaster for you, look at RMSE. If not, MAE is the honest everyday number.

R² can be below 0. That means: you would have done better by always saying the average.

## When a line is the wrong shape
Four groups of dots can have nearly the same best line, and only one of them deserves it. So always draw the data.

@art plot
{"panels":[{"title":"Fine","points":[[10,20],[22,26],[34,42],[46,44],[58,60],[72,64],[88,84]],"fit":true,"gaps":true,"say":"Small gaps, up and down by chance"},{"title":"A bend","points":[[8,12],[20,44],[32,64],[46,76],[60,78],[74,66],[90,40]],"fit":true,"gaps":true,"say":"All under, all above, all under. There's a curve here"},{"title":"One bully","points":[[10,20],[18,24],[26,22],[34,28],[42,26],[50,30],[94,96]],"fit":true,"gaps":true,"say":"One far dot pulls the whole line"}]}
If the red gaps show a pattern, the line has missed something.
@end

For a bend, give the line a curved feature. Add a column with the area squared, and the same model can draw a curve:

```run
import numpy as np
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import PolynomialFeatures
speed = np.array([[10], [20], [30], [40], [50], [60], [70], [80]])
kmpl  = np.array([22, 33, 42, 48, 50, 47, 41, 31])     # a motorbike
line  = LinearRegression().fit(speed, kmpl)
curve = make_pipeline(PolynomialFeatures(2), LinearRegression()).fit(speed, kmpl)
print("line  R2:", round(line.score(speed, kmpl), 2))
print("curve R2:", round(curve.score(speed, kmpl), 2))
```

It's still called linear, because it's still a sum of weights times features.

::: remember
A straight line can't see a bend, and it's easily bullied by one strange value. It also knows nothing outside the range it has seen: don't ask a line about a flat of 20,000 square feet.
:::

### A "stupid" question: why do we square the mistakes?
So that too much and too little don't cancel out, and so that one big mistake hurts more than ten small ones. Being ₹10 off ten times is annoying. Being ₹100 off once is a problem.

## Check yourself
::: ask What does the model make as small as possible?
The average of the squared gaps between the real values and the line, called MSE.
:::
::: ask Your R² is −0.3 on the test set. What does that tell you?
The model is worse than always saying the average. It has overfitted badly, or the test data is quite different.
:::
::: ask Two columns are "area in square feet" and "area in square metres". What goes wrong with the weights?
They say the same thing, so the model can share the weight between them in any way it likes, even +100 and −99. This is called multicollinearity. Predictions stay fine, but the weights can't be read any more. Drop one.
:::
::: try A taxi company charges for distance and waiting. Make five trips up in Python with ₹14 per km, ₹2 per minute and ₹40 fixed, and let LinearRegression find those three numbers.
`model.coef_` gives 14 and 2, and `model.intercept_` gives 40. Without noise, it finds them exactly.
:::
