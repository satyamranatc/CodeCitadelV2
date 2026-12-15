# Supervised Machine Learning
> Building, training, and choosing between core supervised models: Linear & Logistic Regression, Regularization, Decision Trees, Ensembles (Random Forest, XGBoost, LightGBM), SVM, KNN, and Naive Bayes.
---
## Linear Regression & Regularization (Ridge & Lasso)
**Linear Regression** models a continuous target as a weighted sum of features: `y_hat = w1*x1 + w2*x2 + ... + b`. Training finds weights that minimize **Mean Squared Error (MSE)** between predictions and actual values.

When a model has many features or correlated columns, its weights can grow huge to memorize training noise (**overfitting**). **Regularization** adds a penalty on weight size to the loss function:

| Variant | Penalty added to MSE | Effect on weights | When to use |
|---|---|---|---|
| **Ridge (L2)** | `lambda * sum(w^2)` | Shrinks all weights smoothly toward 0 (rarely exact 0) | Correlated features where most columns contribute |
| **Lasso (L1)** | `lambda * sum(|w|)` | Drives weak feature weights to **exact 0** | Automatic feature selection when only a few columns matter |
| **ElasticNet** | Mix of L1 + L2 | Balances grouping + sparsity | Wide datasets with correlated groups of features |

Let's fit a Linear Regression model from scratch using **gradient descent** on study hours vs exam marks:

```run
# Data: study hours -> exam score
X = [1, 2, 3, 4, 5, 6]
y = [38, 49, 61, 69, 80, 91]

w, b = 0.0, 0.0
lr = 0.02
for _ in range(500):
    dw = sum(2 * ((w * xi + b) - yi) * xi for xi, yi in zip(X, y)) / len(X)
    db = sum(2 * ((w * xi + b) - yi) for xi, yi in zip(X, y)) / len(X)
    w -= lr * dw
    b -= lr * db

print(f"Learned line: score = {w:.2f} * hours + {b:.2f}")
print(f"Predicted score for 4.5 hrs: {w * 4.5 + b:.1f}")
```

## Logistic Regression for Binary & Multiclass
Despite its name, **Logistic Regression** is a **classification** algorithm. It passes the linear score `z = w*x + b` through the **sigmoid function** `1 / (1 + e^-z)` to squash it into a probability between `0` and `1`.

- If `p >= 0.5` (or another business-chosen threshold), predict class `1`; otherwise class `0`.
- For **multiclass** problems (3+ classes), Logistic Regression uses **Softmax** instead of Sigmoid so all class probabilities sum to `1`.
- Loss function: **Binary Cross-Entropy (Log Loss)**, which heavily penalizes confident wrong predictions.

```run
import math

def sigmoid(z):
    return 1 / (1 + math.exp(-z))

for z in [-3, -1, 0, 1, 3]:
    p = sigmoid(z)
    print(f"z = {z:2d} -> probability = {p:.3f} -> class {1 if p >= 0.5 else 0}")
```

## Decision Trees & Ensemble Methods
A **Decision Tree** splits data step by step using the feature and threshold that best separates classes (measured by **Gini Impurity** or **Entropy / Information Gain**). Single deep trees are easy to understand, but they easily overfit.

**Ensembles** combine many trees to get dramatically better accuracy and generalization:

| Ensemble | How trees are built | Core strength | Trade-off |
|---|---|---|---|
| **Random Forest** (Bagging) | Many trees trained in parallel on random subsets of rows & features, then averaged | Great out-of-the-box, resists overfitting, parallelizable | Larger memory footprint, slower inference than a single tree |
| **XGBoost** (Boosting) | Trees trained sequentially — each new tree corrects the previous errors | Gold standard for structured/tabular competitions & business data | Sensitive to hyperparameters (`learning_rate`, `max_depth`) |
| **LightGBM** (Boosting) | Leaf-wise histogram boosting | Extremely fast on large tabular datasets (100k+ rows) | Can overfit small datasets if `num_leaves` is too high |

```python
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier

rf = RandomForestClassifier(n_estimators=200, max_depth=8, random_state=42)
xgb = XGBClassifier(n_estimators=300, learning_rate=0.05, max_depth=5, random_state=42)
```

::: class
Bagging (Random Forest) is like asking 100 independent doctors for a diagnosis and taking the majority vote. Boosting (XGBoost) is like a relay team where each specialist specifically studies the cases the previous doctor got wrong.
:::

## Support Vector Machines (SVM)
An **SVM** searches for the decision boundary (hyperplane) with the **widest margin** between classes. The data points sitting right on the edge of that margin are the **support vectors** — only they determine the boundary.

When data is not linearly separable, the **kernel trick** (such as the **RBF kernel**) implicitly maps points into a higher-dimensional space where a clean boundary exists, without paying the full compute cost of transforming coordinates.

## K-Nearest Neighbors (KNN) & Naive Bayes
- **KNN** does zero training up front (lazy learner). For a new point, it finds the `K` closest training points (by Euclidean or cosine distance) and takes their majority vote (or average). Always scale features first!
- **Naive Bayes** applies Bayes' theorem assuming features are conditionally independent given the class. Despite that "naive" assumption, it is blazingly fast and a strong baseline for text classification and spam filtering.

Let's run a complete KNN classifier in pure Python:

```run
import math
from collections import Counter

# (hours_studied, attendance_pct, label)
train = [(2, 55, "Fail"), (3, 60, "Fail"), (6, 85, "Pass"), (7, 92, "Pass"), (5, 78, "Pass")]

def knn_predict(point, k=3):
    # Scale hours (*10) so both features are on a similar scale
    dist = lambda a, b: math.hypot((a[0] - b[0]) * 10, a[1] - b[1])
    nearest = sorted(train, key=lambda row: dist(point, row))[:k]
    return Counter(row[2] for row in nearest).most_common(1)[0][0]

print("Student (4 hrs, 72%):", knn_predict((4, 72), k=3))
print("Student (2.5 hrs, 58%):", knn_predict((2.5, 58), k=3))
```

::: remember
For **tabular business data** (CSV / SQL tables), gradient-boosted trees (**XGBoost / LightGBM**) and **Random Forests** usually outperform Deep Learning while needing far less data and compute.
:::

::: ask Why does Lasso (L1) produce exact zero weights while Ridge (L2) only shrinks weights close to zero?
The L1 penalty `|w|` has a constant slope all the way to `0` (sharp diamond corners on the axes), pushing weak weights right onto `0`. The L2 penalty `w^2` has slope `2w`, which becomes tiny near `0`, so shrinkage slows down before reaching zero.
:::

::: try Compute the Gini Impurity `1 - sum(p_i^2)` for two buckets: a pure bucket `[5, 0]` and an even 50/50 split `[5, 5]`.
```run
def gini(counts):
    total = sum(counts)
    return 1 - sum((c / total) ** 2 for c in counts)

print("Pure [5, 0]:", round(gini([5, 0]), 3))
print("Even [5, 5]:", round(gini([5, 5]), 3))
```
:::
