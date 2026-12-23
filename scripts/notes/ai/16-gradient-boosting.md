# Gradient Boosting and XGBoost
> Trees that learn from each other's mistakes, one after another. The idea by hand, the modern libraries, and the few knobs that matter.
---
## Fixing what is left
You guess a friend's weight. "60 kilos?" Too low by 12. A second person looks only at what is missing and says "plus 8". Now 4 are missing. A third says "plus 3". Nobody had to know the answer. Each one only fixed a part of what was still wrong.

That is **boosting**. In a forest all trees work side by side and vote. In boosting they stand in a line, and each learns from the **mistakes** that are left over.

@art compare
{"left":{"title":"Random forest","sub":"Side by side","points":["Every tree solves the whole problem","Deep trees, then a vote","Hard to spoil","Good without tuning"]},"right":{"title":"Boosting","sub":"One after another","points":["Every tree fixes what is left","Small trees, added up","Can overfit if you go on too long","Often the best score on tables"]}}
A committee on the left, a relay team on the right.
@end

## By hand
We start with the average for everybody. Then a small tree learns the gaps, and we add a part of its answer. And again.

```run
import numpy as np
from sklearn.tree import DecisionTreeRegressor
area  = np.array([[4], [5], [6], [8], [10], [12]])
price = np.array([20, 24, 31, 40, 52, 61])

guess = np.full(6, price.mean())
print("start ", guess.round(0), "average gap", np.abs(price - guess).mean().round(1))
for n in range(1, 41):
    tree = DecisionTreeRegressor(max_depth=1).fit(area, price - guess)   # learn the gaps
    guess += 0.3 * tree.predict(area)                                    # add a little
    if n in (1, 5, 40):
        print(f"{n:>2} trees", guess.round(0), "average gap", np.abs(price - guess).mean().round(1))
```

Each tree asks just **one** question. Alone it's nearly useless. Forty of them, each repairing a bit, follow the prices closely.

@art plot
{"panels":[{"title":"1 tree","points":[[10,16],[20,20],[32,34],[46,40],[60,62],[74,70],[90,88]],"lines":[{"pts":[[4,36],[53,36],[53,58],[96,58]],"wide":true}],"say":"One step. Crude"},{"title":"5 trees","points":[[10,16],[20,20],[32,34],[46,40],[60,62],[74,70],[90,88]],"lines":[{"pts":[[4,22],[26,22],[26,38],[53,38],[53,63],[82,63],[82,76],[96,76]],"wide":true}],"say":"More steps where the gaps were"},{"title":"40 trees","points":[[10,16],[20,20],[32,34],[46,40],[60,62],[74,70],[90,88]],"lines":[{"pts":[[4,17],[15,17],[15,21],[26,21],[26,34],[39,34],[39,40],[53,40],[53,61],[67,61],[67,71],[82,71],[82,87],[96,87]],"wide":true}],"say":"It follows the dots. Soon it will follow the noise too"}]}
A staircase that gets finer with each tree. Sketched.
@end

**Gradient** is in the name because the gaps are the slope of the loss. So boosting is gradient descent. Only, each step is a tree instead of a change of weights.

## The 0.3 is important
It's the **learning rate**. Adding the whole correction at once would jump to every noisy value. Small corrections from many trees are safer.

The two belong together: a smaller rate needs more trees. How many? Keep going as long as a validation set improves, then stop. That is **early stopping**, and it saves you from guessing.

@art curve
{"x":"number of trees","y":"mistakes","lines":[{"name":"on rows it knows","points":[[0,92],[12,56],[30,30],[55,14],[100,4]]},{"name":"on validation rows","tone":"gold","points":[[0,94],[12,62],[30,42],[48,36],[70,42],[100,56]]}],"marks":[[48,"stop here"]]}
A forest can't have too many trees. Boosting can.
@end

## The libraries
scikit-learn has a fast one built in. It even takes gaps in the data without complaint.

```run
from sklearn.datasets import make_classification
from sklearn.ensemble import HistGradientBoostingClassifier, RandomForestClassifier
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
X, y = make_classification(4000, 20, n_informative=10, n_redundant=2, n_clusters_per_class=4, flip_y=0.03, random_state=7)
a, b, ya, yb = train_test_split(X, y, random_state=0)
for name, m in [("one tree", DecisionTreeClassifier(random_state=0)),
                ("forest", RandomForestClassifier(200, random_state=0)),
                ("boosting", HistGradientBoostingClassifier(learning_rate=0.1, max_iter=500, early_stopping=True, random_state=0))]:
    m.fit(a, ya)
    print(f"{name:<9} {m.score(b, yb):.3f}", f"(stopped after {m.n_iter_} trees)" if name == "boosting" else "")
```

The forest and boosting are level here, which is common before any tuning. Boosting usually pulls ahead once you turn its knobs.

At work you will hear three other names. They are the same idea, built for speed and large tables.

| Library | Known for |
|---|---|
| **XGBoost** | the classic. Has its own penalties against overfitting |
| **LightGBM** | very fast on millions of rows |
| **CatBoost** | handles word columns by itself, good with default settings |

```python
from xgboost import XGBClassifier      # pip install xgboost
model = XGBClassifier(n_estimators=2000, learning_rate=0.05, max_depth=6,
                      subsample=0.8, colsample_bytree=0.8, early_stopping_rounds=50)
model.fit(X_train, y_train, eval_set=[(X_val, y_val)], verbose=False)
```

## Knobs, in the order to turn them
1. `learning_rate` 0.05 to 0.1, with early stopping to find the number of trees.
2. `max_depth` 3 to 8. Deeper trees see more complicated combinations, and overfit sooner.
3. `subsample` and `colsample_bytree` around 0.8: each tree sees only some rows and columns. An idea borrowed from the forest.
4. The penalties, such as `reg_lambda`, at the end, if at all.

::: mistake
Turning fifteen knobs for a week to gain 0.2%. A single good new feature often gives more than all of them together.
:::

## An older cousin
**AdaBoost**, from 1995, has the same spirit. It doesn't learn the gaps. After each tree it gives the rows that were judged wrongly more weight, so the next tree looks harder at them. You may be asked about it in an interview.

::: remember
For a table with rows and columns, try boosting. For a first quick answer, a forest. For pictures and language, neural networks.
:::

### A "stupid" question: forest or boosting, I can't keep them apart!
In the forest everyone guesses at the same time, and nobody listens to anybody. In boosting they stand in a queue, and each one repairs what the one before left over.

## Check yourself
::: ask What does the second tree in boosting learn?
The gaps that are left after the first one, not the original answers.
:::
::: ask You halve the learning rate. What else should you change?
Allow about twice as many trees.
:::
::: ask Why can't you train the trees of a boosting model side by side on ten computers, as with a forest?
Each tree needs the mistakes of the one before it. Libraries do speed up the work *inside* each tree.
:::
::: try In the program by hand, use 1.0 instead of 0.3, then 0.05. Compare the gap after 40 trees.
With 1.0 the gap is nearly gone, which means it has learned even the noise. With 0.05 it's still far off after 40 trees, so it would need many more.
:::
