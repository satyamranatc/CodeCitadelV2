# Logistic Regression
> Answer yes or no, with a probability. Why a straight line fails here, how the S-curve fixes it, how the threshold changes the answer, and how to read the weights.
---
## Pass or fail?
You have the hours that students studied, and whether they passed. Passed is 1, failed is 0. Can we draw a straight line through that?

@art plot
{"panels":[{"title":"A straight line","points":[[6,8,1],[14,8,1],[22,8,1],[32,8,1],[44,8,1],[40,86,0],[54,86,0],[66,86,0],[78,86,0],[92,86,0]],"lines":[{"pts":[[0,-8],[100,112]],"dash":true,"tone":"danger"}],"say":"It goes below 0 and above 1. What is a chance of 130%?"},{"title":"An S-curve","points":[[6,8,1],[14,8,1],[22,8,1],[32,8,1],[44,8,1],[40,86,0],[54,86,0],[66,86,0],[78,86,0],[92,86,0]],"lines":[{"pts":[[0,9],[10,10],[20,13],[28,20],[34,30],[40,43],[44,52],[50,64],[58,76],[68,83],[80,85],[100,86]],"wide":true}],"say":"It stays between 0 and 1, and can be read as a chance"}]}
Hours studied go to the right. Triangles failed, circles passed.
@end

A line gives any number at all. We want a chance, between 0 and 1. So take the line, and bend its ends.

## The bend
The function that does it is the **sigmoid**. Put in any number, and out comes something between 0 and 1.

```run
import math
def sigmoid(z):
    return 1 / (1 + math.exp(-z))
for z in [-6, -2, 0, 2, 6]:
    print(f"{z:>3} -> {sigmoid(z):.3f}")
```

A large negative number gives nearly 0. Zero gives exactly a half: no idea. A large positive number gives nearly 1.

So logistic regression is two steps you know already. First a weighted sum, as in linear regression. Then the sigmoid.

@art neuron
{"inputs":[["hours",5,0.9],["absent days",4,-0.4]],"bias":-2,"act":"sigmoid","out":"pass"}
Hours push up, absent days pull down. The sum is 0.9, and the sigmoid turns it into a 71% chance.
@end

Remember this picture. It's also one **neuron** of a neural network. When you reach that chapter, you'll already know what is inside.

## In code
```run
import numpy as np
from sklearn.linear_model import LogisticRegression
hours = np.array([1, 2, 2.5, 3, 4, 4.5, 5, 6, 7, 8]).reshape(-1, 1)
passed = np.array([0, 0, 0, 0, 1, 0, 1, 1, 1, 1])

m = LogisticRegression().fit(hours, passed)
for h in [2, 4, 4.3, 7]:
    chance = m.predict_proba([[h]])[0, 1]
    print(f"{h} hours: chance {chance:.2f} -> {'pass' if m.predict([[h]])[0] else 'fail'}")
```

`predict` gives the label. `predict_proba` gives the chance for each label. In real work you nearly always want the second. "83% likely to leave us" is much more useful than "will leave".

## How it learns: the cost of being sure and wrong
Squared mistakes don't suit yes or no. We use **log loss**, also called cross-entropy. It asks: how surprised are you by the truth?

```run
import math
print("truth is YES")
for p in [0.99, 0.8, 0.5, 0.1, 0.01]:
    print(f"  you said {p:>4}: loss {-math.log(p):.2f}")
```

"80% sure" and right costs little. "Only 1%", and then it happens: very expensive. So the model learns to be careful, and to be sure only when it has reasons. Gradient descent does the rest, exactly as before.

## You choose the line between yes and no
`predict` says yes above 0.5. Nobody forces you to keep that.

@art compare
{"left":{"title":"Cancer screening","sub":"Say yes from 0.1","points":["Missing a sick person is terrible","A false alarm means one more test","So be quick to say yes"]},"right":{"title":"Blocking a payment","sub":"Say yes from 0.95","points":["A blocked honest customer is angry","A small fraud costs a little","So be slow to say yes"]}}
The same model, with two different limits. The limit is a decision about people, not about maths.
@end

This limit is the **threshold**. Chapter 18 shows how to choose it well.

## Reading the weights
A positive weight pushes towards yes, a negative one towards no. For the exact meaning, raise e to the weight. That gives the **odds ratio**: how many times the odds grow when the feature goes up by one.

```run
import numpy as np
weights = {"hour of study": 0.9, "absent day": -0.4}
for name, w in weights.items():
    print(f"one more {name}: the odds of passing are multiplied by {np.exp(w):.2f}")
```

Odds are what people use at a cricket match: 3 to 1 means a chance of 75%. They aren't the same as the chance itself, so say "the odds double", not "the chance doubles".

## More than two labels
Apple, mango or banana? The model makes one score for each, and the **softmax** turns the scores into chances that add up to 1.

```run
import numpy as np
from sklearn.datasets import load_iris
from sklearn.linear_model import LogisticRegression
scores = np.array([2.0, 1.0, 0.1])
print("softmax:", (np.exp(scores) / np.exp(scores).sum()).round(2))

d = load_iris()
m = LogisticRegression(max_iter=500).fit(d.data, d.target)
p = m.predict_proba([[6.1, 2.9, 4.7, 1.5]])[0].round(2)
print(dict(zip(d.target_names.tolist(), p.tolist())))
```

## What it can and can't do
Its border is a straight cut. If the two groups lie like an island in a lake, no straight cut helps. Make new features, or take a tree.

The `C` knob is the penalty from the last chapter, upside down: a **small** C means a **strong** penalty.

::: mistake
Expecting it to predict a number because of the name. It has "regression" in it because there is a weighted sum inside. What comes out is the chance of a label.
:::

::: remember
Weighted sum, then sigmoid, then a limit. It's quick, it can be explained, and it's the first thing to try on any yes or no question.
:::

### A "stupid" question: why is it called regression when it says yes or no?
A historical accident. Inside, it calculates a number, the chance, and that part is regression. The yes or no is only made at the end, by you, when you draw a line.

## Check yourself
::: ask The weighted sum comes to 0. What chance does the model give?
0.5. It can't decide.
:::
::: ask Why is log loss better than counting right and wrong answers while training?
Counting jumps: a tiny change of a weight usually changes nothing at all, so there is no slope to follow. Log loss changes smoothly, and punishes being sure and wrong.
:::
::: ask You lower the threshold from 0.5 to 0.2. Will there be more or fewer answers "yes"?
More. You catch more of the real ones, and you get more false alarms with them.
:::
::: try In the pass or fail program, find the hours at which the chance is exactly 0.5. Hint: the sum w × h + b must be 0.
h = −b / w, so `-m.intercept_ / m.coef_`. It's a little over 4 hours. That point is the decision boundary.
:::
