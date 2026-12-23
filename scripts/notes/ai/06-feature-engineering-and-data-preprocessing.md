# Getting Data Ready
> Filling gaps, turning words into numbers, bringing columns to one size, inventing better features, and doing all of it inside a pipeline so that nothing leaks.
part: Prepare the data
---
## Wash and cut before you cook
A model only eats numbers. No gaps, no words. Your file has empty cells, cities, dates and somebody's age typed as "twenty". So most of the work in real projects happens before any training.

The good news is that it's always the same five jobs.

@art pipe
{"items":[{"step":"1. Fill the gaps","say":"or say that something was missing","things":["25","?","31"]},{"step":"2. Words to numbers","say":"one column for each city","things":["Indore","Bhopal","Indore"]},{"step":"3. One size for all","say":"rupees and years on the same scale","things":["-0.4","1.2","-0.8"]},{"step":"4. Better features","say":"what would a person look at?","things":["price per sq ft","is weekend"]},{"step":"5. Into the model","things":["fit"]}]}
Wash, cut, weigh, season, cook.
@end

## Job 1: gaps
First ask **why** the value is missing. Somebody forgot to type it? Then fill it. Somebody didn't *want* to say it? Then the gap itself is information, and you should keep it as a feature.

| Situation | What to do |
|---|---|
| A few rows out of thousands | drop those rows |
| A number is missing | fill with the **median** |
| A word is missing | fill with "unknown", or the most common one |
| The gap may mean something | fill it, and add a column "was missing" |
| Nearly the whole column is empty | drop the column |

```run
import numpy as np
from sklearn.impute import SimpleImputer

income = np.array([[25.0], [30.0], [np.nan], [28.0], [900.0]])   # thousands
fill = SimpleImputer(strategy="median", add_indicator=True)
print(fill.fit_transform(income))
print("mean would have been", np.nanmean(income))
```

The second column is the note "this one was missing". And look at the mean: one rich person has pulled it to 245, where nobody lives.

## Job 2: words to numbers
You can't multiply by "Indore". A beginner writes Indore = 1, Bhopal = 2, Ujjain = 3. Now the model believes that Ujjain is three times Indore, and that Bhopal lies exactly in between. Nonsense.

So give each city its own column, with a 1 in the right place. This is **one-hot encoding**.

@art grids
{"items":[{"name":"Before","head":["city"],"rows":[["Indore"],["Bhopal"],["Ujjain"]],"tone":[0,1,2]},{"name":"After","head":["Bhopal","Indore","Ujjain"],"rows":[["0","1","0"],["1","0","0"],["0","0","1"]],"tone":[0,1,2]}],"arrows":["one column each"]}
One lamp is on in every row. That's where the name one-hot comes from.
@end

Some words do have an order: small, medium, large. There 0, 1, 2 is right, and it's called **ordinal encoding**.

```run
from sklearn.preprocessing import OneHotEncoder, OrdinalEncoder

city = OneHotEncoder(handle_unknown="ignore", sparse_output=False)
print(city.fit_transform([["Indore"], ["Bhopal"], ["Ujjain"]]))
print("a city it never saw:", city.transform([["Dewas"]]))

size = OrdinalEncoder(categories=[["small", "medium", "large"]])
print(size.fit_transform([["large"], ["small"], ["medium"]]).ravel())
```

`handle_unknown="ignore"` saves you on the day a new city turns up. Without it the program stops.

::: mistake
One-hot on a column with 20,000 different values, such as a phone number or a pin code. You get 20,000 columns that are nearly all zero. Drop it, or group the values first: pin code to area.
:::

## Job 3: one size for all
Two people: age 25 and salary 30,000. Age 60 and salary 30,500. Who is close to whom? To the computer the age hardly matters, because 500 rupees is a much bigger number than 35 years.

**Scaling** brings the columns to the same size, so each gets a fair say.

- **StandardScaler**: take away the mean, divide by the spread. Most values land between −2 and 2. Your normal choice.
- **MinMaxScaler**: squeeze everything between 0 and 1. Good for pixels, bad if there is one giant value.

