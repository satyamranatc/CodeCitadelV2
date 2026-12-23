# Decision Trees
> A model that asks questions, like the game of twenty questions. How it finds the best question, when it should stop, and why it loves to overfit.
---
## Twenty questions
Think of an animal. I ask: "Does it live in water?" No. "Is it bigger than a dog?" Yes. "Does it have a trunk?" With three questions I have thrown out thousands of animals.

A good player begins with questions that split the world in half. "Is it an elephant?" is a bad first question. A **decision tree** plays this game with your table, and it finds the best questions by itself.

@art questions
{"root":{"q":"Income above|₹40,000?","yes":{"q":"Late payments|last year?","yes":{"a":"look again","g":1},"no":{"a":"give loan"}},"no":{"q":"Has someone|to vouch?","yes":{"a":"give loan"},"no":{"a":"refuse","g":1}}}}
Begin at the top and answer. The boxes at the bottom are called leaves, and each holds an answer.
@end

You can print it and hang it on the wall. A person at the bank can follow it without a computer. Few other models can do that.

## What is a good question?
A good question leaves two groups that are **pure**: nearly all yes on one side, nearly all no on the other.

We need a number for how mixed a group is. The usual one is **Gini**. Take two people from the group at random. How likely is it that they're different?

- All the same: 0. Perfectly pure.
- Half and half: 0.5. As mixed as it can be with two labels.

```run
def gini(group):
    n = len(group)
    return 1 - sum((group.count(k) / n) ** 2 for k in set(group))

print("YYYYYY", gini(list("YYYYYY")))
print("YYYYNN", round(gini(list("YYYYNN")), 2))
print("YYYNNN", gini(list("YYYNNN")))
```

Now the tree does something that sounds stupid and works: it tries **every** question on every column, and keeps the one that leaves the purest groups.

```run
def gini(g): return 1 - sum((g.count(k) / len(g)) ** 2 for k in set(g))

hours  = [1, 2, 3, 4, 5, 6, 7, 8]
result = list("NNNYNYYY")
best = None
for a, b in zip(hours, hours[1:]):
    cut = (a + b) / 2
    left  = [r for h, r in zip(hours, result) if h <= cut]
    right = [r for h, r in zip(hours, result) if h > cut]
    mixed = (len(left) * gini(left) + len(right) * gini(right)) / len(hours)
    print(f"hours <= {cut}: {''.join(left):<8}| {''.join(right):<8} mixed {mixed:.3f}")
    if best is None or mixed < best[0]: best = (mixed, cut)
print("best question: hours <=", best[1])
```

Then it does the same again inside each of the two groups. And again. That is the whole algorithm.

**Entropy** is another way to measure the mix, and the drop in it is called **information gain**. In practice both give nearly the same tree.

## Boxes, always boxes
Each question cuts along one column, so the tree divides the paper into boxes.

@art plot
{"x":"hours of study","y":"hours of sleep","points":[[12,70,1],[22,40,1],[30,84,1],[16,20,1],[36,52,1],[60,16,1],[76,26,1],[90,12,1],[54,60,0],[66,82,0],[80,54,0],[92,76,0],[62,44,0]],"areas":[{"pts":[[44,36],[100,36],[100,100],[44,100]],"tone":"brand"},{"pts":[[0,0],[100,0],[100,36],[44,36],[44,100],[0,100]],"tone":"gold"}],"lines":[{"pts":[[44,0],[44,100]]},{"pts":[[44,36],[100,36]]}],"words":[[84,92,"pass","brand"],[14,94,"fail","gold"]]}
First question: more than a certain number of hours? Second, only on the right side: enough sleep?
@end

## In scikit-learn
```run
from sklearn.datasets import load_iris
from sklearn.tree import DecisionTreeClassifier, export_text

d = load_iris()
tree = DecisionTreeClassifier(max_depth=2, random_state=0).fit(d.data, d.target)
print(export_text(tree, feature_names=d.feature_names))
print("accuracy:", round(tree.score(d.data, d.target), 2))
```

Two questions about the petals, and 96% of the flowers are right. `class: 0` is setosa, 1 is versicolor, 2 is virginica.

## When to stop asking
Left alone, a tree asks until every leaf is pure. At the end it has questions like "is the income between 41,207 and 41,209?" for one single person. It has learned the table by heart.

```run
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.tree import DecisionTreeClassifier
X, y = load_breast_cancer(return_X_y=True)
a, b, ya, yb = train_test_split(X, y, test_size=0.4, random_state=2, stratify=y)
print("depth  leaves  old rows  new rows")
for depth in [1, 2, 3, 5, None]:
    t = DecisionTreeClassifier(max_depth=depth, random_state=0).fit(a, ya)
    print(f"{str(depth):<6} {t.get_n_leaves():>5} {t.score(a, ya):>9.3f} {t.score(b, yb):>9.3f}")
```

Holding the tree back is called **pruning**. The knobs you will use:

| Knob | What it says |
|---|---|
| `max_depth` | no more than this many questions in a row |
| `min_samples_leaf` | each answer must rest on at least this many rows |
| `ccp_alpha` | grow it fully, then cut the branches that help little |

## For numbers too
To predict a price, a leaf gives the average of the rows in it. So the answer is a staircase, not a line. And it can never go above the highest average it has seen.

@art plot
{"x":"area","y":"price","points":[[8,14],[16,20],[24,18],[34,40],[42,44],[50,42],[60,66],[68,62],[76,70],[86,88],[94,90]],"lines":[{"pts":[[4,17],[29,17],[29,42],[55,42],[55,66],[81,66],[81,89],[98,89]],"wide":true}]}
Every step is one leaf.
@end

## Good and bad
| Good | Bad |
|---|---|
| You can read it and explain it | Overfits easily |
| No scaling, few worries about odd values | Change a few rows and you get another tree |
| Finds combinations: "young **and** far away" | Slanted borders need many steps |

That second weakness is the reason for the next chapter. One tree is jumpy. A whole forest is calm.

::: remember
Try every question, keep the one that leaves the purest groups, repeat. And tell it when to stop.
:::

### A "stupid" question: if I let the tree ask long enough, won't it get everything right?
Everything it has *seen*, yes. In the end it has a question for each single person: "Are you 34, from Dewas, with a blue scooter?" On the next person, that's no help.

## Check yourself
::: ask A group has 10 yes and 0 no. What is its Gini? And with 5 and 5?
0 for the first, 0.5 for the second.
:::
::: ask Your tree has 100% on training rows. Good news?
No. It has asked until every leaf was pure, which is learning by heart. Limit the depth.
:::
::: ask Why does a tree not need scaled columns?
It only asks whether a value is above or below a limit. Changing metres to centimetres changes the limit, not the groups.
:::
::: try Change `result` in the second program to `NNNNYYYY`. Which question wins now, and what is the mix?
`hours <= 4.5`, with a mix of 0. Both sides are pure, so the tree stops there.
:::
