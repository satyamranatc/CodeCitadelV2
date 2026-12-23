# An Honest Exam for Your Model
> Why you must test on data the model has never seen, what overfitting and underfitting look like, and how to find the middle. The most important idea in machine learning.
---
## Learning by heart
Two students prepare for the maths exam. Asha understands the method. Ravi learns the answers of all fifty practice questions by heart.

Ask them the practice questions, and Ravi wins with 100%. Give them a new question, and he has nothing to say.

A model can do exactly what Ravi does. It's called **overfitting**: it remembers the examples instead of learning from them. The only way to catch it is to ask questions it hasn't seen.

## Put some data away
So before training, take about 20% of the rows and lock them in a drawer. Train on the rest. Then open the drawer once, and test.

@art budget
{"name":"All your rows","parts":[["Training set",80,"the model learns from these"],["Test set",20,"locked away, used once at the end"]]}
The test set plays the part of the future.
@end

```run
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split
from sklearn.neighbors import KNeighborsClassifier

X, y = load_iris(return_X_y=True)
X_train, X_test, y_train, y_test = train_test_split(X, y, test_size=0.2, random_state=1, stratify=y)
print("learn from", len(X_train), "| test on", len(X_test))

model = KNeighborsClassifier(n_neighbors=1).fit(X_train, y_train)
print("on rows it knows:", model.score(X_train, y_train))
print("on new rows:     ", round(model.score(X_test, y_test), 3))
```

Three things in that line are worth knowing:

- The rows are **shuffled** first. The iris file is sorted by kind, so the last 20% would have been only one flower.
- `random_state=1` shuffles the same way every time, so you get the same result tomorrow.
- `stratify=y` keeps the same share of each label in both parts.

::: remember
The mark that counts is the one on rows the model has never seen. The mark on the training rows only tells you how good its memory is.
:::

## Too simple, just right, too clever
Here are the same dots three times, with three models drawn through them.

@art plot
{"panels":[{"title":"Too simple","points":[[6,20],[16,42],[26,58],[38,74],[50,80],[62,76],[74,62],[84,44],[94,18]],"lines":[{"pts":[[2,56],[98,50]],"wide":true}],"say":"A straight line can't follow the bend. Bad on old rows and on new ones. This is underfitting"},{"title":"Just right","points":[[6,20],[16,42],[26,58],[38,74],[50,80],[62,76],[74,62],[84,44],[94,18]],"lines":[{"pts":[[4,15],[14,38],[24,56],[34,69],[44,77],[50,79],[56,78],[66,71],[76,58],[86,40],[96,15]],"wide":true,"tone":"green"}],"say":"It follows the shape and ignores the small bumps"},{"title":"Too clever","points":[[6,20],[16,42],[26,58],[38,74],[50,80],[62,76],[74,62],[84,44],[94,18]],"lines":[{"pts":[[2,60],[6,20],[10,14],[16,42],[20,70],[26,58],[32,50],[38,74],[44,96],[50,80],[56,60],[62,76],[68,92],[74,62],[79,34],[84,44],[89,60],[94,18]],"tone":"danger","wide":true}],"say":"It goes through every dot, and is wild in between. This is overfitting"}]}
The red line has no mistakes on the dots it knows. It would be the worst of the three for a new one.
@end

Let's see it in numbers. We have 20 noisy points on a curve, and let the model use more and more bends.

```run
import numpy as np
rng = np.random.default_rng(3)
f = lambda x: np.sin(x) * 3
x_old = np.sort(rng.uniform(0, 6, 20)); y_old = f(x_old) + rng.normal(0, 0.6, 20)
x_new = np.linspace(0.3, 5.7, 50);       y_new = f(x_new) + rng.normal(0, 0.6, 50)

print("bends   old rows   new rows")
for bends in [1, 3, 5, 9, 14]:
    line = np.polynomial.Polynomial.fit(x_old, y_old, bends)
    old = np.mean((line(x_old) - y_old) ** 2)
    new = np.mean((line(x_new) - y_new) ** 2)
    print(f"{bends:>5} {old:>10.2f} {new:>10.2f}")
```

The numbers are mistakes, so small is good. On old rows it only gets better and better. On new rows it gets better and then falls apart. That gap is overfitting.

@art curve
{"x":"how clever the model is","y":"mistakes","lines":[{"name":"on rows it knows","points":[[4,88],[20,56],[40,32],[60,18],[80,8],[98,3]]},{"name":"on new rows","tone":"gold","points":[[4,92],[20,64],[42,42],[60,48],[80,68],[98,94]]}],"marks":[[42,"stop here"]]}
Nearly every choice in machine learning is a search for the bottom of the gold line.
@end

## What to do about it
| What you see | Its name | Try |
|---|---|---|
| Bad on old rows, bad on new | Underfitting | a stronger model, better features |
| Great on old rows, bad on new | Overfitting | more data, a simpler model, fewer features, regularization |
| Good on both | A good fit | stop, and be happy |

More data is the best medicine for overfitting. It's easy to learn 50 answers by heart, and very hard to learn 50,000.

You will also hear **bias** and **variance**. High bias means too simple, so it's wrong in the same way each time. High variance means too jumpy: change a few rows and the whole model changes.

## The third drawer
You try ten models and keep the one with the best mark on the test set. Is that mark honest? Not any more. You chose it *because* it did well on those rows. Part of that was luck.

So with many choices, make three parts:

@art budget
{"name":"Three parts","parts":[["Training",60,"learn"],["Validation",20,"compare models and choose"],["Test",20,"open once, at the very end"]]}
School words: lessons, mock exam, final exam.
@end

Chapter 19 shows a smarter way, called cross-validation, that wastes fewer rows.

::: mistake
Looking at the test score, changing the model, looking again, and again. Each look leaks a little of the test set into your choices. After fifty looks you have overfitted by hand.
:::

### A "stupid" question: why not simply use all the data for learning? More is better!
Because then nobody's left to ask honestly. If you've shown the student every question, you can't set an exam any more. Keep some back. They're worth more than the bit of extra practice.

## Check yourself
::: ask A model scores 99% on training rows and 71% on test rows. What is happening, and what would you try first?
Overfitting. Get more data if you can, or make the model simpler.
:::
::: ask Another scores 62% and 61%. What now?
Underfitting. The two marks agree, so it isn't memorising. It just isn't strong enough, or the features don't hold the answer.
:::
::: ask Why must sales of the next month never be mixed by shuffling?
With dates, the test rows must come after the training rows. If you shuffle, the model learns from the future. The chapter on time series shows how to do it.
:::
::: try In the program with bends, change 20 points to 200 in both places. What happens to the row with 14 bends?
The gap almost disappears. With ten times more points there is too much to learn by heart, so even the clever model has to follow the real shape.
:::
