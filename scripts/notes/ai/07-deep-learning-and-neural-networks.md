# Deep Learning & Neural Networks
> Inside Artificial Neural Networks: Perceptrons, Multi-Layer Perceptrons, activation functions, forward pass, backpropagation, loss functions, and modern optimizers.
---
## Perceptron & Multi-Layer Perceptron (MLP)
A single **Perceptron** is the simplest neural unit: it multiplies each input by a weight, adds a bias, and passes the sum through an activation function (`y = f(w·x + b)`). A single perceptron can only draw a straight line — it cannot even solve the simple `XOR` problem.

Stacking layers of neurons together creates a **Multi-Layer Perceptron (MLP)**:
- **Input layer** — Receives the raw numerical features.
- **Hidden layers** — Transform inputs into progressively more abstract representations.
- **Output layer** — Produces the final prediction (a number for regression, probabilities for classification).

@art flow
{"items":[["Input layer","Raw features x1, x2, ..., xn"],["Hidden layer 1","Linear transform (W1·x + b1) + ReLU"],["Hidden layer 2","Linear transform (W2·h1 + b2) + ReLU"],["Output layer","Final score, Sigmoid, or Softmax probabilities"]]}
Data flowing forward through a Multi-Layer Perceptron.
@end

## Activation Functions (Sigmoid, Tanh, ReLU, Softmax)
Without a **non-linear activation function**, stacking 100 linear layers collapses mathematically into a single linear equation. Activation functions let neural networks bend and learn curves, images, and language.

| Activation | Formula | Range | Where it is used |
|---|---|---|---|
| **ReLU** | `max(0, x)` | `[0, ∞)` | Default choice for hidden layers (fast, avoids vanishing gradients) |
| **GELU** | Smooth ReLU (`x * Φ(x)`) | `(-0.17, ∞)` | Standard inside Transformers (BERT, GPT) |
| **Sigmoid** | `1 / (1 + e^-x)` | `(0, 1)` | Binary classification output layer |
| **Tanh** | `(e^x - e^-x)/(e^x + e^-x)` | `(-1, 1)` | Recurrent networks (RNN/LSTM) gates |
| **Softmax** | `e^x_i / sum(e^x_j)` | `(0, 1)`, sums to `1` | Multiclass classification output layer |

Let's test ReLU, Sigmoid, and Softmax in runnable Python:

```run
import math

def relu(x): return max(0.0, x)
def sigmoid(x): return 1 / (1 + math.exp(-x))
def softmax(logits):
    m = max(logits)                      # subtract max for numerical stability
    exps = [math.exp(x - m) for x in logits]
    s = sum(exps)
    return [round(e / s, 3) for e in exps]

print("ReLU(-2, 0, 3):", [relu(x) for x in (-2, 0, 3)])
print("Sigmoid(0, 2): ", [round(sigmoid(x), 3) for x in (0, 2)])
print("Softmax([2.0, 1.0, 0.1]):", softmax([2.0, 1.0, 0.1]))
```

## Forward Pass & Backpropagation Mathematics
Training a neural network is a loop of four steps repeated over mini-batches of data:
1. **Forward pass** — Feed input `X` through every layer to compute prediction `y_hat`.
2. **Loss** — Measure how wrong `y_hat` is compared to the true label `y`.
3. **Backpropagation** — Apply the **chain rule of calculus** backward from the loss to compute the gradient `dLoss / dW` for every weight in every layer.
4. **Update** — Nudge every weight in the opposite direction of its gradient: `W = W - lr * gradient`.

Here is a complete, runnable single-neuron forward pass + backpropagation training loop learning a non-linear mapping with Sigmoid + Binary Cross-Entropy:

```run
import math

def sig(z): return 1 / (1 + math.exp(-z))

# Learn logical AND: (x1, x2) -> y
data = [(0, 0, 0), (0, 1, 0), (1, 0, 0), (1, 1, 1)]
w1, w2, b = 0.1, -0.1, 0.0
lr = 0.5

for epoch in range(200):
    for x1, x2, y in data:
        p = sig(w1 * x1 + w2 * x2 + b)     # forward pass
        err = p - y                         # gradient of BCE loss w.r.t. z
        w1 -= lr * err * x1                 # backprop update
        w2 -= lr * err * x2
        b  -= lr * err

for x1, x2, y in data:
    print(f"({x1}, {x2}) -> pred={sig(w1*x1 + w2*x2 + b):.3f} (target={y})")
```

## Optimizers (SGD, Adam, RMSprop) & Loss Functions
Plain **Stochastic Gradient Descent (SGD)** uses one fixed learning rate for every weight. Modern optimizers adapt step sizes per parameter so deep networks converge much faster:

| Optimizer | Key idea | Best for |
|---|---|---|
| **SGD + Momentum** | Accumulates velocity in consistent gradient directions | Computer vision (CNNs) when tuned carefully |
| **RMSprop** | Scales each weight's learning rate by recent squared gradients | RNNs and non-stationary objectives |
| **Adam / AdamW** | Combines Momentum + adaptive per-weight learning rates + decoupled weight decay | Default choice for almost all Deep Learning & Transformers |

Matching the **loss function** to the task:
- **Regression** — `MSELoss` or `SmoothL1Loss` (Huber loss, less sensitive to outliers).
- **Binary classification** — `BCEWithLogitsLoss` (combines Sigmoid + Binary Cross-Entropy stably).
- **Multiclass classification** — `CrossEntropyLoss` (combines Softmax + Negative Log-Likelihood).

::: remember
If your training loss suddenly becomes `NaN` or explodes to infinity, lower the **learning rate** (e.g. `1e-3` -> `3e-4`) and add **gradient clipping** (`clip_grad_norm_`).
:::

::: ask Why do hidden layers usually use ReLU instead of Sigmoid?
For large positive or negative inputs, Sigmoid's curve is almost flat — its derivative approaches `0`, causing **vanishing gradients** so early layers stop learning. ReLU has a constant slope of `1` for all positive values, letting gradients flow cleanly through deep networks.
:::

::: try Write a function `cross_entropy(p_true)` that computes `-math.log(p_true)` and compare the loss when the model assigns probability `0.95` vs `0.05` to the correct class.
```run
import math

for p in [0.95, 0.50, 0.05]:
    print(f"p = {p:.2f} -> loss = {-math.log(p):.3f}")
```
:::
