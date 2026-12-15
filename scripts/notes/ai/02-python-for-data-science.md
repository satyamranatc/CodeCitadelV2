# Python for Data Science
> Mastering NumPy arrays and vectorization, Pandas DataFrames, cleaning missing values and outliers, and exploratory data visualization with Matplotlib and Seaborn.
---
## NumPy N-Dimensional Arrays & Vectorization
Plain Python lists are flexible, but looping over a million numbers in Python is slow because every element is a boxed Python object. **NumPy** stores numbers contiguously in C memory (`ndarray`) and runs math across entire arrays at once — a technique called **vectorization**.

```python
import numpy as np

marks = np.array([72, 85, 90, 64, 78])
curved = marks + 5                 # vectorized: adds 5 to every element at C speed
normalized = (marks - marks.mean()) / marks.std()

matrix = np.array([[1, 2, 3],
                   [4, 5, 6]])
print(matrix.shape)                # (2, 3) -> 2 rows, 3 columns
print(matrix.sum(axis=0))          # column sums: [5, 7, 9]
print(matrix.sum(axis=1))          # row sums:    [6, 15]
```

Key NumPy concepts every ML engineer uses daily:
- **Shape & Axes** — `axis=0` collapses down rows (one result per column); `axis=1` collapses across columns (one result per row).
- **Broadcasting** — Adding a 1D array of column means to a 2D matrix automatically stretches across rows without copying memory.
- **Boolean masking** — `marks[marks >= 80]` selects all passing honors scores in one expression.

Here is the exact same axis-wise logic and boolean filtering running in pure Python so you can test the mechanics directly:

```run
matrix = [
    [72, 85, 90],
    [64, 78, 88],
    [91, 94, 82],
]

col_means = [sum(row[c] for row in matrix) / len(matrix) for c in range(3)]
row_means = [sum(row) / len(row) for row in matrix]

print("Column means (axis=0):", [round(x, 1) for x in col_means])
print("Row means    (axis=1):", [round(x, 1) for x in row_means])
```

## Pandas DataFrames, Series & Indexing
If NumPy is a fast calculator for numbers, **Pandas** is a programmable spreadsheet for mixed tabular data (names, dates, categories, and numbers).

- A **Series** is a single labeled column.
- A **DataFrame** is a table of aligned Series sharing an index.

| Operation | Pandas syntax | What it does |
|---|---|---|
| Load CSV | `df = pd.read_csv("students.csv")` | Reads a CSV file into a DataFrame |
| Inspect | `df.head()`, `df.info()`, `df.describe()` | First 5 rows, column types/nulls, summary stats |
| Label select | `df.loc[0:5, ["name", "score"]]` | Selects by row/column labels |
| Position select | `df.iloc[:5, :2]` | Selects by integer row/column positions |
| Filter | `df[df["score"] >= 80]` | Keeps rows matching a condition |
| Group & aggregate | `df.groupby("batch")["score"].mean()` | Average score per batch |

```python
import pandas as pd

df = pd.DataFrame({
    "student": ["Asha", "Kabir", "Meera", "Rohan"],
    "batch":   ["Python", "Python", "Data", "Data"],
    "score":   [88, 74, 92, 81],
})

print(df.groupby("batch")["score"].agg(["count", "mean", "max"]))
```

## Data Cleaning, Missing Values & Outliers
Real datasets are messy: blank cells, typos like `"indore "` vs `"Indore"`, duplicate rows, and impossible numbers (like age `250`). Cleaning comes before modeling.

| Problem | Common fix in Pandas | When to choose it |
|---|---|---|
| Few missing rows (<2%) | `df.dropna(subset=["target"])` | Never fabricate the target label |
| Missing numeric feature | `df["age"].fillna(df["age"].median())` | Median resists extreme outliers better than mean |
| Missing category | `df["city"].fillna("Unknown")` | Missingness itself can carry signal |
| Extreme outliers | IQR clipping or winsorization | Sensor errors or typos that distort linear models |

Let's run an **IQR (Interquartile Range)** outlier detector and median imputation right here:

```run
raw_scores = [72, 75, 78, None, 80, 82, 85, 88, 250]

# 1. Impute missing value with median of valid entries
valid = sorted(x for x in raw_scores if x is not None)
median = valid[len(valid) // 2]
filled = [median if x is None else x for x in raw_scores]

# 2. Detect outliers using 1.5 * IQR rule
s = sorted(filled)
q1, q3 = s[len(s) // 4], s[(3 * len(s)) // 4]
iqr = q3 - q1
low, high = q1 - 1.5 * iqr, q3 + 1.5 * iqr
outliers = [x for x in filled if x < low or x > high]

print("Filled data:", filled)
print(f"IQR bounds: [{low:.1f}, {high:.1f}] -> Outliers:", outliers)
```

::: mistake
Computing the imputation mean or median on the *entire* dataset before splitting into train and test sets causes **data leakage**. Always fit your imputer on training data only, then apply it to validation and test data.
:::

## Data Visualization with Matplotlib & Seaborn
Numbers in a summary table can hide patterns (like Anscombe's Quartet, where four very different datasets have identical mean and variance). Always plot your data during Exploratory Data Analysis (EDA).

| Chart type | Best used for | Seaborn call |
|---|---|---|
| Histogram / KDE | Distribution & skew of one numeric column | `sns.histplot(df["score"], kde=True)` |
| Boxplot | Comparing medians, spread, and outliers across groups | `sns.boxplot(data=df, x="batch", y="score")` |
| Scatter plot | Relationship between two continuous variables | `sns.scatterplot(data=df, x="hours", y="score")` |
| Heatmap | Correlation matrix across all numeric features | `sns.heatmap(df.corr(numeric_only=True), annot=True)` |

```python
import matplotlib.pyplot as plt
import seaborn as sns

fig, ax = plt.subplots(figsize=(6, 4))
sns.scatterplot(data=df, x="study_hours", y="score", hue="batch", ax=ax)
ax.set_title("Study Hours vs Exam Score")
plt.tight_layout()
plt.show()
```

::: ask Why is median usually preferred over mean when filling missing values in income or house-price columns?
Income and house prices are **right-skewed** — a few very large values pull the mean sharply upward. The median stays anchored to a typical value.
:::

::: try Write Python code that replaces `None` values in `[10, None, 20, 30, None, 40]` with the mean of the non-missing numbers.
```run
vals = [10, None, 20, 30, None, 40]
present = [v for v in vals if v is not None]
mean = sum(present) / len(present)
cleaned = [mean if v is None else v for v in vals]
print(cleaned)
```
:::
