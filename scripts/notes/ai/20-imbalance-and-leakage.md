# Rare Cases and Leaks
> Two traps that ruin real projects: when the interesting label is rare, and when the answer sneaks into the features. How to spot both, and what to do.
---
A friend sells you a tip for cricket betting: "My system was right 100 percent last year!" You ask how. "I looked at the results first." Two traps are waiting in this chapter, and the second one is exactly that friend.

## Trap one: the needle in the haystack
Out of 1,000 card payments, 5 are fraud. The model soon finds out that "never fraud" is right 99.5% of the time. From its point of view the job is done.

This is **class imbalance**. Fraud, rare illnesses, machines that break, customers who leave. The rare label is nearly always the one you care about.

@art budget
{"name":"1,000 payments","parts":[["Normal",99,"995 of them"],["Fraud",1,"only 5, and the whole reason for the project"]]}
The thin strip at the very end is what you are paid to find.
@end

### What helps, in this order
1. **Measure honestly.** Throw accuracy away. Use recall, precision and average precision.
2. **Move the threshold.** Say "fraud?" from 0.1 instead of 0.5. It costs nothing, and often it's enough.
3. **Give the rare ones weight.** `class_weight="balanced"` says: one missed fraud hurts as much as many missed normal ones.
4. **Change the rows.** Show fewer normal ones, or more rare ones.
5. **Collect more rare cases.** The best of all, if you can.

```run
from sklearn.datasets import make_classification
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import precision_score, recall_score
from sklearn.model_selection import train_test_split
X, y = make_classification(20000, 8, n_informative=5, weights=[0.98], class_sep=1.5, flip_y=0.002, random_state=3)
a, b, ya, yb = train_test_split(X, y, test_size=0.4, random_state=0, stratify=y)
plain = LogisticRegression().fit(a, ya)
weighted = LogisticRegression(class_weight="balanced").fit(a, ya)

def show(name, says):
    print(f"{name:<22} accuracy {(says == yb).mean():.3f}  recall {recall_score(yb, says):.2f}  precision {precision_score(yb, says, zero_division=0):.2f}")
show("never", yb * 0)
show("plain, limit 0.5", plain.predict(b))
show("plain, limit 0.1", (plain.predict_proba(b)[:, 1] > 0.1).astype(int))
show("balanced weights", weighted.predict(b))
```

Read the accuracy column and then the recall column. The model with the best accuracy finds less than a third of the fraud. The one with the worst accuracy finds most of it, and raises many false alarms.

Notice too that a lower limit and weights do a similar job. Neither makes the model cleverer. They move it along the seesaw between misses and false alarms.

### Making more of the rare ones
- **Undersampling** throws away most normal rows. Quick, and you lose information.
- **Oversampling** shows the rare rows several times. The model may learn them by heart.
- **SMOTE** invents new ones: take a rare example and one of its rare neighbours, and make a point somewhere between them.

@art plot
{"panels":[{"title":"What you have","points":[[12,20,3],[20,40,3],[30,16,3],[38,34,3],[26,62,3],[48,20,3],[14,76,3],[44,52,3],[56,38,3],[60,14,3],[34,84,3],[70,74,1],[84,86,1],[88,62,1]],"say":"Three rare ones among many"},{"title":"With SMOTE","points":[[12,20,3],[20,40,3],[30,16,3],[38,34,3],[26,62,3],[48,20,3],[14,76,3],[44,52,3],[56,38,3],[60,14,3],[34,84,3],[70,74,1],[84,86,1],[88,62,1],[77,80,2],[86,75,2],[79,68,2],[74,76,2],[87,68,2]],"say":"The green squares are invented, each on the way between two real ones"}]}
SMOTE comes in a library called imbalanced-learn. Try weights first: they often do as well.
@end

::: mistake
Oversampling **before** the split. Copies of the same fraud land in training and in the test, and the score is wonderful and false. Split first. Touch only the training rows. The test set must look like real life, with 5 in 1,000.
:::

## Trap two: the answer in disguise
A hospital builds a model that finds lung disease with 99%. Everybody is amazed. Then somebody looks at the features. One of them is "has been given the medicine for lung disease".

Of course it works. And it's useless, because at the moment when you need the model, nobody has been given anything yet. This is **data leakage**: something in the features that you won't have on the day of the prediction.

```run
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score
rng = np.random.default_rng(0)
n = 1000
age, visits = rng.integers(20, 80, n), rng.poisson(3, n)
ill = (rng.random(n) < 0.1 + 0.005 * (age - 20)).astype(int)
medicine = np.where(rng.random(n) < 0.97, ill, 1 - ill)        # given AFTER the doctor knew
honest = np.column_stack([age, visits])
leaky = np.column_stack([age, visits, medicine])
f = RandomForestClassifier(100, min_samples_leaf=10, random_state=0)
print("honest:", cross_val_score(f, honest, ill, cv=5).mean().round(2))
print("leaky: ", cross_val_score(f, leaky, ill, cv=5).mean().round(2))
```

### The common leaks
| Leak | Example |
|---|---|
| A column that is filled in later | "reason for leaving", when you predict who will leave |
| Filling or scaling before the split | the mean has seen the test rows |
| The same person on both sides | several rows for each customer |
| The future | next week's sales in a moving average |
| Doubles | the same row twice in the file |

### How to smell one
- The result is too good. A first try with 98% on a hard problem is a warning, not a success.
- One feature is far more important than all others. Ask where it comes from.
- It's excellent in the notebook and poor in real life.

For each column, ask one question: **"On the day I need the answer, will I already know this?"** If not, it goes out.

::: remember
If it looks too good to be true, it's leaking. Look at the features before you open the sweets.
:::

### A "stupid" question: my model has 99.8%. Should I celebrate or worry?
Worry first. Look at the most important column and ask: would I have known this *beforehand*? Nine times out of ten you'll find the friend there.

## Check yourself
::: ask Why is accuracy the wrong mark for fraud?
Nearly all payments are normal. Saying "no fraud" every time gives 99.5% and catches nothing.
:::
::: ask You want to predict whether a flight will be late. Is "actual time of departure" a good feature?
No. You don't know it before the flight leaves. It nearly contains the answer.
:::
::: ask Where does SMOTE belong: before or after the split?
After, and only on the training rows. In cross-validation, inside each fold.
:::
::: try Your shop's model predicts which customers won't come back. The columns are: age, city, last order date, number of orders, "account closed on", total spent. Which one leaks?
"Account closed on". It is filled in only when somebody has already left. Be careful with "last order date" too: work it out as it stood on the day of the prediction.
:::
