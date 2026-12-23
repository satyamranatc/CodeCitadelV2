# Your First Model
> Build a working model by hand in ten lines, then do the same with scikit-learn, and learn the two words that run every model: fit and predict.
---
## A mango you have never seen
You have tasted six mangoes and written down how soft they were, how strongly they smelled, and whether they were sweet. Now a new one lies on the table: softness 6, smell 7. Sweet or not?

Put the mangoes on paper. Softness goes to the right, smell goes up.

@art plot
{"x":"softness","y":"smell","points":[[80,90,0],[70,80,0],[90,70,0],[20,30,1],[30,10,1],[10,20,1]],"ask":[60,70],"near":1,"words":[[58,93,"sweet","brand"],[42,26,"sour","gold"]]}
Circles were sweet, triangles were sour. The dashed line goes to the closest one we know.
@end

You answered before you finished reading: sweet, because it lies close to the sweet ones. That is a real machine learning method, and it's called **nearest neighbour**. Let's teach it to Python.

## By hand, in plain Python
We need one thing: how far apart are two mangoes? On paper you would use a ruler. With numbers you use what Pythagoras taught in school: square the differences, add them, take the root.

```run
mangoes = [(8, 9, "sweet"), (7, 8, "sweet"), (9, 7, "sweet"),
           (2, 3, "sour"), (3, 1, "sour"), (1, 2, "sour")]

def distance(a, b):
    return ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2) ** 0.5

def predict(new):
    closest = min(mangoes, key=lambda m: distance(m, new))
    return closest[2]

print("soft and smelly:", predict((6, 7)))
print("hard, no smell: ", predict((2, 2)))
```

Look again at `predict`. Nobody wrote "soft means sweet". If you change the examples, the answers change, and the code stays the same. That is learning from data.

## The same thing with scikit-learn
**scikit-learn** is the library that nearly everyone uses for this. It has dozens of methods, and all of them are used in the same way.

```run
from sklearn.neighbors import KNeighborsClassifier

X = [[8, 9], [7, 8], [9, 7], [2, 3], [3, 1], [1, 2]]
y = ["sweet", "sweet", "sweet", "sour", "sour", "sour"]

model = KNeighborsClassifier(n_neighbors=1)   # 1 choose a method
model.fit(X, y)                               # 2 learn from examples
print(model.predict([[6, 7], [2, 2]]))        # 3 answer new questions
```

::: remember
Three lines: choose, **fit**, **predict**. Every model in the next twenty chapters works with these. Only the first line changes.
:::

@art flow
{"items":[["fit(X, y)","Here are the examples and the right answers. Learn."],["The model","It keeps what it has learned. Some keep a line, some a tree, this one keeps all the examples."],["predict(new X)","Here is something new, without an answer. What do you say?"]]}
Note that predict never gets y. If it did, it would be cheating.
@end

## Was it any good?
A model that answers isn't a model that answers correctly. The simplest mark is **accuracy**: of all the answers, how many were right?

Let's use a famous real table. In 1936 somebody measured 150 iris flowers of three kinds, and it comes with scikit-learn.

```run
from sklearn.datasets import load_iris
from sklearn.neighbors import KNeighborsClassifier

flowers = load_iris()
print(flowers.feature_names)
print("kinds:", ", ".join(flowers.target_names), "| rows:", len(flowers.data))

model = KNeighborsClassifier(n_neighbors=1).fit(flowers.data, flowers.target)
print("accuracy:", model.score(flowers.data, flowers.target))
```

100%! Shall we celebrate? Stop and think for a moment before you read on.

::: ask Why is that 100% worth nothing here?
We tested on the same flowers that the model had learned. Each flower's nearest neighbour is the flower itself, so of course the answer is right. It's an exam where the questions were handed out the day before, with the answers.
:::

The next chapter but one puts this right, and it's the most important idea in the whole subject.

## Start with something silly
Before you are proud of a model, ask what a lazy guess would score. This is called a **baseline**.

```run
from sklearn.dummy import DummyClassifier

y = ["not spam"] * 90 + ["spam"] * 10
X = [[0]] * 100
lazy = DummyClassifier(strategy="most_frequent").fit(X, y)
print("always says:", lazy.predict([[0]])[0])
print("accuracy:", lazy.score(X, y))
```

It reads nothing and scores 90%. So if your clever spam model has 91%, it has learned almost nothing.

::: mistake
Reporting "90% accurate" without saying what a lazy guess gets. Always say both numbers together.
:::

### A "stupid" question: that was only three lines. Is that all there is to AI?
The three lines, yes, those everybody can do. The rest of these chapters is about the question that comes after: is it *right*? *Asli kaam wahin se shuru hota hai.*

## Check yourself
::: ask What does `fit` do, and what does `predict` do?
`fit` learns from examples that have answers. `predict` gives answers for new examples.
:::
::: ask A model says "rain" or "no rain" in a city where it rains on 5 days out of 100. It is 95% accurate. Good?
No better than somebody who always says "no rain". That lazy guess is also right 95 times out of 100.
:::
::: ask What has the nearest neighbour model really stored after `fit`?
All of the examples. It does its work later, when you ask.
:::
::: try In the first program, add a trick mango `(6, 6, "sour")` and ask about `(6, 7)` again. What happens, and what would you do about it?
Now it says sour, because one odd mango happens to be the closest. Asking the three nearest and taking the majority would fix it. That is the idea of K nearest neighbours, which has its own chapter.
:::
