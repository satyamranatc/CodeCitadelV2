# The Little Maths You Need
> Five small ideas that carry all of machine learning, explained with everyday things: the middle and the spread, a straight line, a slope, a list of numbers as a place, and chance.
---
## You know most of it already
Many people stop here because of a fear of maths. Please don't. These notes need five ideas, and you have used all of them without the names.

@art years
{"items":[["1","Middle and spread","How tall is the class, and how different are the heights?"],["2","A straight line","Auto fare: a fixed start, then so much per kilometre."],["3","Slope","Which way is downhill, and how steep?"],["4","A list as a place","Two numbers are a point on a map. Two hundred are too."],["5","Chance","Dark clouds. How likely is rain now?"]]}
Read each one once. Come back when a later chapter uses it.
@end

## The middle and the spread
Two batting averages are both 40. One player makes 38, 40, 42. The other makes 0, 10, 110. Same middle, very different players.

**Mean** is the middle. **Standard deviation** says how far a typical value lies from it.

```run
import numpy as np
steady = np.array([38, 40, 42])
wild = np.array([0, 10, 110])
for name, runs in [("steady", steady), ("wild", wild)]:
    print(name, "mean", runs.mean(), "spread", runs.std().round(1))
```

With the two together you can say how unusual a value is. "You are 2 spreads above the mean" works for marks, for rupees and for kilometres alike. That number is called the **z-score**, and chapter 6 uses it to bring columns to the same size.

@art curve
{"x":"value","y":"how many people","lines":[{"name":"small spread","points":[[20,2],[35,14],[44,62],[50,92],[56,62],[65,14],[80,2]]},{"name":"large spread","tone":"gold","points":[[0,6],[15,16],[32,36],[50,48],[68,36],[85,16],[100,6]]}],"marks":[[50,"same mean"]]}
This hill is called the normal curve, or bell curve. Heights, weights and many errors of measuring look like it.
@end

## A straight line
An auto in your city costs ₹30 to start, and ₹15 for every kilometre. So the fare is:

`fare = 15 × km + 30`

In school it was `y = mx + c`. In ML the same line is written `y = w·x + b`. The **weight** `w` says how much one more kilometre costs. The **bias** `b` is where you start.

```run
w, b = 15, 30
for km in [0, 1, 5, 10]:
    print(km, "km ->", w * km + b)
```

When a model has two features it has two weights: `price = w1·area + w2·floor + b`. That is the dot product from chapter 2, plus a start. Nothing new.

::: remember
**Training a model usually means finding good values for `w` and `b`.** A line has 2 of them. A large language model has hundreds of billions. The idea is the same.
:::

## Slope: which way is down?
You stand on a hill in thick fog and want to reach the valley. You can't see it. But you can feel with your foot which way the ground goes down. Take a small step that way. Feel again. Step again.

That feeling in your foot is the **slope**, also called the **gradient** or the **derivative**. It answers one question: if I move a tiny bit to the right, does the ground go up or down, and how fast?

You can measure it without any formula. Take a tiny step and look.

```run
def ground(x):
    return (x - 4) ** 2          # a valley with its lowest point at 4

def slope(x, tiny=0.0001):
    return (ground(x + tiny) - ground(x)) / tiny

for x in [1, 3, 4, 6]:
    s = round(slope(x), 1)
    print(f"at {x}: slope {s:>5}", "-> go right" if s < 0 else "-> go left" if s > 0 else "-> you are there")
```

@art hill
{"items":[["Feel, step, feel, step",0.6,0.18,7,"The gold dot is the start. Steps get shorter as the ground gets flatter."]]}
This is how nearly every model learns. The height is how wrong the model is, and it walks down.
@end

## A list of numbers is a place
Softness 8 and smell 9 was a point on paper. Add a third number, such as weight, and it's a point in a room. With a fourth you can't draw it any more, but the sums still work. Such a list is called a **vector**.

```run
import numpy as np
a = np.array([8, 9, 6, 3])
b = np.array([7, 9, 5, 3])
c = np.array([1, 2, 9, 8])
far = lambda p, q: np.sqrt(((p - q) ** 2).sum()).round(2)
print("a and b:", far(a, b), "| a and c:", far(a, c))
```

Four features, the same Pythagoras. **Close means alike.** That one thought explains nearest neighbours, clusters, search, recommendations and the memory of a chatbot.

## Chance, and changing your mind
A **probability** is a number from 0 to 1. 0 means never, 1 means always, and 0.7 means about 7 times in 10.

What interests us is how it changes when you learn something. On any day the chance of rain may be 0.2. You look up and see dark clouds. Now it's more like 0.7. We write that as P(rain given clouds).

```run
days = [("clouds", "rain")] * 14 + [("clouds", "dry")] * 6 + [("clear", "rain")] * 6 + [("clear", "dry")] * 74

rain = sum(d[1] == "rain" for d in days) / len(days)
cloudy = [d for d in days if d[0] == "clouds"]
rain_if_cloudy = sum(d[1] == "rain" for d in cloudy) / len(cloudy)
print("any day:", rain, "| when cloudy:", rain_if_cloudy)
```

The trick is only this: keep the days with clouds, forget the rest, and count again.

::: mistake
P(rain given clouds) is not P(clouds given rain). Every elephant is an animal, but not every animal is an elephant. In a hospital, mixing these two up leads to terrible decisions.
:::

### A "stupid" question: I failed maths. Shall I stop here?
Please don't. Can you see whether a road goes uphill or downhill? Can you say how far apart two houses are? Then you have the two ideas everything here is built on. The rest is patience.

## Check yourself
::: ask An electricity bill is ₹120 fixed plus ₹7 for each unit. What are w and b?
w is 7, because each unit adds that much. b is 120, the start.
:::
::: ask At x = 2 the slope is −5. Should you go left or right to get lower?
Right. A negative slope means the ground falls as you go right.
:::
::: ask Two classes both have a mean of 60 marks. In one the standard deviation is 4, in the other 22. Which is harder to teach?
Probably the second. Some students are far ahead and others far behind, so one speed doesn't fit all.
:::
::: try Change `ground` to `(x + 2) ** 2 + 5`. Before you run it, say where the lowest point is and what the slope there will be.
The lowest point is at −2. The slope is 0 there, because the bottom is flat. The + 5 only lifts the whole valley.
:::
