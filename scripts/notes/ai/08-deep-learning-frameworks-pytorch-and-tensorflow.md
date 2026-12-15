# Deep Learning Frameworks (PyTorch & TensorFlow)
> Building real neural networks with PyTorch tensors, GPU acceleration, `nn.Module`, `Dataset` and `DataLoader` pipelines, and clean training/validation loops.
---
## PyTorch Tensors & CUDA GPU Acceleration
**PyTorch** is the dominant framework in AI research and modern LLM/GenAI engineering (with TensorFlow/Keras also widely used in legacy enterprise and mobile deployments). At its core is the **Tensor** — like a NumPy array, with two superpowers:
1. It runs on **GPUs (CUDA / Apple MPS)** for 10x–100x faster matrix math.
2. It tracks operations automatically with **Autograd** so `loss.backward()` computes every gradient for you.

```python
import torch

device = "cuda" if torch.cuda.is_available() else "cpu"

x = torch.tensor([[1.0, 2.0], [3.0, 4.0]], device=device)
w = torch.randn(2, 1, device=device, requires_grad=True)

y = (x @ w).sum()          # forward math tracked in a dynamic computation graph
y.backward()               # computes dy/dw automatically
print("Gradient w.grad:\n", w.grad)
```

::: remember
Always move **both** the model (`model.to(device)`) **and** every batch of inputs/labels (`xb.to(device)`) to the same device, otherwise PyTorch raises a device mismatch error.
:::

## PyTorch `nn.Module` Architecture
Every PyTorch network subclasses `nn.Module`. You define layers once inside `__init__` and describe the data flow inside `forward`:

```python
import torch.nn as nn

class ExamNet(nn.Module):
    def __init__(self, in_features: int, num_classes: int):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(in_features, 64),
            nn.BatchNorm1d(64),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(64, 32),
            nn.ReLU(),
            nn.Linear(32, num_classes),   # raw logits (CrossEntropyLoss applies Softmax)
        )

    def forward(self, x):
        return self.net(x)
```

Notice two production best practices in that small class:
- **Do not put `Softmax` at the end** when using `nn.CrossEntropyLoss` — PyTorch computes log-softmax internally with higher numerical precision.
- **`Dropout` and `BatchNorm`** behave differently during training vs evaluation, which is why calling `model.train()` and `model.eval()` matters.

## `Dataset` & `DataLoader` Pipelines
Real datasets don't fit into RAM all at once. PyTorch separates *how one item is fetched* (`Dataset`) from *how batches are shuffled and loaded in parallel* (`DataLoader`):

```python
from torch.utils.data import Dataset, DataLoader

class TabularDataset(Dataset):
    def __init__(self, X, y):
        self.X = torch.tensor(X, dtype=torch.float32)
        self.y = torch.tensor(y, dtype=torch.long)

    def __len__(self):
        return len(self.y)

    def __getitem__(self, idx):
        return self.X[idx], self.y[idx]

train_loader = DataLoader(TabularDataset(X_train, y_train), batch_size=32, shuffle=True)
val_loader   = DataLoader(TabularDataset(X_val, y_val), batch_size=64, shuffle=False)
```

Here is a runnable simulation of mini-batch shuffling and batch iteration so you can see exactly what `DataLoader` produces each epoch:

```run
import random

data = list(range(1, 11))
random.seed(42)
random.shuffle(data)

batch_size = 3
for step, start in enumerate(range(0, len(data), batch_size), 1):
    print(f"Batch {step}: {data[start:start + batch_size]}")
```

## Training Loops & Validation Metrics
Every PyTorch training loop follows the exact same 5-line rhythm per batch:

@art flow
{"items":[["1. optimizer.zero_grad()","Clear old gradients from the previous batch"],["2. preds = model(xb)","Run the forward pass"],["3. loss = criterion(preds, yb)","Measure prediction error"],["4. loss.backward()","Compute gradients via backprop"],["5. optimizer.step()","Update all model weights"]]}
The canonical five-step PyTorch training rhythm.
@end

```python
optimizer = torch.optim.AdamW(model.parameters(), lr=1e-3, weight_decay=1e-2)
criterion = nn.CrossEntropyLoss()

for epoch in range(1, 11):
    model.train()
    for xb, yb in train_loader:
        xb, yb = xb.to(device), yb.to(device)
        optimizer.zero_grad()
        loss = criterion(model(xb), yb)
        loss.backward()
        optimizer.step()

    model.eval()
    correct = total = 0
    with torch.no_grad():                 # disables gradient tracking -> faster & less RAM
        for xb, yb in val_loader:
            preds = model(xb.to(device)).argmax(dim=1)
            correct += (preds == yb.to(device)).sum().item()
            total += len(yb)
    print(f"Epoch {epoch:2d} | Val Accuracy: {correct / total:.2%}")
```

::: mistake
Forgetting `optimizer.zero_grad()` inside the training loop. PyTorch **accumulates** (adds) gradients by default, so forgetting to zero them mixes old and new gradients and derails training.
:::

::: ask What are the two things you must remember to do during validation in PyTorch?
Call **`model.eval()`** (so Dropout turns off and BatchNorm uses running averages) and wrap the loop in **`with torch.no_grad():`** (so PyTorch skips building the gradient graph, saving memory and speed).
:::

::: try Write a tiny helper `batches(items, size)` that yields slices of `items` of length `size` and test it on `list(range(7))` with `size = 3`.
```run
def batches(items, size):
    for i in range(0, len(items), size):
        yield items[i:i + size]

print(list(batches(list(range(7)), 3)))
```
:::
