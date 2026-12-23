# PyTorch, Step by Step
> Tensors, automatic slopes, and the five lines that train any network. Then the same network in Keras, and how to choose between the two.
---
## You have earned it
You wrote forward, backward and step by hand. **PyTorch** keeps the first and does the other two for you. You say what the network looks like, and it works out every slope.

PyTorch is what most researchers and most companies use for new work. Install it with `pip install torch`, or open a free **Google Colab** notebook in the browser, where it's already there, together with a graphics card.

## Tensors: NumPy with two extras
A **tensor** is an array. It can do two things more: live on a graphics card, and remember how it was made.

```run away
import torch
a = torch.tensor([[1.0, 2.0], [3.0, 4.0]])
print(a.shape, a.dtype)
print(a @ torch.tensor([10.0, 1.0]))
print(a.mean(dim=0))                       # dim is the axis of NumPy
gpu = "cuda" if torch.cuda.is_available() else "mps" if torch.backends.mps.is_available() else "cpu"
b = a.to(gpu)                              # move it to the graphics card, if there is one
print("the sums stay the same:", torch.equal(b.cpu(), a))
```

A graphics card has thousands of small workers that all do the same sum at once. That suits a network perfectly.

## Automatic slopes
Remember chapter 28? x = 2, w1 = 1.5, w2 = 2, target 10. We worked out −32 and −24 by hand.

```run away
import torch
w1 = torch.tensor(1.5, requires_grad=True)     # "keep an eye on this one"
w2 = torch.tensor(2.0, requires_grad=True)
loss = (w2 * (w1 * 2) - 10) ** 2
loss.backward()                                # the whole way back
print(w1.grad, w2.grad)
```

The same numbers. While you calculate, PyTorch draws a map of what came from what. `backward()` walks the map in the other direction.

## Build, then train
A network is a class. `__init__` says which layers there are, and `forward` says how the data flows through them. And then there are the **five lines** that you will write for the rest of your life.

```run away
import torch
from torch import nn
from sklearn.datasets import load_digits
from sklearn.model_selection import train_test_split
torch.manual_seed(0)

X, y = load_digits(return_X_y=True)                              # 1,797 handwritten digits, 8 x 8
a, b, ya, yb = train_test_split(X / 16, y, test_size=0.2, random_state=0, stratify=y)
a, b = torch.tensor(a, dtype=torch.float32), torch.tensor(b, dtype=torch.float32)
ya, yb = torch.tensor(ya), torch.tensor(yb)

class Net(nn.Module):
    def __init__(self):
        super().__init__()
        self.layers = nn.Sequential(nn.Linear(64, 64), nn.ReLU(), nn.Dropout(0.2), nn.Linear(64, 10))
    def forward(self, x):
        return self.layers(x)

model, loss_fn = Net(), nn.CrossEntropyLoss()
opt = torch.optim.Adam(model.parameters(), lr=0.003)
data = torch.utils.data.DataLoader(list(zip(a, ya)), batch_size=64, shuffle=True)

for epoch in range(1, 31):
    model.train()
    for xb, yb_ in data:
        pred = model(xb)              # 1 forward
        loss = loss_fn(pred, yb_)     # 2 how wrong?
        opt.zero_grad()               # 3 forget the old slopes
        loss.backward()               # 4 backward
        opt.step()                    # 5 one step
    if epoch in (1, 5, 30):
        model.eval()
        with torch.no_grad():
            right = (model(b).argmax(dim=1) == yb).float().mean()
        print(f"epoch {epoch:>2}: loss {loss.item():.3f}, right on new digits {right:.1%}")
print("weights:", sum(p.numel() for p in model.parameters()))
```

@art graph
{"nodes":["A batch","model(x): guess","loss: how wrong","zero_grad: forget","backward: blame","step: improve"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""],[4,5,""],[5,0,"next batch"]]}
Say it aloud like a poem: guess, compare, forget, blame, improve.
@end

### Three things that trip everyone
- **No softmax at the end.** `CrossEntropyLoss` does it inside. Doing it twice makes learning slow.
- **`zero_grad()`**. PyTorch *adds* new slopes to the old ones. Forget this line, and the model takes steps based on the past.
- **`train()` and `eval()`**. Dropout and batch norm behave differently while learning and while answering.

::: mistake
`expected m1 and m2 to have the same dtype` or `mat1 and mat2 shapes cannot be multiplied`. Print `x.shape` and `x.dtype` before the line that fails. Inputs must be `float32`, labels must be whole numbers, and the first number of a `Linear` must fit the columns of your data.
:::

## Saving
```python
torch.save(model.state_dict(), "digits.pt")        # only the weights
model = Net(); model.load_state_dict(torch.load("digits.pt")); model.eval()
```

The file holds numbers, not the class. So keep the code of `Net` together with it.

## The same in Keras
**TensorFlow** comes from Google. Its friendly front is **Keras**, which hides the training loop. Since Keras 3 the same code can run on PyTorch too.

```python
import keras
model = keras.Sequential([
    keras.layers.Input((64,)),
    keras.layers.Dense(64, activation="relu"),
    keras.layers.Dropout(0.2),
    keras.layers.Dense(10, activation="softmax"),
])
model.compile(optimizer="adam", loss="sparse_categorical_crossentropy", metrics=["accuracy"])
model.fit(X_train, y_train, epochs=30, batch_size=64, validation_split=0.1)
```

@art compare
{"left":{"title":"Keras and TensorFlow","sub":"You describe, it trains","points":["Very short code","Easy to put on phones","Less to see when something goes wrong"]},"right":{"title":"PyTorch","sub":"You write the loop","points":["Feels like normal Python, so print works anywhere","Nearly all new research and Hugging Face models","A few more lines"]}}
Learn PyTorch properly, and be able to read Keras. Then both worlds are open to you.
@end

::: remember
pred, loss, zero_grad, backward, step. Everything else is decoration.
:::

### A "stupid" question: why must I set the slopes to zero each time?
PyTorch adds the new ones to the old ones, on purpose, because some people need it. If you forget, you're walking down the hill with yesterday's directions in your pocket as well.

## Check yourself
::: ask What does `loss.backward()` do, and what does `opt.step()` do?
`backward` works out the slope for every weight. `step` uses these slopes to change the weights.
:::
::: ask You forgot `opt.zero_grad()`. What happens?
Slopes from all the earlier batches pile up, so the steps get too large and point the wrong way.
:::
::: ask Why `with torch.no_grad()` while testing?
You don't need slopes then. PyTorch doesn't draw the map, which saves memory and time.
:::
::: try Open the digits program in Colab. Add a second hidden layer, then remove the dropout. Write down the result each time.
On such small pictures the differences are tiny, often less than between two different seeds. That is a lesson too: run it with three seeds before you believe in an improvement.
:::
