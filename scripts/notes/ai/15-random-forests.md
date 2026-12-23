# Random Forests
> Why a crowd of average trees beats one clever tree. Bagging, random columns, the free exam inside every forest, and which features matter.
---
## Guess the weight of the ox
In 1906 about 800 visitors at a fair in England guessed the weight of an ox. Farmers, butchers, people with no idea. Nobody was exactly right. But the middle of all the guesses was off by less than one percent.

Each person was wrong in their own way. Some too high, some too low. Put together, the mistakes cancelled out.

A **random forest** does this with decision trees. Hundreds of them, and they vote.

@art votes
{"items":[true,true,false,true,false,true,true],"yes":"pays","no":"won't"}
Will this customer pay the loan back? Each tree votes, and the majority wins. For a price, the forest takes the average.
@end

## But they must be different
800 people who all copy the same neighbour are worth one person. If every tree gets the same table, every tree comes out the same. So a forest makes them different on purpose, in two ways.

**1. Each tree gets its own rows.** Draw rows at random and put each one back, until you have as many as before. Some rows come twice, others not at all. This is called **bagging**, from *bootstrap aggregating*.

**2. At each question, a tree may look at only a few columns.** Otherwise all of them would start with the same strongest column, and end up looking alike.

```run
import numpy as np
rng = np.random.default_rng(1)
rows = np.arange(1, 11)
for tree in range(1, 4):
    bag = np.sort(rng.choice(rows, size=10, replace=True))
    left = sorted(set(rows.tolist()) - set(bag.tolist()))
    print(f"tree {tree}: {bag}  never saw {left}")
```

@art flow
{"items":[["Your table","All the rows and columns"],["Many bags","Every tree gets its own random handful of rows"],["Many trees","Each question may look only at a few random columns"],["One vote","Majority for a label, average for a number"]]}
Randomness is not sloppiness here. It is the whole trick.
@end

## One tree against a hundred
```run
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score
from sklearn.tree import DecisionTreeClassifier
X, y = load_breast_cancer(return_X_y=True)
print("one tree  ", cross_val_score(DecisionTreeClassifier(random_state=0), X, y, cv=5).mean().round(3))
for n in [3, 10, 100]:
    f = RandomForestClassifier(n_estimators=n, random_state=0, n_jobs=1)
    print(f"{n:>3} trees ", cross_val_score(f, X, y, cv=5).mean().round(3))
```

More trees never make a forest overfit. They only make it slower. After 100 to 500 the line is flat.

## A free exam
On average about a third of the rows never reach a certain tree. For that tree they are new. So you can test each row with only the trees that never saw it. That is the **out-of-bag** score, and you get it without giving away any rows.

```run
from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier
X, y = load_wine(return_X_y=True)
f = RandomForestClassifier(300, oob_score=True, random_state=0).fit(X, y)
print("on rows it knows:", f.score(X, y))
print("out-of-bag:      ", round(f.oob_score_, 3))
```

## Which features matter?
A single tree could be read. 300 trees can't. But the forest can tell you which columns helped most to make the groups pure.

```run
from sklearn.datasets import load_wine
from sklearn.ensemble import RandomForestClassifier
from sklearn.inspection import permutation_importance
from sklearn.model_selection import train_test_split
d = load_wine()
a, b, ya, yb = train_test_split(d.data, d.target, random_state=0, stratify=d.target)
f = RandomForestClassifier(200, random_state=0).fit(a, ya)
shuffled = permutation_importance(f, b, yb, n_repeats=20, random_state=0).importances_mean
print("feature           built-in  shuffled")
for i in f.feature_importances_.argsort()[::-1][:5]:
    print(f"{d.feature_names[i][:16]:<18} {f.feature_importances_[i]:>6.2f} {shuffled[i]:>9.2f}")
```

The second column is a lovely idea. Shuffle one column so that it becomes nonsense, and see how much the accuracy drops. A big drop means the model really needed it.

::: mistake
"Important" doesn't mean "causes". An umbrella is a very important feature for guessing rain. Taking away umbrellas won't stop it. Also, the built-in number is too kind to columns with many different values, such as an ID.
:::

## The knobs
| Knob | Start with | What it does |
|---|---|---|
| `n_estimators` | 300 | number of trees. More is safer and slower |
| `max_features` | `"sqrt"` | how many columns a question may look at |
| `min_samples_leaf` | 1, then try 3 or 5 | calmer trees |
| `class_weight` | `"balanced"` if one label is rare | gives the rare ones more weight |

A forest is good right out of the box. That's why people love it: hardly any preparation, hardly any tuning.

It has two weak points. It is big and slower to answer than a single line. And like every tree, it can't go beyond what it has seen: if the dearest flat in your table cost 90 lakh, it will never say 120.

::: remember
Many trees, each a bit different, voting. One tree's silly mistakes are outvoted by the rest.
:::

### A "stupid" question: how can a hundred bad trees make one good one?
Because they're wrong in *different* places. One guesses too high, one too low, and together they're near it. If they all made the same mistake, the hundred would be worth no more than one.

## Check yourself
::: ask What makes the trees in a forest different from each other?
Each gets its own random rows, and each question may look at only a few random columns.
:::
::: ask You go from 200 to 2,000 trees. What happens to overfitting?
Nothing much. The score stays about the same, and it takes ten times longer.
:::
::: ask What is the out-of-bag score?
A test for free. Each row is judged only by the trees that never saw it.
:::
::: try Seven friends each guess right 60% of the time, independently of each other. Let Python play 10,000 rounds and count how often the majority is right.
About 71%. With 101 friends it's about 98%. Weak but independent judges make a strong crowd.
:::
