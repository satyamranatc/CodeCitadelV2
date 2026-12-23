# Memory: RNN and LSTM
> Reading word by word with a small memory. How recurrent networks work, why they forget, how the LSTM holds on, and why the world moved on.
---
## You don't start fresh at every word
"I grew up in Punjab. So at home we speak ..." You know how it goes on. While reading, you kept the important thing in mind.

The networks so far have no memory. They want all their inputs at once, always the same number of them. But sentences are short or long, and so are songs, heartbeats and share prices.

A **recurrent neural network**, RNN, reads one piece at a time and keeps a **memory**: a list of numbers. At every step: old memory + new word → new memory.

@art unroll
{"words":["the","food","was","lovely"],"memory":["start","a meal","past","happy"],"out":"good review"}
It looks like four networks, but it's one, used four times with the same weights. The memory is handed on.
@end

```run
import numpy as np
rng = np.random.default_rng(0)
W_in, W_mem = rng.normal(0, 1, (3, 4)), rng.normal(0, 0.5, (4, 4))
words = {"good": [1, 0, 0], "not": [0, 1, 0], "bad": [0, 0, 1]}

def read(sentence):
    memory = np.zeros(4)
    for w in sentence.split():
        memory = np.tanh(np.array(words[w]) @ W_in + memory @ W_mem)     # the whole RNN
    return memory.round(2)
print("not good:", read("not good"))
print("good not:", read("good not"))
```

Two different memories. For the first time, the **order** counts.

## Shapes of the job
| In → out | Example |
|---|---|
| many → one | a review → good or bad |
| one → many | a photo → a sentence about it |
| many → many, same length | each word → noun, verb, name |
| many → many, other length | Hindi → English |

## Why it forgets
"The **keys** that my uncle from Ujjain left last week on the table next to the old radio ... **are** gone." Is it *is* or *are*? The answer lies twenty words back.

At every step the memory is multiplied and bent. After twenty steps little is left of the first word. And in training the blame fades in the same way on its way back. It's the vanishing gradient from chapter 28, only now along the sentence.

```run
import numpy as np
rng = np.random.default_rng(3)
W = rng.normal(0, 1, (16, 16)); W *= 0.9 / np.abs(np.linalg.eigvals(W)).max()
a, b = rng.normal(size=16), rng.normal(size=16)         # two different first words
for step in range(1, 41):
    a, b = np.tanh(a @ W), np.tanh(b @ W)               # then exactly the same words
    if step in (1, 5, 10, 20, 40):
        print(f"after {step:>2} more words, the two memories differ by {np.linalg.norm(a - b):.3f}")
```

Two sentences with a different beginning. After forty words the memory can't tell them apart any more.

## LSTM: a notebook with three rules
Think of a student with a notebook. For each sentence the teacher says, the student decides:

1. **Forget gate**: what can I cross out?
2. **Input gate**: what is worth writing down?
3. **Output gate**: what do I need right now?

@art flow
{"items":[["Forget","A new topic begins. The old subject can go."],["Write","“Keys”: plural. Note it down."],["Read","Now comes the verb. Look it up: are."]],"back":"A small sigmoid decides each time, from 0 (nothing) to 1 (everything)"}
The notebook is called the cell state. Notes stay in it unchanged, until somebody crosses them out.
@end

That is an **LSTM**, long short-term memory, from 1997. The trick: the notebook isn't multiplied and bent at each step. Things are only added or crossed out. So the blame can travel back a long way without fading.

A **GRU** is a lighter version with two gates. It's quicker, and often just as good.

Let's check it. The task: remember the **first** number of a long line, and ignore all the others.

```run away
import torch
from torch import nn
def task(n, length):
    x = torch.randint(0, 2, (n, length, 1)).float()
    return x * 2 - 1, x[:, 0, 0].long()                     # the answer is the first number

class Reader(nn.Module):
    def __init__(self, kind):
        super().__init__(); self.rnn = kind(1, 32, batch_first=True); self.end = nn.Linear(32, 2)
    def forward(self, x): return self.end(self.rnn(x)[0][:, -1])

for length in (5, 40):
    for name, kind in (("RNN", nn.RNN), ("LSTM", nn.LSTM)):
        torch.manual_seed(0); m = Reader(kind); opt = torch.optim.Adam(m.parameters(), lr=0.005)
        if name == "LSTM": m.rnn.bias_hh_l0.data[32:64] = 2.0      # begin with "don't forget"
        for _ in range(500):
            x, y = task(128, length); loss = nn.functional.cross_entropy(m(x), y)
            opt.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1); opt.step()
        x, y = task(2000, length)
        print(f"{length:>2} steps, {name:<4} right {(m(x).argmax(1) == y).float().mean():.0%}")
```

50% is tossing a coin. With 5 steps both manage. With 40 the plain RNN is lost, and the LSTM still knows the first number.

## In PyTorch
```python
class Mood(nn.Module):
    def __init__(self, words, size=64, memory=128):
        super().__init__()
        self.embed = nn.Embedding(words, size)            # a place for each word
        self.lstm = nn.LSTM(size, memory, batch_first=True, bidirectional=True)
        self.end = nn.Linear(memory * 2, 2)
    def forward(self, ids):
        out, (h, c) = self.lstm(self.embed(ids))
        return self.end(torch.cat([h[-2], h[-1]], dim=1))
```

**Bidirectional** means reading once from the front and once from the back. Good for understanding a finished sentence, impossible for guessing the next word.

## Why the world moved on
Two problems stay, even with an LSTM.

- **It's slow.** Word 50 must wait for word 49. A graphics card with thousands of workers has nothing to do.
- **One memory for everything.** A long page has to fit into a list of fixed size.

So in 2014 somebody had an idea: let the model **look back** at all earlier words, instead of squeezing them into one memory. That was **attention**. Three years later a paper asked: if we can look back at everything, do we still need the recurrent part at all? The next chapter has the answer.

RNNs aren't dead. They are small, and they read a stream piece by piece. So you find them in sensors, in time series and on small devices.

::: remember
RNN: one memory, handed from step to step, and it fades. LSTM: a notebook with gates, so notes survive.
:::

### A "stupid" question: if transformers are better, why learn this?
Because then you'll understand *which problem* they solved. You'll have seen the forgetting with your own eyes. And small devices that listen to something continuously still use the idea.

## Check yourself
::: ask What does an RNN have that an ordinary network lacks?
A memory. The result of one step goes into the next one, so order and earlier words count.
:::
::: ask What are the three gates of an LSTM?
Forget, input and output: cross out, write down, read.
:::
::: ask Why can't an RNN make good use of a graphics card?
Its steps must happen one after another. A graphics card is strong when many things can be done at the same time.
:::
::: try In the first program, read "good good good good bad" and "bad bad bad bad bad". Are the memories close? What does that tell you?
They're rather similar, since the last word counts most. The early words have already faded.
:::
