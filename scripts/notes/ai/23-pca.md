# Fewer Columns with PCA
> Take a photo of your data from the best side. What principal components are, how many to keep, and when squeezing helps or hurts.
---
## The best side for the photo
You want to show a bicycle in one photo. From the front it's a thin line, and nobody recognises it. From the side you see everything. The bicycle has three dimensions and the photo has two, yet almost nothing is lost, because you chose the right side.

**PCA**, principal component analysis, looks for that side in your data. From 30 columns it makes 2 or 5 new ones that keep as much of the differences as possible.

## Two columns that say the same
Height in centimetres and height in inches. Two columns, one piece of information. In real tables it's rarely that clear, but many columns move together: rooms and area, marks in physics and maths.

@art plot
{"panels":[{"title":"Two columns","points":[[12,16],[20,28],[28,24],[36,40],[44,42],[50,54],[58,52],[66,68],[74,66],[84,82],[90,86]],"lines":[{"pts":[[4,8],[97,94]],"wide":true},{"pts":[[40,58],[58,38]],"tone":"gold","wide":true}],"say":"Blue: the direction in which they differ most. Gold: the little that is left"},{"title":"One column","points":[[12,50],[21,50],[26,50],[38,50],[43,50],[53,50],[57,50],[69,50],[72,50],[85,50],[91,50]],"lines":[{"pts":[[4,50],[97,50]]}],"say":"Only the place along the blue line is kept. Who is close to whom is nearly unchanged"}]}
The blue direction is the first principal component, and the gold one, at a right angle to it, is the second.
@end

Each new column is a mix of the old ones, such as `0.7 × maths + 0.7 × physics`. You could call that one "good with numbers". The first takes as much of the spread as it can. The second takes as much as possible of the rest, and so on.

```run
import numpy as np
from sklearn.decomposition import PCA
from sklearn.preprocessing import StandardScaler
rng = np.random.default_rng(0)
brain, words = rng.normal(size=200), rng.normal(size=200)       # two hidden talents
marks = np.column_stack([brain + rng.normal(0, .3, 200), brain + rng.normal(0, .3, 200),
                         words + rng.normal(0, .3, 200), words + rng.normal(0, .3, 200)])
p = PCA().fit(StandardScaler().fit_transform(marks))
print("share of the spread:", p.explained_variance_ratio_.round(2))
```

Four subjects: maths, physics, Hindi, English. But only two talents behind them. PCA tells you so: the first two components hold nearly everything, and the last two nearly nothing.

## How many should I keep?
Add up the shares, and stop at 90 or 95%.

```run
import numpy as np
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
X, _ = load_digits(return_X_y=True)
share = PCA().fit(X).explained_variance_ratio_.cumsum()
print("columns:", X.shape[1])
for n in [1, 2, 5, 10, 20, 30, 40]:
    print(f"{n:>3} components keep {share[n - 1]:.0%}")
print("for 95% you need", (share < 0.95).sum() + 1)
```

Small pictures of handwritten digits, with 64 dots each. Less than half of the columns is enough for 95%, because the corners are nearly always empty, and neighbouring dots look alike.

## Why would you do it?
| Reason | Example |
|---|---|
| To see it | Draw 30 columns as dots on paper |
| To be faster | 64 columns become 20 |
| To help KNN and K-means | they get lost with many columns |
| To remove noise | the last components are mostly noise |

```run
from sklearn.datasets import load_digits
from sklearn.decomposition import PCA
from sklearn.model_selection import cross_val_score
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
X, y = load_digits(return_X_y=True)
print("all 64 columns:", cross_val_score(KNeighborsClassifier(3), X, y, cv=5).mean().round(3))
for n in [2, 10, 20]:
    m = make_pipeline(PCA(n, random_state=0), KNeighborsClassifier(3))
    print(f"{n:>2} components:  ", cross_val_score(m, X, y, cv=5).mean().round(3))
```

With 20 of 64 it's as good as with all.

::: mistake
Forgetting to scale. PCA looks for the biggest spread. If salary is in rupees and age in years, the first component is simply the salary. Exception: columns that already share one unit, such as pixels.
:::

::: mistake
Thinking that a big spread means it's useful. PCA never sees `y`. A thin, quiet column may be exactly the one that separates sick from healthy, and PCA may throw it away. Compare the score with and without.
:::

## The price
The new columns have no names. "Component 3" can't be explained to a customer. If you need reasons, keep the original columns.

## Two cousins for drawing
PCA can only tilt and flatten. If your data is rolled up like a jalebi, flattening squashes the layers together. **t-SNE** and **UMAP** unroll it. They keep neighbours together, and draw beautiful islands.

Use them only to look. In those pictures the distance between islands and their sizes mean nothing, so don't measure them, and don't feed them to a model.

::: remember
PCA turns many columns into a few that keep the most spread. Scale first, keep about 95%, and check that the score survives.
:::

### A "stupid" question: what does the new column mean?
Usually nothing you can name. It's a mixture: a bit of height, a bit of weight, a bit of shoe size. You gain space and lose the names. If you have to explain it to a doctor, leave the old ones.

## Check yourself
::: ask What does the first principal component show?
The direction in which the examples differ the most.
:::
::: ask The shares are 0.6, 0.25, 0.1, 0.05. How many do you keep for at least 90%?
Three: 0.6 + 0.25 + 0.1 makes 0.95. Two would give only 0.85.
:::
::: ask Why can't PCA simply be used to find the most important columns?
It mixes all the columns and doesn't keep some of them. And it doesn't know what you want to predict.
:::
::: try In the program with talents, make the noise `1.5` instead of `.3`. What do the shares look like, and why?
Much more equal. With a lot of noise the columns no longer move together, so there is little to squeeze.
:::
