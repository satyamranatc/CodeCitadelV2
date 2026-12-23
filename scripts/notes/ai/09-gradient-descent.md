# Gradient Descent
> How a model improves itself one small step at a time. Built from zero in fifteen lines, with the learning rate, batches, and what to do when it goes wrong.
---
## Down the hill in the fog
You are on a hill, in fog, and want to get to the valley. You can't see further than your shoes. So you feel which way the ground falls, take one step, and feel again.

The hill is the **loss**. Where you stand is the weight `w` you have now. The height is how wrong the model is. The bottom of the valley is the best model.

@art hill
{"items":[["Step by step to the bottom",0.4,0.15,9,"Each dot is one step. Where it's steep the steps are long, and near the bottom they get small by themselves."]]}
Walking down until the ground is flat. That's all that training means.
@end

Why not simply calculate the bottom, as for the straight line? Because for a model with a million weights there is no formula. But you can always feel which way is down.

## One step, by hand
One flat: 10 hundred square feet, price 50 lakh. The model is `price = w × area`. We start with a silly guess, `w = 3`.

1. **Predict.** 3 × 10 = 30.
2. **Compare.** 30 − 50 = −20. Far too low.
3. **Slope.** The loss is the gap squared. Its slope is 2 × gap × area = 2 × −20 × 10 = −400. Negative, so going right is down.
4. **Step.** New w = old w − rate × slope = 3 − 0.001 × (−400) = **3.4**.

A little better. Do it again.

::: remember
`w = w − rate × slope`

This one line trains linear regression, neural networks and ChatGPT. The minus sign is there because the slope points uphill, and we want to go down.
:::

```run
area, price = 10, 50
w, rate = 3.0, 0.001
for step in range(1, 13):
    gap = w * area - price
    slope = 2 * gap * area
    w = w - rate * slope
    if step in (1, 2, 3, 6, 12):
        print(f"step {step:>2}: w = {w:.2f}, guess {w * area:.1f}, gap {w * area - price:+.1f}")
```

## Now with all the flats
With many rows you take the **average** slope, so each flat has a vote on the direction. And `b` gets its own slope.

```run
import numpy as np
area  = np.array([5, 6.5, 8, 10, 12])        # in hundreds
price = np.array([26, 33, 39, 52, 59])

w, b, rate = 0.0, 0.0, 0.01
for step in range(5001):
    gap = w * area + b - price
    if step in (0, 10, 100, 1000, 5000):
        print(f"{step:>5}: w {w:.2f}  b {b:.2f}  loss {np.mean(gap ** 2):.2f}")
    w -= rate * 2 * np.mean(gap * area)
    b -= rate * 2 * np.mean(gap)
```

The last chapter's formula gave 0.0486 per square foot, which is 4.86 per hundred, and 1.43 as the start. We walked to the same place.

## How big is a step?
The **learning rate** is the most important knob in deep learning. Here are three people on the same hill.

@art hill
{"items":[["Too small, 0.02",0.5,0.02,12,"Safe, but you will be there next year"],["Just right, 0.2",0.5,0.2,9,"A few good steps"],["Too big, 0.94",1.4,0.94,9,"Jumps over the valley, from one side to the other"]]}
The rate multiplies the slope. A bit more, and the third one would climb out of the valley altogether.
@end

```run
def train(rate, steps=20):
    w = 0.0
    for _ in range(steps):
        w -= rate * 2 * (w - 4)         # a valley with its bottom at 4
    return w
for rate in [0.001, 0.1, 0.9, 1.1]:
    print(f"rate {rate}: after 20 steps w = {train(rate):.2f}")
```

The bottom is at 4. The first has hardly moved. The last has flown away, which people call **exploding**. In a notebook you then see a loss of `nan`.

::: mistake
The loss goes up, or shows `nan`, and you look for a bug for two hours. First make the learning rate ten times smaller. It's the cause more often than anything else.
:::

## A spoonful is enough
To know if the dal needs salt, you don't eat the whole pot. You taste a spoon.

In the same way, you needn't look at all ten million rows before each step. A handful gives a good idea of the direction.

| Name | Looks at | Character |
|---|---|---|
| **Batch** | all rows for each step | exact, slow |
| **Stochastic**, SGD | one row for each step | quick, very shaky |
| **Mini-batch** | 32 to 512 rows | what everybody uses |

One walk through all the rows is an **epoch**. With 1,000 rows and batches of 50, one epoch has 20 steps.

@art curve
{"x":"steps","y":"loss","lines":[{"name":"all rows, smooth","points":[[0,94],[15,62],[30,42],[50,26],[75,17],[100,13]]},{"name":"mini-batches, shaky","tone":"gold","points":[[0,94],[8,60],[14,70],[22,40],[30,48],[40,26],[50,34],[62,18],[74,25],[86,12],[100,18]]}]}
The shaky one takes wrong steps now and then, but each step is so cheap that it arrives sooner.
@end

## Why scaling helps here too
If one feature is in rupees and another in years, the valley is a long narrow ditch. You bounce from wall to wall and hardly move along it. With scaled features it's a round bowl, and every step points at the middle. So: scale before gradient descent.

## Many valleys
For a line the loss is one round bowl, so you always end at the best place. The loss of a neural network has many valleys. You may end in one that isn't the deepest. In practice that is fine, because with many weights most valleys are about equally good.

### A "stupid" question: why not calculate the lowest point directly?
For a simple line, you can. For a network with millions of knobs there's no such formula. So you walk. Small steps, always downhill, and you arrive too.

## Check yourself
::: ask The slope is +8 and the rate is 0.1. What happens to w?
It goes down by 0.8. A positive slope means uphill is to the right, so we go left.
:::
::: ask Your loss prints 12, 50, 900, 40000. What do you do?
Make the learning rate smaller. The steps jump over the valley and land higher each time.
:::
::: ask 6,000 rows, batch size 100, 5 epochs. How many steps?
60 steps in an epoch, so 300.
:::
::: try In the program with all the flats, change the rate to 0.02 and run it. Then think about what you would change so that 0.02 would work.
It explodes. The areas are numbers around 10, which makes the valley steep. Scale the area with its mean and spread first, and even 0.1 works well.
:::
