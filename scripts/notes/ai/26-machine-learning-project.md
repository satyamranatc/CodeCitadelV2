# A Whole Project, Start to Finish
> One realistic project from the question to a saved model: look, clean, split, compare, tune, judge and explain. Use it as a template for your own.
---
## The question
A phone company loses customers. Keeping one costs ₹100 as a discount. Losing one costs ₹1,500. The boss asks: "Who is about to leave, so that we can call them?"

Before any code, write four lines:

1. **What do we predict?** Will this customer leave within 30 days, yes or no.
2. **Who does something with it?** The call centre. It can make 200 calls a week.
3. **Which mistake is worse?** Missing a leaver: ₹1,500. A needless call: ₹100.
4. **What is the simple way today?** They call people at random.

That is half the project. Now the data.

## 1. Get it and look at it
We build the table ourselves, with the kind of mess that real ones have.

```run
import numpy as np, pandas as pd
def customers(n=4000, seed=1):
    r = np.random.default_rng(seed)
    d = pd.DataFrame({"months": r.integers(1, 60, n), "bill": r.normal(400, 120, n).round(), "complaints": r.poisson(0.7, n),
                      "data_gb": r.gamma(3, 6, n).round(1), "plan": r.choice(["basic", "family", "pro"], n, p=[.5, .3, .2]), "city": r.choice(["Indore", "Bhopal", "Ujjain"], n)})
    z = -2.6 - 0.045 * d.months + 1.0 * d.complaints + 0.004 * (d.bill - 400) - 0.03 * d.data_gb + (d.plan == "basic") * 0.7 + (d.months < 6) * 0.9
    d["left"] = (r.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    d.loc[r.random(n) < 0.06, "data_gb"] = np.nan
    return d

df = customers()
print(df.head(3).to_string())
print("\nmissing:", df.isna().sum().sum(), "in data_gb | left:", f"{df['left'].mean():.1%}")
print(df.groupby("complaints")["left"].mean().round(2).head(4).to_string())
```

About one in fourteen leaves, so accuracy will lie. And each complaint makes leaving much more likely. That already is an answer for the boss.

## 2. Split, then build the pipeline
```python
X, y = df.drop(columns="left"), df["left"]
X_old, X_new, y_old, y_new = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)

ready = ColumnTransformer([
    ("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["months", "bill", "complaints", "data_gb"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["plan", "city"]),
])
```

The test rows go into the drawer now, and stay there until step 5.

## 3. Compare
We measure with average precision, because leavers are rare. A random order would get about the share of leavers, which is 0.07.

```run
import numpy as np, pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
def customers(n=4000, seed=1):
    r = np.random.default_rng(seed)
    d = pd.DataFrame({"months": r.integers(1, 60, n), "bill": r.normal(400, 120, n).round(), "complaints": r.poisson(0.7, n),
                      "data_gb": r.gamma(3, 6, n).round(1), "plan": r.choice(["basic", "family", "pro"], n, p=[.5, .3, .2]), "city": r.choice(["Indore", "Bhopal", "Ujjain"], n)})
    z = -2.6 - 0.045 * d.months + 1.0 * d.complaints + 0.004 * (d.bill - 400) - 0.03 * d.data_gb + (d.plan == "basic") * 0.7 + (d.months < 6) * 0.9
    d["left"] = (r.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    d.loc[r.random(n) < 0.06, "data_gb"] = np.nan
    return d
df = customers(); X, y = df.drop(columns="left"), df["left"]
X_old, X_new, y_old, y_new = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
ready = ColumnTransformer([("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["months", "bill", "complaints", "data_gb"]),
                           ("cat", OneHotEncoder(handle_unknown="ignore", sparse_output=False), ["plan", "city"])])
for name, m in [("logistic", LogisticRegression()), ("forest", RandomForestClassifier(200, min_samples_leaf=5, random_state=0)), ("boosting", HistGradientBoostingClassifier(learning_rate=0.05, max_iter=100, random_state=0))]:
    s = cross_val_score(make_pipeline(ready, m), X_old, y_old, cv=5, scoring="average_precision")
    print(f"{name:<9} {s.mean():.2f} plus or minus {s.std():.2f}")
```

The simplest one is as good as the forest, and better than boosting. That happens more often than people admit. It's also the easiest to explain, so we take it.

## 4. Choose the limit with money
Here the numbers of the boss come in. Every call costs ₹100. Say that a call keeps half of those who wanted to leave, so a right call saves ₹750 on average.

