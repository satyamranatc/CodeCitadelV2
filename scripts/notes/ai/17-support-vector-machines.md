# Support Vector Machines
> Find the widest street between two groups. Margins, support vectors, the C knob, and the kernel trick explained with a sheet of paper.
---
## The widest street
Two villages don't get along, and you must build a road between them. Many roads would fit. You choose the **widest** one, with the houses on both sides as far away as possible. If somebody builds a new house tomorrow, it will most likely still be on the right side.

A **support vector machine**, SVM, separates two groups in this way. Not any line, but the one with the widest empty street.

@art plot
{"points":[[12,60,0],[20,82,0],[34,90,0],[28,66,0],[24,46,0],[44,78,0],[40,58,0],[62,22,1],[76,40,1],[86,20,1],[70,10,1],[90,54,1],[56,34,1],[78,62,1]],"areas":[{"pts":[[0,7.1],[73.0,100],[100,90.0],[29.3,0]],"tone":"green"}],"lines":[{"pts":[[11.8,0],[90.5,100]],"wide":true},{"pts":[[0,7.1],[73.0,100]],"dash":true,"tone":"quiet"},{"pts":[[100,90.0],[29.3,0]],"dash":true,"tone":"quiet"}],"rings":[[40,58,11],[56,34,11],[78,62,11]],"words":[[14,94,"group A","brand"],[88,6,"group B","gold"]]}
The green street is the widest that fits. The ringed dots touch its edges and hold it in place.
@end

The dots that touch the edge of the street are the **support vectors**. They alone hold it in place. You could remove all the others, and the street would stay exactly where it is.

```run
import numpy as np
from sklearn.svm import SVC
X = np.array([[1, 5], [2, 7], [3, 6], [2, 4], [6, 2], [7, 4], [8, 1], [5, 1]])
y = ["A", "A", "A", "A", "B", "B", "B", "B"]
m = SVC(kernel="linear", C=100).fit(X, y)
print("held up by", m.support_vectors_.tolist())

only = SVC(kernel="linear", C=100).fit(m.support_vectors_, np.array(y)[m.support_])
print("same street with only those:", np.allclose(m.coef_, only.coef_, atol=0.01))
```

## When nobody keeps to their side
Real groups overlap. One house of village A stands in the middle of B. No straight road can separate them, so we let a few houses stand in the street, or even on the wrong side, and charge a fine for each.

The knob `C` is the size of that fine.

| | Small C | Large C |
|---|---|---|
| The fine is | low | high |
| The street is | wide, with some houses in it | narrow, hardly any exceptions |
| Danger | underfitting | overfitting |

## A circle inside a circle
Now something a straight road can't do. One group is in the middle, and the other goes all around it.

Here is the beautiful idea. Draw the dots on a rubber sheet, and push the middle up from below. The inner dots are now on a hill. Slide a flat piece of cardboard through the hill, between top and bottom. In the higher space a *flat* cut was enough. Let the sheet fall back, and on paper the cut is a circle.

@art plot
{"panels":[{"title":"On paper","points":[[44,52,0],[52,60,0],[58,46,0],[48,40,0],[56,54,0],[50,88,1],[18,70,1],[14,40,1],[34,14,1],[66,12,1],[88,34,1],[86,68,1],[70,86,1],[28,86,1]],"say":"No straight cut can do it"},{"title":"Pushed up","points":[[44,84,0],[52,80,0],[58,86,0],[48,90,0],[56,82,0],[50,22,1],[18,14,1],[14,18,1],[34,20,1],[66,18,1],[88,12,1],[86,20,1],[70,16,1],[28,24,1]],"lines":[{"pts":[[4,52],[96,52]],"wide":true}],"say":"From the side: a flat cut is enough"}]}
The new height is how close a dot is to the middle. We invented one more feature, and the problem became easy.
@end

```run
import numpy as np
from sklearn.datasets import make_circles
from sklearn.svm import SVC
X, y = make_circles(300, noise=0.08, factor=0.4, random_state=0)
print("straight cut:        ", round(SVC(kernel="linear").fit(X, y).score(X, y), 2))
height = (X ** 2).sum(axis=1)                       # how far from the middle
X3 = np.column_stack([X, height])
print("with the new feature:", round(SVC(kernel="linear").fit(X3, y).score(X3, y), 2))
print("rbf kernel, no help: ", round(SVC(kernel="rbf").fit(X, y).score(X, y), 2))
```

### The kernel trick
Building thousands of new features would be slow. But an SVM never needs the features themselves. It only needs to know how **similar** two examples are. A **kernel** is a function that gives this number directly, as if you had gone up into the higher space, without ever going there.

| Kernel | Border | Use it for |
|---|---|---|
| `linear` | straight | text, very many columns |
| `rbf` | soft, any shape | the normal choice |
| `poly` | curves | seldom |

For `rbf`, the `gamma` knob says how far the influence of one example reaches. A large gamma means only the closest count, so the border curls around single dots. That is overfitting again.

## Scaling, always
An SVM measures distances, so it has the same problem as KNN.

```run
from sklearn.datasets import load_wine
from sklearn.model_selection import cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
X, y = load_wine(return_X_y=True)
print("raw:   ", cross_val_score(SVC(), X, y, cv=5).mean().round(2))
print("scaled:", cross_val_score(make_pipeline(StandardScaler(), SVC()), X, y, cv=5).mean().round(2))
```

::: mistake
Trying an SVM on 500,000 rows and waiting all night. The time grows with about the square of the number of rows. Above some ten thousand, use boosting or `LinearSVC`.
:::

## Where does it stand today?
Before 2012 it was the star of machine learning. Today boosting wins on tables, and neural networks on pictures. But on small, clean data with many columns, as in medicine or biology, an SVM is still hard to beat. And interviewers love it, because the idea is so clean.

There is also a version for numbers, `SVR`. It builds a tube around the line and ignores all mistakes inside the tube.

::: remember
Widest street, held up by a few dots. C says how strict it is, and the kernel lets the street bend.
:::

### A "stupid" question: does anyone still use this?
With a few hundred or thousand rows and many columns, yes, and with success. For pictures and language, others have taken over. The idea of the widest street has stayed beautiful, though.

## Check yourself
::: ask What are support vectors?
The examples nearest to the border. They alone decide where it goes.
:::
::: ask Your SVM has 100% on training rows and 70% on new ones. Which knobs, and in which direction?
Make C smaller and gamma smaller. Both make the border calmer.
:::
::: ask Explain the kernel trick to a friend in two sentences.
Some groups can be separated by a flat cut only if you add more dimensions. A kernel gives you the similarity in that bigger space without computing the space.
:::
::: try In the circles program, use `SVC(kernel="rbf", gamma=500)` and test it on a second set made with `random_state=1`.
On its own dots it's perfect, and on the new ones it drops to about 95%, while the normal gamma gets them all right. With such a large gamma every dot only knows itself.
:::
