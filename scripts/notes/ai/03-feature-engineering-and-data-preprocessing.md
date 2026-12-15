# Feature Engineering & Data Preprocessing
> Turning raw columns into clean model-ready inputs: scaling numbers, encoding categories, selecting informative features, and compressing high-dimensional data with PCA.
---
## Numerical Feature Scaling (StandardScaler & MinMaxScaler)
Suppose one column is `age` (18 to 60) and another is `annual_salary` (₹300,000 to ₹2,500,000). Distance-based models (KNN, SVM, K-Means) and gradient-based models (Linear/Logistic Regression, Neural Networks) will let `annual_salary` dominate the math simply because its numbers are larger.

**Feature scaling** puts numeric columns on a comparable scale:

| Scaler | Formula | Output range | Best for |
|---|---|---|---|
| `StandardScaler` (Z-score) | `(x - mean) / std` | Mean 0, Std 1 (unbounded) | Linear/Logistic Regression, SVM, PCA, Neural Nets |
| `MinMaxScaler` | `(x - min) / (max - min)` | Strictly `[0, 1]` | Image pixels, bounded inputs, KNN |
| `RobustScaler` | `(x - median) / IQR` | Centered at 0 | Datasets with strong outliers |

Tree-based models (Decision Trees, Random Forest, XGBoost) split on rank order (`x <= 500000`), so they **do not require feature scaling**.

Let's run both `StandardScaler` and `MinMaxScaler` on sample salaries right here:

```run
import math

salaries = [300000, 450000, 600000, 900000, 1250000]

# StandardScaler
mean = sum(salaries) / len(salaries)
std = math.sqrt(sum((x - mean) ** 2 for x in salaries) / len(salaries))
z_scaled = [round((x - mean) / std, 3) for x in salaries]

# MinMaxScaler
lo, hi = min(salaries), max(salaries)
mm_scaled = [round((x - lo) / (hi - lo), 3) for x in salaries]

print("StandardScaler:", z_scaled)
print("MinMaxScaler:  ", mm_scaled)
```

## Categorical Encoding (One-Hot & Label Encoding)
Machine learning algorithms expect numbers, not strings like `"Indore"`, `"Pune"`, or `"High"`. How you encode a category depends on whether it has a natural order:

- **Nominal (no order)** — e.g., `city` (`Indore`, `Bhopal`, `Pune`). Use **One-Hot Encoding**: create one binary `0/1` column per category. Assigning `Indore=1, Bhopal=2, Pune=3` would falsely imply `Pune > Indore`.
- **Ordinal (clear order)** — e.g., `education` (`High School < Bachelors < Masters < PhD`). Use **Ordinal / Label Encoding** (`0, 1, 2, 3`) so the model preserves the ranking.
- **High-cardinality categories** (hundreds of zip codes) — Use **Target Encoding** or **Frequency Encoding** (fitted strictly inside cross-validation folds to prevent leakage).

```run
cities = ["Indore", "Bhopal", "Pune", "Indore"]
vocab = sorted(set(cities))

encoded = [{c: int(city == c) for c in vocab} for city in cities]
for city, row in zip(cities, encoded):
    print(f"{city:7s} -> {row}")
```

In production scikit-learn, wrap scalers and encoders in a `ColumnTransformer` + `Pipeline` so preprocessing is automatically fit only on training folds:

```python
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.pipeline import Pipeline
from sklearn.linear_model import LogisticRegression

prep = ColumnTransformer([
    ("num", StandardScaler(), ["age", "salary"]),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["city", "course"]),
])

pipe = Pipeline([
    ("prep", prep),
    ("model", LogisticRegression()),
])
```

## Feature Selection Techniques
More columns do not always produce a better model. Irrelevant or redundant features add noise, slow down training, and increase overfitting (the **curse of dimensionality**).

1. **Filter methods** (fast, model-independent) — Drop constant/near-constant columns, remove highly correlated duplicate pairs (`|r| > 0.95`), or rank features by mutual information / chi-square score.
2. **Wrapper methods** — **Recursive Feature Elimination (RFE)** trains a model repeatedly, dropping the weakest feature each round.
3. **Embedded methods** — Built directly into training: **L1 (Lasso) regularization** drives useless weights to exact zero; **Tree feature importance** ranks features by impurity reduction.

::: remember
Domain-driven **feature creation** often beats switching algorithms. Turning raw `date` into `is_weekend` and `days_since_last_login`, or combining `height` and `weight` into `BMI`, gives the model signal it couldn't easily infer on its own.
:::

## Dimensionality Reduction with PCA
**Principal Component Analysis (PCA)** compresses many correlated numeric features into a smaller set of uncorrelated **principal components** ordered by how much variance they capture.

@art flow
{"items":[["1. Standardize features","Mean 0, Std 1 so every column has equal footing"],["2. Covariance matrix","Measure how every pair of features moves together"],["3. Eigenvectors","Find orthogonal directions of maximum variance"],["4. Project to top K","Keep components explaining ~95% of total variance"]]}
How PCA compresses high-dimensional data while retaining maximum information.
@end

```python
from sklearn.decomposition import PCA

pca = PCA(n_components=0.95)     # keep enough components for 95% variance
X_train_pca = pca.fit_transform(X_train_scaled)
X_test_pca  = pca.transform(X_test_scaled)
print("Original dims:", X_train_scaled.shape[1], "-> Reduced:", X_train_pca.shape[1])
```

::: mistake
Applying PCA *before* `StandardScaler`. Without scaling, the column with the largest numeric units will hijack the first principal component.
:::

::: ask Why shouldn't you use Label Encoding (`0, 1, 2`) on a `color` column (`Red`, `Green`, `Blue`) for Linear Regression?
Linear Regression multiplies features by weights, so `Blue (2)` would be treated as twice `Green (1)` and mathematically between/beyond `Red (0)`. One-Hot Encoding avoids inventing a fake numeric order.
:::

::: try Write a function `minmax(xs)` that scales any list of numbers to `[0, 1]` and handles the edge case where all numbers are identical.
```run
def minmax(xs):
    lo, hi = min(xs), max(xs)
    if hi == lo:
        return [0.0 for _ in xs]
    return [round((x - lo) / (hi - lo), 3) for x in xs]

print(minmax([20, 40, 60, 100]))
print(minmax([5, 5, 5]))
```
:::
