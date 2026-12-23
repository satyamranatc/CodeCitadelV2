# How a Network Learns
> Backpropagation without fear. Who is to blame for the mistake, and by how much? Worked out with three numbers, then a whole network in plain NumPy.
---
## Whose fault was it?
The dal at a restaurant is too salty. The customer tells the waiter, the waiter tells the cook, the cook says: "I put in what the helper measured." Each passes the complaint back, and each takes the part of the blame that is theirs. Tomorrow everybody changes a little.

A network does this after every mistake. The complaint starts at the end and travels backwards, and every weight learns its share. That's **backpropagation**. And then every weight takes one step downhill, as in chapter 9.

@art flow
{"items":[["1. Forward","Put an example in and get an answer."],["2. Loss","How wrong was it? One number."],["3. Backward","For each weight: if you grew a little, would the loss go up or down?"],["4. Step","Move each weight a little the other way."]],"back":"Repeat thousands of times"}
Four steps. Every network in the world is trained like this.
@end

## Gears in a row
Turn gear A once, and gear B turns twice. B once, and C turns three times. How often does C turn if you turn A once? 2 × 3 = 6. You multiply along the way.

In maths this is the **chain rule**, and backpropagation is nothing else.

Let's take the smallest network there is: one input, two weights, one after the other.

`x = 2 → h = w1 · x → y = w2 · h`, and the right answer is 10.

With w1 = 1.5 and w2 = 2: h = 3, y = 6. The loss is (6 − 10)² = 16.

Now backwards:

1. If **y** grows by a bit, the loss changes by 2 × (6 − 10) = **−8** times that bit.
2. If **w2** grows, y grows by h = 3 times as much. So the loss changes by −8 × 3 = **−24**.
3. If **h** grows, y grows by w2 = 2 times as much: −8 × 2 = **−16**.
4. If **w1** grows, h grows by x = 2 times as much: −16 × 2 = **−32**.

Note how step 4 used the result of step 3. Nothing is worked out twice. That's why it goes backwards, and why it is so quick.

```run
x, target = 2, 10
w1, w2, rate = 1.5, 2.0, 0.005

def loss(w1, w2): return (w2 * (w1 * x) - target) ** 2
h = w1 * x; y = w2 * h
d_y = 2 * (y - target)
d_w2, d_h = d_y * h, d_y * w2
d_w1 = d_h * x
print("backwards:", d_w1, d_w2)

tiny = 1e-6      # check it the slow way: move each weight a little and look
print("by trying:", round((loss(w1 + tiny, w2) - loss(w1, w2)) / tiny, 2), round((loss(w1, w2 + tiny) - loss(w1, w2)) / tiny, 2))

for step in range(60):
    h = w1 * x; y = w2 * h; d_y = 2 * (y - target)
    w1, w2 = w1 - rate * d_y * w2 * x, w2 - rate * d_y * h
print("after 60 steps it says", round(w2 * w1 * x, 2))
```

Why not always just try, as in the check? Because with a million weights you would run the network a million times for a single step. Backwards, one walk gives you all the slopes at once.

## A whole network in NumPy
Here it is, with a hidden layer and a real task: the circle in a circle that no straight line can solve. Read it slowly. Each line of the backward part answers one line of the forward part, in the opposite order.

```run
import numpy as np
from sklearn.datasets import make_circles
X, y = make_circles(400, noise=0.1, factor=0.4, random_state=0)
y = y.reshape(-1, 1)
rng = np.random.default_rng(1)
W1, b1 = rng.normal(0, 1, (2, 8)), np.zeros(8)
W2, b2 = rng.normal(0, 1, (8, 1)), np.zeros(1)
rate = 0.5

for epoch in range(1001):
    # forward
    z1 = X @ W1 + b1
    h = np.maximum(0, z1)                       # relu
    p = 1 / (1 + np.exp(-(h @ W2 + b2)))        # sigmoid
    if epoch in (0, 10, 100, 1000):
        loss = -np.mean(y * np.log(p + 1e-9) + (1 - y) * np.log(1 - p + 1e-9))
        print(f"epoch {epoch:>4}: loss {loss:.3f}, right {((p > 0.5) == y).mean():.0%}")
    # backward
    d2 = (p - y) / len(X)                       # the blame at the end
    dW2, db2 = h.T @ d2, d2.sum(axis=0)
    d1 = (d2 @ W2.T) * (z1 > 0)                 # passed back, only through neurons that spoke
    dW1, db1 = X.T @ d1, d1.sum(axis=0)
    # step
    W2 -= rate * dW2; b2 -= rate * db2
    W1 -= rate * dW1; b1 -= rate * db1
```

That's a real neural network, with no library that hides anything. If you understand these twenty lines, PyTorch will feel like a convenience, not like magic.

Two lovely simplifications are in there. With a sigmoid and log loss, the blame at the end is just `p - y`, the guess minus the truth. And the slope of ReLU is 1 if the neuron spoke, and 0 if it was silent. Silent neurons get no blame.

## Why not start with zeros?
Suppose all weights begin at 0. Then all hidden neurons compute the same, get the same blame and take the same step. They stay identical for ever. You have eight neurons that do the work of one. So we start with **small random numbers**.

## When the message gets lost
The blame is multiplied at every layer on its way back. In a game of whispers, the message becomes fainter with each person.

The slope of a sigmoid is never above 0.25. After ten layers at most 0.25¹⁰ is left, about one millionth. The first layers hear nothing and learn nothing. This is the **vanishing gradient**.

```run
for layers in [1, 3, 5, 10, 20]:
    print(f"{layers:>2} layers: sigmoid keeps at most {0.25 ** layers:.1e}, relu keeps {1.0 ** layers:.0f}")
```

Now you know why ReLU changed everything. The opposite exists too: if the numbers are above 1 they grow and grow, and the gradient **explodes**. Then people cut it off at a limit, which is called clipping.

@art curve
{"x":"from the last layer back to the first","y":"how much blame arrives","lines":[{"name":"ReLU","points":[[0,90],[30,86],[60,83],[100,80]]},{"name":"sigmoid","tone":"danger","points":[[0,90],[15,46],[30,20],[50,7],[100,2]]}]}
With sigmoid in every layer, the first ones are nearly deaf. Sketched.
@end

::: mistake
Mixing up the two words. **Backpropagation** works out the slopes. **Gradient descent** uses them to take a step. One finds out who is to blame, the other does something about it.
:::

::: remember
Forward for the answer, backward for the blame, then one small step for everybody. The chain rule is multiplying along the way.
:::

### A "stupid" question: who tells the network what it did wrong?
The right answer does. You know what should have come out, so you go backwards and ask each knob: how much did you have to do with it? Each one is turned a tiny bit.

## Check yourself
::: ask Why does it go backwards and not forwards?
The blame of one layer is used for the layer before it. Going backwards, each piece is worked out only once.
:::
::: ask What happens if every weight starts at 0?
All neurons of a layer stay the same for ever, so the layer works like a single neuron.
:::
::: ask A neuron with ReLU has a negative sum for every example. What does it learn?
Nothing. Its slope is 0, so no blame reaches it. This is called a dead neuron. LeakyReLU lets a little bit through to prevent it.
:::
::: try In the NumPy network, use only 2 hidden neurons instead of 8 (in three places). How good can it get, and why?
It gets stuck well below 100%. Two ReLU neurons make only two bends, and that isn't enough to close a ring around the middle.
:::
