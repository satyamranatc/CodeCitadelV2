# Ridge and Lasso
> How a small fine on big weights stops a model from learning by heart. Ridge, lasso, the penalty knob, and when to use which.
---
## A shopkeeper with too many reasons
A shopkeeper explains yesterday's sales: "It was Tuesday, that's plus 900. A red car drove past, minus 870. My cousin called, plus 410." It adds up exactly. And it's useless for tomorrow.

A model with many features does the same. It finds big weights that cancel each other out and fit every little accident in the training rows. Very big weights are a sign of overfitting.

**Regularization** is a simple cure. You tell the model: "Make the mistakes small, **and** keep your weights small." Each rupee of weight costs a fine. Now a weight only grows if it really earns its place.

`loss = mistakes + alpha × size of the weights`

@art triad
{"corners":["Small loss","Fit the data","Small weights"],"sides":["learn the|examples","alpha decides|who wins","stay calm,|no wild jumps"]}
With alpha = 0 it's plain linear regression. With a giant alpha all weights go to zero, and the model always says the average.
@end

## Two kinds of fine
| | Ridge, also L2 | Lasso, also L1 |
|---|---|---|
| The fine is on | weight **squared** | size of the weight, without its sign |
| What it does | makes all weights smaller, none quite zero | pushes the useless ones to **exactly zero** |
| Feels like | everyone tightens their belt | some people are sent home |
| Use it when | most features help a little | you think only a few matter |

Why does one reach zero and the other not? With squares, the fine on a tiny weight is nearly nothing: 0.01 squared is 0.0001. So ridge stops caring. With lasso the last little bit costs as much as the first, so it pays to go all the way to zero.

## Watch it work
We make 10 features. Only three of them have anything to do with the answer. The other seven are noise.

```run
import numpy as np
from sklearn.linear_model import Lasso, LinearRegression, Ridge
rng = np.random.default_rng(1)
X = rng.normal(size=(25, 10))
truth = np.array([5, -3, 2, 0, 0, 0, 0, 0, 0, 0])
y = X @ truth + rng.normal(0, 3, 25)

print("truth ", truth)
for name, m in [("plain ", LinearRegression()), ("ridge ", Ridge(alpha=5)), ("lasso ", Lasso(alpha=0.6))]:
    print(name, m.fit(X, y).coef_.round(1) + 0)
```

Plain regression gives every noise column a weight. Ridge makes them smaller. Lasso throws most of them out. It has chosen the features for you.

## Does it help on new rows?
That is the only thing that counts.

```run
import numpy as np
from sklearn.linear_model import Lasso, LinearRegression, Ridge
from sklearn.metrics import r2_score
rng = np.random.default_rng(4)
w = np.r_[5, -3, 2, np.zeros(37)]
X, X_new = rng.normal(size=(50, 40)), rng.normal(size=(500, 40))
y, y_new = X @ w + rng.normal(0, 3, 50), X_new @ w + rng.normal(0, 3, 500)

print("                old rows  new rows")
for name, m in [("plain", LinearRegression()), ("ridge, alpha 10", Ridge(alpha=10)), ("lasso, alpha 0.5", Lasso(alpha=0.5))]:
    m.fit(X, y)
    print(f"{name:<17} {m.score(X, y):>6.2f} {r2_score(y_new, m.predict(X_new)):>9.2f}")
```

40 features and only 50 rows: an invitation to learn by heart. Plain regression is the best on old rows and the worst on new ones. The fine makes it a little worse at home and much better outside.

## Choosing alpha
Too little does nothing. Too much flattens everything. You can't know the right value beforehand, so try several and let cross-validation choose. There are ready-made versions for exactly that.

```run
import numpy as np
from sklearn.datasets import load_diabetes
from sklearn.linear_model import LassoCV
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
data = load_diabetes()
m = make_pipeline(StandardScaler(), LassoCV(cv=5, random_state=0)).fit(data.data, data.target)
lasso = m[-1]
print("alpha it chose:", round(lasso.alpha_, 2))
for name, w in sorted(zip(data.feature_names, lasso.coef_), key=lambda t: -abs(t[1])):
    print(f"{name:<4} {w:+7.1f}", "" if abs(w) > 0.01 else " <- sent home")
```

@art curve
{"x":"alpha, the size of the fine","y":"mistakes","lines":[{"name":"on rows it knows","points":[[2,10],[25,15],[50,27],[75,52],[98,86]]},{"name":"on new rows","tone":"gold","points":[[2,74],[20,48],[42,36],[60,42],[80,66],[98,90]]}],"marks":[[42,"best alpha"]]}
Left: it learns by heart. Right: it's too lazy to learn. You have seen this picture before, only turned around.
@end

::: mistake
Forgetting to scale before ridge or lasso. The fine looks at the size of the weights. "Area in square feet" needs a tiny weight and "area in acres" a giant one for the same effect, so only the second would be punished.
:::

## A bit of both
When features come in groups that move together, lasso picks one of them almost by chance and drops the others. **ElasticNet** mixes the two fines: it can drop features, and it treats twins fairly.

You will meet the same idea again and again: `C` in logistic regression and SVM, `max_depth` for trees, `weight_decay` and dropout in neural networks. Different names, one thought: **don't let the model become wilder than it needs to be.**

::: remember
Ridge shrinks. Lasso also selects. Scale first, then let cross-validation choose alpha.
:::

### A "stupid" question: why punish a model? It didn't do anything!
You're only taking away its excuses. Whoever has to pay for every reason keeps only the good ones. The red car goes, and Tuesday stays.

## Check yourself
::: ask What happens when alpha is 0? And when it's a million?
At 0 there is no fine, so it's plain linear regression. At a million every weight is pressed to about zero, and the model answers with the average every time.
:::
::: ask You have 500 columns and believe that about 10 matter. Which one?
Lasso. It sets the useless weights to exactly zero, so you can read off what is left.
:::
::: ask The training score got worse after adding a penalty. Is that bad?
No, that is the plan. You give up a bit of memory to do better on new rows. Look at the test score.
:::
::: try In the first program set the alpha of lasso to 0.05, then to 3. Count the zeros each time.
With a small fine only a few weights are zero. With a big one just the strongest feature survives, and its weight has shrunk from 5 to about 0.2.
:::
