# Neural Networks from Zero
> One neuron is a sum and a bend. Put many together, and they can draw any shape. How a network answers, worked out by hand, with nothing hidden.
part: Deep learning
---
## A vote in the family
Should we go to the hills this weekend? Papa cares about money. Mummy cares about the weather. You care about your friends. Everybody gives an opinion, some opinions count more than others, and in the end the family says yes or no.

A **neuron** does the same. It takes some numbers, gives each an importance, adds them up, and decides how strongly to say yes.

@art neuron
{"inputs":[["savings",0.6,2],["sunshine",0.9,1.5],["exams near",1,-2.4]],"bias":0.2,"act":"sigmoid","out":"yes"}
Two reasons push up and one pulls down. In the end it's only slightly for going.
@end

You have seen this in chapter 11. A single neuron with a sigmoid **is** logistic regression. Here is all of it:

```run
import math
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 / (1 + math.exp(-total))
print(round(neuron([0.6, 0.9, 1], [2, 1.5, -2.4], 0.2), 2))
```

## What one neuron can't do
A light on the stairs has a switch at the bottom and one at the top. It's on when exactly **one** of them is up. Draw the four cases, and try to separate "on" from "off" with one straight line.

@art plot
{"panels":[{"title":"One neuron","points":[[20,20,1],[80,80,1],[20,80,0],[80,20,0]],"lines":[{"pts":[[8,52],[94,60]],"tone":"danger","dash":true}],"say":"Whatever line you draw, one dot is on the wrong side"},{"title":"Two neurons, and one to join them","points":[[20,20,1],[80,80,1],[20,80,0],[80,20,0]],"areas":[{"pts":[[0,50],[50,0],[100,0],[100,50],[50,100],[0,100]],"tone":"brand"}],"lines":[{"pts":[[0,50],[50,0]],"wide":true},{"pts":[[50,100],[100,50]],"wide":true}],"say":"Two lines, and the light is on between them"}]}
Circles are on, triangles are off. Switch one goes right, switch two goes up.
@end

This puzzle is called **XOR**. In 1969 it made many people give up on neural networks. The answer was simple: use more than one.

- Neuron A asks: is **at least one** switch up?
- Neuron B asks: are **both** up?
- The last one says: A, but not B.

```run
step = lambda total: 1 if total > 0 else 0
print("s1 s2 | A B | light")
for s1 in (0, 1):
    for s2 in (0, 1):
        a = step(s1 + s2 - 0.5)        # at least one
        b = step(s1 + s2 - 1.5)        # both
        light = step(a - b - 0.5)      # a, but not b
        print(f" {s1}  {s2} | {a} {b} |  {light}")
```

Nobody tells A and B what to look for. When a network learns, it invents such helpful in-between questions by itself. That's the great thing about it.

## Layers
Neurons stand in columns, called **layers**. The numbers go in on the left. Each layer works on what the one before it found out.

@art layers
{"sizes":[3,5,4,2],"names":["your data","hidden","hidden","answer"]}
Every line is one weight. The layers in the middle are called hidden, because nobody sees their numbers from outside.
@end

**Deep** learning only means: more than a few hidden layers.

Think of reading. The first layer sees strokes. The next puts strokes together into letters. The next makes words of the letters. Nobody programs "this layer does letters". It comes about because it helps.

## The bend in the middle
After the sum comes a bend, called the **activation function**. Without it all the layers would be useless. A sum of sums is only another sum, so a hundred layers without bends can't do more than one.

@art plot
{"panels":[{"title":"Sigmoid","points":[],"lines":[{"pts":[[2,8],[14,10],[24,14],[34,24],[42,38],[50,52],[58,66],[66,80],[76,90],[86,94],[98,96]],"wide":true}],"say":"0 to 1. At the end, for a yes or no"},{"title":"Tanh","points":[],"lines":[{"pts":[[2,4],[20,6],[32,14],[41,32],[50,50],[59,68],[68,86],[80,94],[98,96]],"wide":true},{"pts":[[2,50],[98,50]],"tone":"quiet","dash":true}],"say":"−1 to 1. Inside older networks for text"},{"title":"ReLU","points":[],"lines":[{"pts":[[2,8],[50,8],[98,96]],"wide":true}],"say":"Below zero: nothing. Above: unchanged. The normal choice in the middle"}]}
ReLU is almost embarrassingly simple: max(0, x). It made deep networks possible.
@end

```run
import numpy as np
x = np.array([-2.0, -0.5, 0, 0.5, 2])
print("relu   ", np.maximum(0, x))
print("sigmoid", (1 / (1 + np.exp(-x))).round(2))
print("tanh   ", np.tanh(x).round(2))
```

## From left to right, with real numbers
Getting an answer out of a network is called the **forward pass**. For each layer: multiply by a table of weights, add the biases, bend. You know the `@` sign from chapter 2. That is all there is.

```run
import numpy as np
relu = lambda z: np.maximum(0, z)

x = np.array([1.0, 2.0])                                    # two features
W1 = np.array([[0.5, -1.0, 0.3], [0.8, 0.2, -0.6]]); b1 = np.array([0.1, 0.0, 0.2])
W2 = np.array([[1.0], [-2.0], [0.5]]);               b2 = np.array([-0.5])

hidden = relu(x @ W1 + b1)
out = hidden @ W2 + b2
print("sums in the hidden layer:", (x @ W1 + b1).round(2))
print("after the bend:          ", hidden.round(2))
print("chance:", (1 / (1 + np.exp(-out))).round(3))
print("numbers it has to learn: ", W1.size + b1.size + W2.size + b2.size)
```

Two of the three hidden neurons are silent for this input. For another one, others will speak.

### How many weights?
For a layer: inputs × neurons, plus one bias for each neuron. A small network for pictures of 28 × 28 dots, with 128 hidden neurons and 10 answers, already has 784 × 128 + 128 + 128 × 10 + 10 = 1,01,770. That's why they need so much data.

## What to put at the end
| Your question | Last layer | Loss |
|---|---|---|
| A number | 1 neuron, no bend | mean squared error |
| Yes or no | 1 neuron, sigmoid | log loss |
| One of 10 labels | 10 neurons, softmax | cross-entropy |

## When not to use one
For a table with 2,000 rows, boosting is quicker, usually better, and easier to explain. Networks shine where the features can't be written down: pictures, sound, language.

::: mistake
"It works like the brain." The idea came from there, 80 years ago. But a real nerve cell is far more complicated, and the brain doesn't learn with the method of the next chapter, as far as anyone knows. It's a lot of multiplying and adding. That is wonderful enough.
:::

::: remember
Neuron: weigh, add, bend. Layer: many neurons side by side. Network: layers in a row. The hidden layers invent the features.
:::

### A "stupid" question: is that really like my brain?
About as much as a paper aeroplane is like a bird. The idea came from there. After that it's multiplying, adding up and bending, nothing more.

## Check yourself
::: ask What would happen without activation functions?
All the layers would melt into one weighted sum. The network could only draw straight borders.
:::
::: ask A layer has 20 inputs and 8 neurons. How many weights and biases?
160 weights and 8 biases, so 168.
:::
::: ask You want to sort photos into five kinds of fruit. What does the last layer look like?
Five neurons with softmax, so that the five chances add up to 1.
:::
::: try In the stairs program, change the last line so that the light is on when both switches are up or both are down.
`light = step(b - a + 0.5)`. It's on when A says no, or when B says yes.
:::