```run
import numpy as np
from sklearn.preprocessing import StandardScaler

people = np.array([[25, 30000], [60, 30500], [26, 52000], [41, 41000]], dtype=float)
far = lambda a, b: np.linalg.norm(a - b).round(2)
print("before: 1 to 2 =", far(people[0], people[1]), "| 1 to 3 =", far(people[0], people[2]))
s = StandardScaler().fit_transform(people)
print("after:  1 to 2 =", far(s[0], s[1]), "| 1 to 3 =", far(s[0], s[2]))
```

Before scaling, the 25-year-old and the 60-year-old looked like twins. After it, the age counts.

| Needs scaling | Doesn't care |
|---|---|
| K nearest neighbours, SVM, K-means, PCA | Decision trees |
| Linear and logistic models with a penalty | Random forests |
| Neural networks | Gradient boosting |

Why don't trees care? A tree only asks "is it above 30?". The size of the number makes no difference to that question.

## Job 4: better features
This is where a person still beats the machine. You know things about the world that aren't in the table.

```run
import pandas as pd
orders = pd.DataFrame({
    "when": pd.to_datetime(["2026-11-06 20:15", "2026-11-07 13:05", "2026-11-09 09:40"]),
    "amount": [640, 1250, 90], "people": [2, 5, 1],
})
orders["hour"] = orders["when"].dt.hour
orders["weekend"] = orders["when"].dt.dayofweek >= 5
orders["per_person"] = orders["amount"] / orders["people"]
print(orders.drop(columns="when"))
```

A raw date is useless to a model. "Saturday at lunch, ₹250 each" is a story.

Good questions to find features: Is there a rate hiding in two columns? What day is it? How long since the last time? How does this one compare with its group?

### Very long tails
Salaries, house prices and views on a video have a few giants. Taking the logarithm, `np.log1p(x)`, pulls the giants closer, and many models become better at once.

## The quiet killer: leakage
You fill gaps with the mean of *all* rows. Then you split into training and test. The mean already contains the test rows. A little of the exam has leaked into the lesson. This is **data leakage**, and your score looks better than it is.

The rule: **split first. Learn every filling value and every scale from the training rows only.**

```python
scaler.fit(X_train)          # learn mean and spread from training rows
X_train = scaler.transform(X_train)
X_test = scaler.transform(X_test)   # only use them here, never fit
```

## A pipeline does it right for you
Doing this by hand for every column is where mistakes are born. scikit-learn can tie all steps and the model into one object.

```run
import pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

flats = pd.DataFrame({
    "area": [500, 750, None, 1200, 650, 900], "floor": [1, 3, 2, 5, None, 4],
    "city": ["Indore", "Indore", "Bhopal", "Indore", "Bhopal", "Bhopal"], "price": [25, 38, 36, 62, 28, 41]})

numbers = make_pipeline(SimpleImputer(strategy="median"), StandardScaler())
words = OneHotEncoder(handle_unknown="ignore")
ready = ColumnTransformer([("n", numbers, ["area", "floor"]), ("w", words, ["city"])])
model = make_pipeline(ready, LinearRegression())

model.fit(flats.drop(columns="price"), flats["price"])
new = pd.DataFrame({"area": [800], "floor": [None], "city": ["Indore"]})
print("price in lakh:", model.predict(new).round(1))
```

A new flat with a missing floor goes in raw, and a price comes out. The pipeline remembers how to fill, scale and encode, always from the training rows. When you save the model later, all of this is saved with it.

::: remember
Split, then put every step into a Pipeline. It's shorter, and it makes leakage nearly impossible.
:::

### A "stupid" question: red is 1, blue is 2, green is 3. What's wrong with that?
You've just told the model that green is three times as much as red. It believes you! Colours have no order, so give each one its own column with yes or no.

## Check yourself
::: ask Why not write red = 1, green = 2, blue = 3?
It tells the model that blue is more than red, and that green lies in the middle. Colours have no order, so use one-hot.
:::
::: ask You use a random forest. Do you need to scale?
No. Trees only compare a value with a limit, so the size of the numbers doesn't matter.
:::
::: ask You called `scaler.fit_transform` on the test set too. What is wrong?
The test rows were scaled with their own mean and spread, not with those from training. In real life one single new row arrives, and a single row has no spread. Use only `transform`.
:::
::: try Think of three features you could make from a column "date of birth" in a bank's table of loans.
Age today, age when the loan was taken, and years until 60. The raw date itself tells a model nothing.
:::
