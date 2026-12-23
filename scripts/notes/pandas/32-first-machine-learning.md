# First Machine Learning
part: The analyst's day
> scikit-learn: splitting, learning, checking, and why a model that is always right is suspicious.
---
## The student who knew the exam paper
Two students. One has understood the chapter. The other got hold of the exam paper beforehand and learnt the answers by heart. Both get full marks. Who's better?

With *this* paper you can't tell. You need a *new* one.

That's the most important idea in machine learning, and it has nothing to do with mathematics: **never test with what was used for learning.**

## What does it mean to learn?
Up to now you've written the rules: "over 40 is hot". Now you show *examples* and let the computer look for the rule itself. That suits when there are many examples and nobody can write down the rule.

| Question | Kind | Example |
|---|---|---|
| How much? | Regression | How many minutes will they wait? |
| Which one? | Classification | Will this guest be unhappy? |
| Who's similar? | Clustering | Which kinds of customers are there? |

## The same four steps every time
Our question: from hour, weekday, temperature and quantity, can we say beforehand how long somebody will wait?

```run away
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split

year["weekday"] = year["day"].dt.dayofweek
X = year[["hour", "weekday", "temp", "quantity"]]
y = year["wait"]

# 1. Lock a fifth of it away
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)

# 2. Choose and learn
model = RandomForestRegressor(n_estimators=200, min_samples_leaf=20, random_state=0)
model.fit(X_train, y_train)

# 3. Predict what it's never seen, and 4. compare
guess = model.predict(X_test)
print(f"Model is off by {mean_absolute_error(y_test, guess):.2f} minutes on average")
print(f"Always saying the average: {mean_absolute_error(y_test, [y_train.mean()] * len(y_test)):.2f}")
```

`X` are the clues, `y` is what you want to know. `fit` learns, `predict` guesses. Whatever model you take, these two words stay the same. That's what's beautiful about scikit-learn.

And look at the last line! Without it, the number above means *nothing*. Someone who always says the average is the **baseline**. Only what's better than that is worth anything. Here the model is a little better, not a lot. That's an honest result: how long you wait depends mostly on things that aren't in our table.

## Learnt by heart
Now let's allow a model to learn everything by heart:

```run away
from sklearn.metrics import mean_absolute_error
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeRegressor

year["weekday"] = year["day"].dt.dayofweek
X, y = year[["hour", "weekday", "temp", "quantity"]], year["wait"]
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=0)

for depth in [1, 3, None]:
    m = DecisionTreeRegressor(max_depth=depth, random_state=0).fit(X_train, y_train)
    seen, new = (mean_absolute_error(b, m.predict(a)) for a, b in [(X_train, y_train), (X_test, y_test)])
    print(f"depth {str(depth):>4}: known data {seen:.2f}, new data {new:.2f}")
```

The last one, without a limit, is nearly perfect on the known data, and the *worst* of all on new data. It got hold of the exam paper. That's called **overfitting**. The opposite, too simple to notice anything, is **underfitting**.

## Yes or no: will somebody be unhappy?
```run away
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import classification_report
from sklearn.model_selection import train_test_split

unhappy = (year["rating"] <= 3).astype(int)
X_train, X_test, y_train, y_test = train_test_split(year[["wait", "temp"]], unhappy, test_size=0.3, random_state=0, stratify=unhappy)
model = LogisticRegression(class_weight="balanced").fit(X_train, y_train)

print(f"Unhappy: {unhappy.mean():.0%}")
print(classification_report(y_test, model.predict(X_test), target_names=["happy", "unhappy"], digits=2))
```

"Only x percent correct" isn't enough. If 14 of 100 are unhappy, somebody who *always* says "happy" is right in 86 percent, and useless. So two questions:

- **Precision:** when it raises the alarm, how often is it right?
- **Recall:** of all the unhappy ones, how many did it find?

Which one matters more? With a disease: recall, overlook nobody. With a spam filter: precision, don't throw away an important letter.

## Preparing without cheating
```python
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler

prepare = make_column_transformer((OneHotEncoder(handle_unknown="ignore"), ["item"]), (StandardScaler(), ["temp", "hour"]))
model = make_pipeline(prepare, LogisticRegression())
model.fit(X_train, y_train)
```

A **pipeline** ties preparation and model together. Then the preparation, too, learns only from the training data. If you scale *before* splitting, the test data has already whispered something. It's called **data leakage**, and it's the most common reason for results that are too good to be true.

::: mistake
99 percent right, and celebrating. First ask: is the answer in the clues? "Was a refund paid?" is a wonderful sign of an unhappy guest. Only you don't know it *beforehand*.
:::

::: class
A weather forecaster who says "Today will be like yesterday" is right quite often. Whoever wants money for a better forecast has to beat *him* first.
:::

### A "stupid" question: is this already AI?
It's a part of it, and the one that companies use every day: prices, stocks, warnings. How the rest works, up to language models, is in [the AI notes](/notes/ai), from the very beginning.

## Check yourself
::: ask Why do you put part of the data aside?
To check how the model does with something it has never seen.
:::
::: ask What is overfitting?
The model has learnt the examples by heart, chance included, and is bad on new data.
:::
::: ask What's a baseline?
A very simple prediction, such as always the average, that every model has to beat first.
:::
::: ask Interview: precision or recall?
It depends on which mistake is more expensive. Overlooking is bad with diseases, so recall. False alarms are bad with spam, so precision. I'd ask what each mistake costs.
:::
::: try Add the item as a clue to the waiting-time model. Does it get better on new data?
Write down your guess *beforehand*. And what would have to be in the table to really predict it?
:::

::: remember
Never test with the exam paper that was learnt. Always beat the average first. And be suspicious when it's too good.
:::
