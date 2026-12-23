# K Nearest Neighbours
> Tell me who your neighbours are. How KNN works, how to choose K, why it needs scaling, and why it gets lost when there are too many features.
---
## Ask the people next door
You move to a new street and wonder whether the water comes in the morning. You don't study the pipes. You ask the three houses closest to yours. Two say morning, one says evening. You set your alarm.

**K nearest neighbours**, KNN, does just this. To judge a new example, find the K closest ones, and let them vote.

@art plot
{"points":[[14,70,0],[26,84,0],[36,62,0],[22,52,0],[46,76,0],[40,44,0],[64,30,1],[78,44,1],[86,26,1],[70,58,1],[58,18,1],[88,62,1],[52,40,1]],"ask":[50,54],"near":5,"words":[[18,96,"circles","brand"],[88,10,"triangles","gold"]]}
With K = 5, the dashed lines go to the five closest. Count the shapes at their ends, and you have the answer.
@end

For a number instead of a label, take the average of the neighbours. "The five most similar flats went for about 46 lakh."

## All of it in plain Python
```run
from collections import Counter

people = [((170, 65), "M"), ((180, 80), "L"), ((175, 72), "L"), ((160, 55), "S"),
          ((165, 60), "M"), ((158, 50), "S"), ((172, 68), "M")]

def knn(new, k=3):
    far = lambda p: sum((a - b) ** 2 for a, b in zip(p[0], new)) ** 0.5
    closest = sorted(people, key=far)[:k]
    votes = Counter(size for _, size in closest)
    return votes.most_common(1)[0][0], [(size, round(far((p, size)), 1)) for p, size in closest]

print("T-shirt size:", knn((171, 66)))
print("T-shirt size:", knn((159, 52)))
```

There is no training at all. KNN keeps all the examples and works only when you ask. That's why it is called a **lazy learner**.

## How many neighbours?
@art plot
{"panels":[{"title":"K = 1","points":[[14,74,0],[26,86,0],[34,60,0],[18,48,0],[46,80,0],[60,30,1],[76,44,1],[86,24,1],[70,62,1],[54,14,1],[88,66,1],[26,66,1]],"areas":[{"pts":[[0,30],[20,34],[40,44],[52,56],[56,72],[58,100],[0,100]],"tone":"brand"},{"pts":[[21,58],[30,60],[31,71],[22,73]],"tone":"gold"}],"lines":[{"pts":[[0,30],[20,34],[40,44],[52,56],[56,72],[58,100]]},{"pts":[[21,58],[30,60],[31,71],[22,73],[21,58]]}],"say":"One odd dot gets an island of its own. Overfitting"},{"title":"K = 5","points":[[14,74,0],[26,86,0],[34,60,0],[18,48,0],[46,80,0],[60,30,1],[76,44,1],[86,24,1],[70,62,1],[54,14,1],[88,66,1],[26,66,1]],"areas":[{"pts":[[0,30],[20,34],[40,44],[52,56],[56,72],[58,100],[0,100]],"tone":"brand"}],"lines":[{"pts":[[0,30],[20,34],[40,44],[52,56],[56,72],[58,100]]}],"say":"The odd one is outvoted. The border is calm"},{"title":"K = everyone","points":[[14,74,0],[26,86,0],[34,60,0],[18,48,0],[46,80,0],[60,30,1],[76,44,1],[86,24,1],[70,62,1],[54,14,1],[88,66,1],[26,66,1]],"areas":[{"pts":[[0,0],[100,0],[100,100],[0,100]],"tone":"gold"}],"say":"The larger group always wins. Underfitting"}]}
Small K listens to gossip. Huge K asks the whole city about your street. The borders are sketched.
@end

Start with 5, try several, and keep the best. For two labels take an odd number, so that a vote can't end in a tie.

```run
from sklearn.datasets import load_wine
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

X, y = load_wine(return_X_y=True)
print("K     raw   scaled")
for k in [1, 5, 15, 45, 101]:
    raw = KNeighborsClassifier(k)
    scaled = make_pipeline(StandardScaler(), KNeighborsClassifier(k))
    print(f"{k:<4} {cross_val_score(raw, X, y, cv=5).mean():.2f}   {cross_val_score(scaled, X, y, cv=5).mean():.2f}")
```

178 wines from three growers. Look at the two columns: scaling makes a far bigger difference than K.

::: mistake
KNN without scaling. Distance is all it has. If one column runs into the thousands, that column alone decides who your neighbours are.
:::

## Lost in space
KNN loves few features. With many, something strange happens: everybody becomes far away from everybody, and "nearest" loses its meaning. This is the **curse of dimensionality**.

Think of finding somebody on a street, then in a field, then in a sky full of balloons. With each direction you add, there is more room and people are more alone.

```run
import numpy as np
rng = np.random.default_rng(0)
print("features   nearest / farthest")
for d in [2, 10, 100, 1000]:
    points = rng.random((1000, d))
    far = np.linalg.norm(points[1:] - points[0], axis=1)
    print(f"{d:>8}   {far.min() / far.max():.2f}")
```

With 2 features the nearest is really near. With 1,000 the nearest is nearly as far as the farthest, so a vote among them tells you little. Drop useless columns, or squeeze them with PCA, which has its own chapter.

## When to use it
| Good | Not good |
|---|---|
| You want a first model in two minutes | Millions of rows, because each question looks at all of them |
| The border has a strange shape | Many features |
| New examples arrive daily: just add them | You must explain the rule |

The idea is everywhere today. When an app shows "similar products", or a chatbot looks up pages that fit your question, it's nearest neighbours with clever shortcuts.

::: remember
Few features, scaled, K around 5 to 15. Small K is jumpy, large K is dull.
:::

### A "stupid" question: does it learn anything at all?
Hardly! It keeps everything and looks it up when asked, like a student who takes the whole library into the exam. Learning takes no time, but answering does.

## Check yourself
::: ask Why is KNN fast to train and slow to use?
Training only stores the rows. All the work, measuring the distance to every row, happens for each question.
:::
::: ask K = 1 gives 100% on the training rows. Why does that mean nothing?
Each row is its own nearest neighbour.
:::
::: ask How does KNN predict a price?
It takes the average of the prices of the K nearest. Often the closer ones count more: `weights="distance"`.
:::
::: try In the T-shirt program, use K = 7. What does everyone get now, and why?
M, always. Seven is everybody, and M is the most common size. The question no longer matters.
:::