```run
import numpy as np, pandas as pd
from sklearn.compose import ColumnTransformer
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_predict, train_test_split
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
def customers(n=4000, seed=1):
    r = np.random.default_rng(seed)
    d = pd.DataFrame({"months": r.integers(1, 60, n), "bill": r.normal(400, 120, n).round(), "complaints": r.poisson(0.7, n),
                      "data_gb": r.gamma(3, 6, n).round(1), "plan": r.choice(["basic", "family", "pro"], n, p=[.5, .3, .2]), "city": r.choice(["Indore", "Bhopal", "Ujjain"], n)})
    z = -2.6 - 0.045 * d.months + 1.0 * d.complaints + 0.004 * (d.bill - 400) - 0.03 * d.data_gb + (d.plan == "basic") * 0.7 + (d.months < 6) * 0.9
    d["left"] = (r.random(n) < 1 / (1 + np.exp(-z))).astype(int)
    d.loc[r.random(n) < 0.06, "data_gb"] = np.nan
    return d
df = customers(); X, y = df.drop(columns="left"), df["left"]
X_old, X_new, y_old, y_new = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
ready = ColumnTransformer([("num", make_pipeline(SimpleImputer(strategy="median"), StandardScaler()), ["months", "bill", "complaints", "data_gb"]),
                           ("cat", OneHotEncoder(handle_unknown="ignore"), ["plan", "city"])])
model = make_pipeline(ready, LogisticRegression())

def money(real, call): return int(750 * (real & call).sum() - 100 * call.sum())
p = cross_val_predict(model, X_old, y_old, cv=5, method="predict_proba")[:, 1]      # never the test rows
limits = np.arange(0.02, 0.6, 0.01)
best = limits[np.argmax([money(y_old == 1, p > t) for t in limits])]
print("best limit:", round(best, 2))

model.fit(X_old, y_old)                                                             # 5. open the drawer, once
call, real = model.predict_proba(X_new)[:, 1] > best, (y_new == 1).to_numpy()
print(f"of {real.sum()} leavers we reach {(real & call).sum()}, with {call.sum()} calls to {len(real)} customers")
print("saved with the model: ₹", money(real, call))
print("calling everyone:     ₹", money(real, np.ones(len(real), bool)))

names = model[0].get_feature_names_out()
for i in np.argsort(-abs(model[1].coef_[0]))[:4]:
    print(f"  {names[i]:<16} {model[1].coef_[0][i]:+.2f}")
```

Look at the limit. It's far from 0.5. A call is cheap and a lost customer is dear, so it pays to call even when the chance is small.

## 6. Tell it in plain words
Nobody in the meeting wants to hear "average precision". Say this:

@art talk
{"who":["You","Boss"],"says":[[0,1,"I can tell who may leave"],[1,0,"How good is it?"],[0,1,"We call 1 in 7, and reach over half"],[1,0,"Why do they leave?"],[0,1,"Complaints, and the first months"],[1,0,"Then fix the complaints first"]]}
The model started the talk. The best idea came from a person.
@end

## 7. Save it
```python
import joblib
joblib.dump(model, "leavers.joblib")     # the pipeline: filling, scaling, encoding, model
model = joblib.load("leavers.joblib")    # tomorrow, in another program
```

How to put it online and keep an eye on it is the subject of chapter 38.

::: mistake
A notebook with 80 cells that only works if you run them in a secret order. At the end press "Restart and run all". If it breaks, it isn't finished.
:::

::: remember
Question, look, split, pipeline, compare, choose the limit with money, test once, explain. Keep this page open during your first three projects.
:::

### A "stupid" question: why do we begin with money and not with the model?
Because the model doesn't know that a wrong guess here costs 100 and there 1,500. You do. This one sentence changes the result more than any clever algorithm.

## Check yourself
::: ask Why did we choose the limit with cross-validation and not on the test rows?
Choosing is a kind of learning. If the test rows help to choose, they can no longer give an honest mark.
:::
::: ask The best limit was far below 0.5. Why?
Missing a leaver costs much more than a needless call. So it pays to call even people with a small chance of leaving.
:::
::: ask Logistic regression kept up with a forest of 200 trees. How can that be?
The truth behind this table is mostly a sum of effects, which is exactly the shape that logistic regression has. The right shape makes up for a lot of strength.
:::
::: try Do this project with real data. Search for "telco customer churn" on Kaggle, and go through the same seven steps.
Look out for a column with total charges: it's stored as text, and a few cells are blank. And ask for each column if you would know it *before* the customer leaves.
:::
