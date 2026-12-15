# Model Evaluation & Hyperparameter Tuning
> Choosing the right classification and regression metrics, avoiding overfitting with K-Fold Cross-Validation, and tuning hyperparameters systematically.
---
## Classification Metrics (Accuracy, Precision, Recall, F1, ROC-AUC)
**Accuracy** alone can be dangerously misleading on imbalanced datasets. If 99% of bank transactions are legitimate and only 1% are fraud, a dumb model that always predicts "Not Fraud" achieves **99% accuracy** while catching **0% of fraud**.

Every binary classifier's predictions fall into a **Confusion Matrix** of four counts: **True Positives (TP)**, **False Positives (FP)**, **True Negatives (TN)**, and **False Negatives (FN)**.

| Metric | Formula | Plain-English meaning | Prioritize when… |
|---|---|---|---|
| **Precision** | `TP / (TP + FP)` | Of everything we flagged positive, how many were truly positive? | False alarms are costly (spam filter, hiring screen) |
| **Recall** | `TP / (TP + FN)` | Of all actual positives, how many did we catch? | Missing a positive is dangerous (cancer screening, fraud) |
| **F1-Score** | `2 * (P * R) / (P + R)` | Harmonic mean balancing Precision and Recall | Imbalanced classes where both FP and FN matter |
| **ROC-AUC** | Area under TPR vs FPR curve | Probability a random positive ranks above a random negative (`0.5` = random, `1.0` = perfect) | Comparing models across all decision thresholds |

Let's compute Accuracy, Precision, Recall, and F1-Score from scratch:

```run
y_true = [1, 1, 1, 0, 0, 0, 0, 0, 1, 0]
y_pred = [1, 1, 0, 0, 0, 1, 0, 0, 1, 0]

tp = sum(t == 1 and p == 1 for t, p in zip(y_true, y_pred))
fp = sum(t == 0 and p == 1 for t, p in zip(y_true, y_pred))
fn = sum(t == 1 and p == 0 for t, p in zip(y_true, y_pred))
tn = sum(t == 0 and p == 0 for t, p in zip(y_true, y_pred))

acc = (tp + tn) / len(y_true)
prec = tp / (tp + fp)
rec = tp / (tp + fn)
f1 = 2 * prec * rec / (prec + rec)

print(f"TP={tp} FP={fp} FN={fn} TN={tn}")
print(f"Accuracy={acc:.2f}, Precision={prec:.2f}, Recall={rec:.2f}, F1={f1:.2f}")
```

## Regression Metrics (MSE, RMSE, MAE, R²)
For continuous predictions, error metrics differ in how harshly they punish large mistakes:

| Metric | Formula | Units | Behavior on outliers |
|---|---|---|---|
| **MAE** | `mean(|y - y_hat|)` | Same as target (e.g. ₹) | Linear penalty — robust to outliers |
| **MSE** | `mean((y - y_hat)^2)` | Squared target | Heavily penalizes large errors |
| **RMSE** | `sqrt(MSE)` | Same as target | Interpretable scale + penalizes big misses |
| **R²** | `1 - SS_res / SS_tot` | Unitless (`<= 1.0`) | Fraction of variance explained (`0` = predicting the mean) |

```run
import math

y_true = [50, 60, 70, 80, 90]
y_pred = [52, 58, 73, 76, 95]

errors = [a - b for a, b in zip(y_true, y_pred)]
mae = sum(abs(e) for e in errors) / len(errors)
mse = sum(e ** 2 for e in errors) / len(errors)
rmse = math.sqrt(mse)
mean_y = sum(y_true) / len(y_true)
r2 = 1 - sum(e ** 2 for e in errors) / sum((y - mean_y) ** 2 for y in y_true)

print(f"MAE={mae:.2f}, RMSE={rmse:.2f}, R2={r2:.4f}")
```

## Train/Test Split & K-Fold Cross-Validation
A model's score on its own training set measures **memorization**, not **generalization**.
- **Underfitting (High Bias)** — Poor score on *both* training and validation sets. Fix: richer features, stronger model, or less regularization.
- **Overfitting (High Variance)** — Near-perfect training score, much weaker validation score. Fix: more data, stronger regularization, simpler model, or dropout/pruning.

A single train/validation split can be lucky or unlucky. **K-Fold Cross-Validation** splits training data into `K` equal slices (commonly `K = 5`), trains `K` times holding out a different slice each time, and averages the `K` validation scores. For classification, always use **Stratified K-Fold** so every fold preserves the exact class ratio.

@art flow
{"items":[["Full dataset","Hold out a final untouched Test set (e.g. 20%)"],["5-Fold CV on Train","Train on 4 folds, validate on 1, rotate 5 times"],["Pick best model","Choose architecture & hyperparameters by CV mean"],["Final evaluation","Measure once on the untouched Test set"]]}
Clean evaluation discipline that prevents overfitting to the test set.
@end

## Hyperparameter Tuning (GridSearchCV, RandomizedSearchCV, Optuna)
**Parameters** are learned from data during training (weights, tree split thresholds). **Hyperparameters** are choices *you* set before training (`max_depth`, `learning_rate`, `C`, `n_estimators`).

| Method | How it searches | Best used when… |
|---|---|---|
| `GridSearchCV` | Tries every combination in a fixed grid | 2–3 hyperparameters with small discrete choices |
| `RandomizedSearchCV` | Samples random combinations from distributions | 4+ hyperparameters; finds near-optimal values much faster |
| **Optuna** (Bayesian) | Uses past trial results to focus on promising regions | Expensive models (XGBoost, LightGBM, Neural Nets) |

```python
from sklearn.model_selection import StratifiedKFold, RandomizedSearchCV
from xgboost import XGBClassifier

cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
search = RandomizedSearchCV(
    XGBClassifier(random_state=42),
    param_distributions={"max_depth": [3, 5, 7], "learning_rate": [0.01, 0.05, 0.1], "n_estimators": [100, 300, 500]},
    n_iter=12, scoring="f1", cv=cv, n_jobs=-1, random_state=42,
)
search.fit(X_train, y_train)
print("Best F1:", search.best_score_, search.best_params_)
```

::: mistake
Tuning hyperparameters on the **test set**. Once you make decisions based on test set scores, the test set is no longer an unbiased estimate of real-world performance. Always tune with Cross-Validation and touch the test set once at the end.
:::

::: ask Why is F1-Score a harmonic mean instead of a simple arithmetic average of Precision and Recall?
If Precision is `1.0` and Recall is `0.02`, an arithmetic average gives a deceptively decent `0.51`. The harmonic mean (`2*P*R/(P+R)`) gives `0.039` — it forces *both* Precision and Recall to be high to earn a high score.
:::

::: try Write a function that computes `MAE` and `RMSE` for `actual = [10, 20, 30]` and `pred = [12, 18, 39]`. Notice how RMSE reacts to the single big miss (`30` vs `39`).
```run
import math

actual, pred = [10, 20, 30], [12, 18, 39]
errs = [a - p for a, p in zip(actual, pred)]
print("MAE :", round(sum(abs(e) for e in errs) / len(errs), 2))
print("RMSE:", round(math.sqrt(sum(e * e for e in errs) / len(errs)), 2))
```
:::
