# The Family of Supervised Models
> A map before the journey: what every supervised model has in common, how the main ones differ, and how to choose one for your problem.
part: Learning from answers
---
## Same question, different people
Ask five people to guess the price of a flat.

- The **broker** says: "₹5,000 per square foot, plus ten lakh for the address." A straight sum.
- The **neighbour** says: "The one next door went for 48 lakh, so about that."
- The **clerk** asks questions: "More than two rooms? Near the station? Then 50."
- The **committee** asks a hundred clerks and takes the average.
- The **statistician** says: "In this area, 70% of flats like this go above 45."

All of them learned from past sales. Each has a different way of holding that knowledge. Those are the models of the next chapters.

@art hub
{"middle":"Price?","items":[["Linear model","the broker"],["KNN","the neighbour"],["Decision tree","the clerk"],["Forest, boosting","the committee"],["Naive Bayes","the statistician"]]}
None of them is always the best. That is a proven fact, with a lovely name: the no free lunch theorem.
@end

## What they all have in common
Under every supervised model are the same three parts. If you can name them, you understand any new model in five minutes.

@art flow
{"items":[["A shape","What can the model draw? A straight line, a staircase, a wiggly border?"],["A loss","One number for how wrong it is. Small is good."],["A way to improve","Change the settings a little so that the loss goes down, and repeat."]],"back":"Shape, loss, improvement. Every time."}
For a line, the shape is w and b, the loss is the average squared mistake, and the way is gradient descent.
@end

## What each one draws
The same dots, three models. Look at the border between the two colours, which is called the **decision boundary**.

@art plot
{"panels":[{"title":"Linear model","points":[[12,70,0],[22,86,0],[28,60,0],[40,78,0],[18,48,0],[46,58,0],[56,42,1],[66,54,1],[74,26,1],[86,44,1],[58,18,1],[78,66,1],[34,30,1]],"areas":[{"pts":[[0,14],[66,100],[0,100]],"tone":"brand"},{"pts":[[0,14],[66,100],[100,100],[100,0],[0,0]],"tone":"gold"}],"say":"One straight cut"},{"title":"Decision tree","points":[[12,70,0],[22,86,0],[28,60,0],[40,78,0],[18,48,0],[46,58,0],[56,42,1],[66,54,1],[74,26,1],[86,44,1],[58,18,1],[78,66,1],[34,30,1]],"areas":[{"pts":[[0,38],[50,38],[50,100],[0,100]],"tone":"brand"},{"pts":[[0,0],[100,0],[100,100],[50,100],[50,38],[0,38]],"tone":"gold"}],"say":"Steps, always along the axes"},{"title":"Nearest neighbours","points":[[12,70,0],[22,86,0],[28,60,0],[40,78,0],[18,48,0],[46,58,0],[56,42,1],[66,54,1],[74,26,1],[86,44,1],[58,18,1],[78,66,1],[34,30,1]],"areas":[{"pts":[[0,34],[14,36],[26,44],[38,46],[48,48],[54,54],[56,66],[60,78],[62,100],[0,100]],"tone":"brand"},{"pts":[[0,34],[14,36],[26,44],[38,46],[48,48],[54,54],[56,66],[60,78],[62,100],[100,100],[100,0],[0,0]],"tone":"gold"}],"say":"A soft, bendy border"}]}
Three borders, all reasonable. Each model sees the world in its own shape.
@end

## Which one first?
You don't have to guess. Start simple, then climb only if it helps.

| Your situation | Try first | Why |
|---|---|---|
| You must explain every answer | linear or logistic, a small tree | you can read it |
| An ordinary table, you want the best score | gradient boosting, random forest | they win most contests on tables |
| Text with few examples | naive Bayes, logistic regression | fast, and good with many columns |
| Few rows, many columns | linear with a penalty, SVM | hard to overfit |
| Pictures, sound, long text | neural networks | they find features by themselves |

::: remember
First a lazy baseline. Then a linear model. Then a forest or boosting. If the third isn't clearly better than the second, keep the second.
:::

## All of them in one loop
Because every model has `fit` and `predict`, comparing them takes a few lines. This table holds 569 tumours, measured under a microscope. Each is harmful or harmless.

```run
from sklearn.datasets import load_breast_cancer
from sklearn.dummy import DummyClassifier
from sklearn.ensemble import RandomForestClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import GaussianNB
from sklearn.neighbors import KNeighborsClassifier
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.tree import DecisionTreeClassifier

X, y = load_breast_cancer(return_X_y=True)
a, b, ya, yb = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
models = {
    "lazy guess": DummyClassifier(),
    "logistic": make_pipeline(StandardScaler(), LogisticRegression()),
    "5 neighbours": make_pipeline(StandardScaler(), KNeighborsClassifier(5)),
    "naive bayes": GaussianNB(),
    "one tree": DecisionTreeClassifier(random_state=0),
    "forest": RandomForestClassifier(random_state=0),
    "svm": make_pipeline(StandardScaler(), SVC()),
}
for name, m in models.items():
    print(f"{name:<13} {m.fit(a, ya).score(b, yb):.3f}")
```

Look how close they are. On a clean table the choice of model often matters less than the data. That's why the chapter on features came first.

::: mistake
Jumping to the most famous model. A student trains a neural network on 300 rows for three days and gets 88%. Logistic regression gets 91% in a blink, and can be explained to the boss.
:::

## Numbers or labels
Nearly all these models exist in two versions. One answers with a number, one with a label.

| Regression, a number | Classification, a label |
|---|---|
| `LinearRegression`, `Ridge`, `Lasso` | `LogisticRegression` |
| `KNeighborsRegressor`: average of the neighbours | `KNeighborsClassifier`: majority |
| `DecisionTreeRegressor`: average in the leaf | `DecisionTreeClassifier`: majority |
| `RandomForestRegressor` | `RandomForestClassifier` |
| `SVR` | `SVC` |

Watch the odd one out: **logistic regression** is for classification, in spite of its name.

### A "stupid" question: which model is the best?
None. If one were always the best, the others would have been forgotten long ago. Try three simple ones. On tables, trees often win, and sometimes the plain straight line embarrasses everybody.

## Check yourself
::: ask Name the three parts that every supervised model has.
A shape it can draw, a loss that says how wrong it is, and a way to make the loss smaller.
:::
::: ask A bank must tell each person why their loan was refused. Which models come first to mind?
Logistic regression or a small decision tree. You can point at the reason.
:::
::: ask What is a decision boundary?
The border where the model changes its answer from one label to the other.
:::
::: try In the loop above, take the `StandardScaler` away from the neighbours and from the SVM. Who suffers?
Both lose some accuracy, because they work with distances and the big columns drown out the small ones. The trees wouldn't have noticed.
:::
