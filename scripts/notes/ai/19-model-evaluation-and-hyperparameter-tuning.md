# Cross-Validation and Tuning
> One exam can be luck. How to test five times with the same rows, how to turn a model's knobs without fooling yourself, and how to read learning curves.
---
## Lucky exams
You split your data once and get 91%. Your friend splits with another `random_state` and gets 84%. Same data, same model. Who is right?

Both were lucky or unlucky with their 20%. With one exam you can't tell skill from luck.

```run
from sklearn.datasets import load_wine
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
X, y = load_wine(return_X_y=True)
scores = []
for seed in range(8):
    a, b, ya, yb = train_test_split(X, y, test_size=0.2, random_state=seed)
    scores.append(round(DecisionTreeClassifier(random_state=0).fit(a, ya).score(b, yb), 2))
print(scores)
```

## Everybody sits the exam once
**Cross-validation** cuts the rows into five parts. Each part is the exam once, while the other four are the lessons. You get five marks, and take the average.

@art folds
{"k":5,"scores":["0.94","0.83","0.89","0.91","0.86"]}
Every row is tested exactly once, and never by a model that has learned from it.
@end

```run
from sklearn.datasets import load_wine
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeClassifier
X, y = load_wine(return_X_y=True)
marks = cross_val_score(DecisionTreeClassifier(random_state=0), X, y, cv=5)
print(marks.round(2))
print(f"{marks.mean():.2f} plus or minus {marks.std():.2f}")
```

Report both numbers. If model A has 0.90 ± 0.04 and model B 0.91 ± 0.04, you haven't shown that B is better.

| Your rows | Use |
|---|---|
| labels, some of them rare | `StratifiedKFold`. It's what `cv=5` does for classifiers |
| several rows from the same person | `GroupKFold`, so nobody is on both sides |
| dates | `TimeSeriesSplit`, so you never learn from the future |
| very few rows | more folds, such as 10 |

::: mistake
Ten X-rays for each patient, shuffled at random. The same patient is in the lessons and in the exam, and the model recognises the person, not the illness. Results like this have even been published. Keep every patient on one side.
:::

## Knobs and weights
A model has two kinds of numbers:

- **Parameters** are learned from the data: the weights, the questions in a tree.
- **Hyperparameters** are chosen by you before training: K, the depth, the learning rate. They are the knobs.

Turning the knobs well is called **tuning**.

## Three ways to search
@art plot
{"panels":[{"title":"Grid","points":[[15,15],[38,15],[61,15],[84,15],[15,38],[38,38],[61,38],[84,38],[15,61],[38,61],[61,61],[84,61],[15,84],[38,84],[61,84],[84,84]],"rings":[[70,50,20]],"say":"Every combination. Thorough and slow"},{"title":"Random","points":[[8,52],[17,20],[22,88],[31,64],[36,10],[43,42],[49,78],[55,28],[60,94],[66,56],[70,14],[74,70],[81,36],[87,84],[92,48],[12,74]],"rings":[[70,50,20]],"say":"The same number of tries, at more different values"},{"title":"Smart","points":[[14,80],[30,24],[50,86],[88,20],[60,40],[76,62],[64,52],[72,44],[70,54],[74,50],[67,47],[90,80]],"rings":[[70,50,20]],"say":"It learns where good results were, and looks there"}]}
Each dot is one try, and the red ring is the best spot, which nobody knows. Two knobs: one goes right, the other goes up.
@end

- **Grid search** tries every combination. Fine for two knobs.
- **Random search** tries random ones. Usually better for the same time, because most knobs hardly matter, and it tries more values of those that do.
- **Bayesian search**, for example with the Optuna library, learns from the tries so far. Good when each try is slow.

```run
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import RandomizedSearchCV, train_test_split
X, y = load_breast_cancer(return_X_y=True)
a, b, ya, yb = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)   # b is locked away

knobs = {"n_estimators": [50, 100, 200], "max_depth": [3, 5, 8, None], "min_samples_leaf": [1, 2, 4, 8], "max_features": ["sqrt", 0.5]}
search = RandomizedSearchCV(RandomForestClassifier(random_state=0), knobs, n_iter=8, cv=4, random_state=0)
search.fit(a, ya)
print("best knobs:", search.best_params_)
print("in cross-validation:", round(search.best_score_, 3))
print("on the locked rows: ", round(search.score(b, yb), 3))
```

### Tuning a pipeline
Put the steps into a pipeline and tune that, so each fold is filled and scaled by itself. The name of a knob is the step, two underscores, then the knob.

```run
from sklearn.datasets import load_wine
from sklearn.model_selection import GridSearchCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
X, y = load_wine(return_X_y=True)
pipe = make_pipeline(StandardScaler(), SVC())
g = GridSearchCV(pipe, {"svc__C": [0.1, 1, 10], "svc__gamma": ["scale", 0.01, 0.1]}, cv=5).fit(X, y)
print(g.best_params_, round(g.best_score_, 3))
```

## Learning curves: what should I do next?
Should you collect more data, or get a better model? Draw the score for 100 rows, 200 rows, 400 rows, and look at the gap.

@art plot
{"panels":[{"title":"More data will help","points":[],"lines":[{"pts":[[6,98],[25,96],[50,94],[75,92],[96,91]],"wide":true},{"pts":[[6,36],[25,52],[50,64],[75,72],[96,78]],"wide":true,"tone":"gold"}],"say":"A wide gap that is still closing. The model overfits"},{"title":"More data won't help","points":[],"lines":[{"pts":[[6,74],[25,64],[50,61],[75,60],[96,60]],"wide":true},{"pts":[[6,40],[25,52],[50,56],[75,57],[96,58]],"wide":true,"tone":"gold"}],"say":"They have met, low down. You need better features or a stronger model"}]}
Right means more rows, up means a better score. Blue is on rows it knows, gold is on new ones.
@end

This little picture can save you a month of collecting data that wouldn't have helped.

## The right order
1. Lock the test set away.
2. Compare a few models with cross-validation.
3. Tune the best one or two, also with cross-validation.
4. Train once more on all the training rows with the best knobs.
5. Open the test set once. That is the number you report.

::: remember
Cross-validate to choose. Test once to report. And tune only after the features are good.
:::

### A "stupid" question: may I try until the test looks good?
Each time you look, a little of the test leaks into your choice. After fifty tries you've found the luckiest one. Use cross-validation for trying, and open the real test once, at the very end.

## Check yourself
::: ask With 5 folds and 12 combinations, how many models does a grid search train?
60, and one more at the end with the best knobs on all rows.
:::
::: ask Is the K in KNN a parameter or a hyperparameter?
A hyperparameter. You choose it. The data doesn't tell you directly.
:::
::: ask The best score in the search is 0.96, and on the locked rows 0.93. Is something broken?
No, that's normal. You took the best out of many tries, and a part of that was luck. The 0.93 is the honest one.
:::
::: try Run the first program with a `RandomForestClassifier(random_state=0)` instead of a tree. Compare how much the marks jump.
They jump less and are higher. A forest is calmer than one tree.
:::
