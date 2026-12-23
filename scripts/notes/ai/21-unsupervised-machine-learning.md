# Finding Groups: K-Means
> Learning without answers. How K-means sorts things into groups in two repeating steps, how to choose the number of groups, and how to turn groups into something useful.
part: Learning without answers
---
## A box of buttons
Someone gives you a box with 500 buttons and says "sort them". Into what? They don't say. Still, after ten minutes you have heaps: big brown ones, small white ones, shiny metal ones.

Nobody gave you labels. You saw what lies close together. That's **unsupervised learning**: there is an `X`, but no `y`.

| Task | Question | Chapter |
|---|---|---|
| **Clustering** | Which ones belong together? | this one and the next |
| **Reducing dimensions** | Can I say the same with fewer columns? | 23 |
| **Anomaly detection** | Which one doesn't belong? | 24 |
| **Recommendation** | Who likes the same things? | 24 |

## Two steps, again and again
Three friends want to open three tea stalls on a big ground full of people. They don't know where, so they stand anywhere.

1. **Everybody walks to the nearest stall.**
2. **Each stall moves to the middle of its own crowd.**

Then people look again: for some, another stall is closer now, so they change. The stalls move again. After a few rounds nobody changes any more. That's **K-means**, and K is the number of stalls.

@art plot
{"panels":[{"title":"Start anywhere","points":[[12,74],[20,86],[26,70],[16,62],[30,82],[44,20],[52,30],[58,14],[48,10],[62,24],[78,68],[86,80],[90,62],[74,82],[82,56]],"centers":[[30,40],[46,60],[70,44]],"say":"Three places at random. Everyone goes to the closest"},{"title":"After one move","points":[[12,74],[20,86],[26,70],[16,62],[30,82],[44,20],[52,30],[58,14],[48,10],[62,24],[78,68],[86,80],[90,62],[74,82],[82,56]],"centers":[[36,31],[32,79],[73,48]],"say":"Each stall moved towards its crowd, and some people changed"},{"title":"At rest","points":[[12,74],[20,86],[26,70],[16,62],[30,82],[44,20],[52,30],[58,14],[48,10],[62,24],[78,68],[86,80],[90,62],[74,82],[82,56]],"centers":[[53,20],[21,75],[82,70]],"say":"Nobody changes any more. Three groups"}]}
The plus signs are the middles, called centroids. Every dot has the colour of the closest one.
@end

## By hand
```run
import numpy as np
rng = np.random.default_rng(0)
people = np.vstack([rng.normal(c, 6, (20, 2)) for c in [(20, 75), (52, 20), (82, 70)]])
stalls = np.array([[30.0, 40], [46, 60], [70, 44]])

for step in range(1, 10):
    far = np.linalg.norm(people[:, None] - stalls, axis=2)      # everyone to every stall
    group = far.argmin(axis=1)                                  # go to the nearest
    new = np.array([people[group == k].mean(axis=0) for k in range(3)])   # move to the middle
    print(f"step {step}: crowds {np.bincount(group)}, stalls moved {np.abs(new - stalls).max():.1f}")
    if np.allclose(new, stalls): break
    stalls = new
print(stalls.round(0).tolist())
```

Ten lines, and it finds the three crowds that we hid.

::: mistake
Bad luck at the start can give a poor result, because the stalls begin at random places. scikit-learn has a clever start, called k-means++, and `n_init=10` repeats everything ten times and keeps the best.
:::

## How many groups?
Nobody tells you K. Two helpers:

**The elbow.** Measure how far people are from their stall, all together. This is the **inertia**. More stalls always make it smaller. But after the right number it hardly gets any better. Look for the bend.

**The silhouette.** For each dot: is it much closer to its own group than to the next one? From −1 to 1, and higher is better.

```run
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(c, 6, (20, 2)) for c in [(20, 75), (52, 20), (82, 70)]])
print("K  inertia  silhouette")
for k in range(2, 7):
    m = KMeans(k, n_init=10, random_state=0).fit(X)
    print(f"{k} {m.inertia_:>8.0f} {silhouette_score(X, m.labels_):>8.2f}")
```

@art curve
{"x":"number of groups","y":"inertia","lines":[{"name":"inertia","points":[[2,96],[20,52],[36,16],[52,12],[70,9],[98,6]]}],"marks":[[36,"the elbow: 3"]]}
Like an arm. The elbow is where more groups stop paying.
@end

Both give 3 here. In real data the elbow is often soft. Then ask what is useful: a marketing team can work with 4 groups of customers, not with 17.

## Customers into groups
```run
import numpy as np, pandas as pd
from sklearn.cluster import KMeans
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(5)
kinds = [(22, 3, 180), (4, 2, 950), (3, 60, 240)]      # visits, days since last, spend each time
df = pd.DataFrame(np.vstack([rng.normal(k, (2, 2 + k[1] / 8, k[2] / 8), (40, 3)) for k in kinds]), columns=["visits", "days_away", "spend"]).round()

Z = StandardScaler().fit_transform(df)                  # scale first!
df["group"] = KMeans(3, n_init=10, random_state=0).fit_predict(Z)
print(df.groupby("group").mean().round(0).assign(people=df["group"].value_counts()))
```

Now comes the part that a machine can't do. **Read the averages and give each group a name.** One group comes nearly every day for a small chai. One comes seldom and spends a lot. One hasn't been seen for two months. A loyalty card, a table reservation, a "we miss you" message. That is what you get paid for.

## What K-means can't do
- It wants round groups of about the same size. Long or curved ones are cut in pieces.
- Every dot must join a group, even one that stands alone in the corner.
- It works with distances, so scale first.

The next chapter has two methods without these limits.

::: remember
Go to the nearest, move to the middle, repeat. Scale first, try several K, and give each group a name that a person understands.
:::

### A "stupid" question: who decides whether the groups are right?
You do. The machine only says who stands near whom. Whether it's a *useful* pile, "comes often, spends little", only somebody who knows the shop can see.

## Check yourself
::: ask What are the two steps?
Give each point to its nearest centroid. Move each centroid to the mean of its points.
:::
::: ask Inertia is lowest with K = 500 for 500 rows. Why not choose that?
Every point is its own group with distance 0. Perfect, and it says nothing.
:::
::: ask There is no y. How do you know whether the groups are any good?
With the silhouette, by looking at the averages of each group, and by asking if somebody can act on them.
:::
::: try In the program with customers, leave out the scaling. Look at the averages again. What decides the groups now?
The spend alone, because its numbers are the largest. The daily visitors and those who stayed away land in one group, and the big spenders are cut in two.
:::
