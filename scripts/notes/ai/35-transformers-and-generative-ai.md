# Attention and Transformers
> The idea behind ChatGPT. Every word looks at every other word and decides who matters. Built by hand in NumPy, then put together into a transformer.
---
## Who are you talking about?
"The trophy didn't fit into the suitcase because **it** was too big." What was too big? The trophy, of course. And now: "... because **it** was too small." Suddenly it's the suitcase.

You looked back at the sentence and picked the word that helps. You didn't read it into a fading memory. You **looked**. That is **attention**.

@art arcs
{"words":["The","trophy","didn't","fit","because","it","was","big"],"from":5,"links":[[1,62],[3,12],[7,17],[2,9]]}
The word “it” asks the others, and listens most to the trophy. The shares are drawn by hand to show the idea.
@end

## A room full of people
Imagine a party. You are looking for somebody who knows about bikes.

- You have a **question** in mind: who knows about bikes? That's the **query**.
- Everybody wears a **badge**: "cook", "mechanic", "teacher". That's the **key**.
- If badge and question fit, you go there and listen to what the person **says**. That's the **value**.

You listen to the mechanic for a long time, to the teacher a little, to the cook not at all. At the end you have a mix of what you heard.

Each word in a sentence does exactly this, with all the others, at the same time. Each one has a query, a key and a value, which are three lists of numbers made from its embedding by three tables of weights. The network learns those tables.

## By hand
The whole formula is four steps:

1. Compare my query with every key, using the dot product. High means: fits well.
2. Divide by the root of the length, so that the numbers stay calm.
3. Softmax, so the shares add up to 1.
4. Mix the values with these shares.

```run
import numpy as np
np.set_printoptions(precision=2, suppress=True)
words = ["trophy", "suitcase", "it"]
Q = np.array([[0.1, 0.2], [0.3, 0.1], [2.5, 0.2]])      # what I'm looking for
K = np.array([[2.4, 0.1], [0.4, 1.0], [0.2, 0.3]])      # what I have on my badge
V = np.array([[1.0, 0.0], [0.0, 1.0], [0.1, 0.1]])      # what I say

score = Q @ K.T / np.sqrt(2)
share = np.exp(score) / np.exp(score).sum(axis=1, keepdims=True)
new = share @ V
for w, s in zip(words, share):
    print(f"{w:<9} listens to", dict(zip(words, s.round(2).tolist())))
print("the new 'it':", new[2])
```

"It" now contains nearly everything that "trophy" had to say. The word has understood what it stands for.

This is the whole formula from the famous paper, and you can read it now:

`attention(Q, K, V) = softmax(Q Kᵀ / √d) V`

## Many eyes
One look isn't enough. One question could be "who does it?", another "when?", another "which word does this adjective belong to?". So a transformer has several attentions side by side, each with its own tables. That's **multi-head attention**. At the end all of them are put together.

## Two repairs
**Where am I?** Attention sees a set of words, not a row. "Dog bites man" and "man bites dog" would be the same. So we mix the place into each word's numbers: the **positional encoding**.

**Don't peek.** A model that learns to guess the next word must not see it. So in writing models each word may only look back. This is a **mask**.

@art heat
{"cols":["The","tea","is","hot"],"rows":["The","tea","is","hot"],"cells":[[1,null,null,null],[0.3,0.7,null,null],[0.1,0.6,0.3,null],[0.05,0.55,0.1,0.3]]}
Each row is one word and whom it listens to. The empty half is the future, and it's locked.
@end

## One block, many times
A transformer block has two parts. In **attention** the words talk to each other. In a small **network** each word thinks for itself about what it heard. Around both runs a shortcut, as in ResNet, and layer normalisation keeps the numbers calm.

@art tower
{"times":"12 to 100 times"}
Put this block on top of itself again and again. That's GPT.
@end

Why did this win? All words are handled **at the same time**, so graphics cards are fully busy. And word 1,000 is only one look away from word 1. The price is that everybody looks at everybody, so twice the text means four times the work.

## A tiny one that really learns
Enough talk. This small transformer reads three short sentences again and again, and learns which letter comes next.

```run away
import torch
from torch import nn
torch.manual_seed(0)
text = "chai garam hai. samosa garam hai. paani thanda hai. " * 30
letters = sorted(set(text)); ids = torch.tensor([letters.index(c) for c in text])
size, look_back = 32, 16

class Tiny(nn.Module):
    def __init__(self):
        super().__init__()
        self.letter, self.place = nn.Embedding(len(letters), size), nn.Embedding(look_back, size)
        block = nn.TransformerEncoderLayer(size, nhead=4, dim_feedforward=64, dropout=0, batch_first=True, norm_first=True)
        self.blocks = nn.TransformerEncoder(block, num_layers=2, enable_nested_tensor=False)
        self.end = nn.Linear(size, len(letters))
    def forward(self, x):
        n = x.shape[1]
        mask = nn.Transformer.generate_square_subsequent_mask(n)            # don't peek
        return self.end(self.blocks(self.letter(x) + self.place(torch.arange(n)), mask=mask, is_causal=True))

def write(m, start, n=40):
    x = [letters.index(c) for c in start]
    for _ in range(n):
        x.append(m(torch.tensor([x[-look_back:]]))[0, -1].argmax().item())
    return "".join(letters[i] for i in x)

m = Tiny(); opt = torch.optim.Adam(m.parameters(), lr=0.003)
print("before:", repr(write(m, "sam")))
for step in range(300):
    at = torch.randint(0, len(ids) - look_back - 1, (32,))
    x = torch.stack([ids[i:i + look_back] for i in at]); y = torch.stack([ids[i + 1:i + look_back + 1] for i in at])
    loss = nn.functional.cross_entropy(m(x).flatten(0, 1), y.flatten())
    opt.zero_grad(); loss.backward(); opt.step()
print("after: ", repr(write(m, "sam")))
```

At first nonsense, then sentences. ChatGPT is the same machine with the same training, only with trillions of words and billions of weights.

## Two families
@art compare
{"left":{"title":"BERT, 2018","sub":"The reader. Encoder","points":["Sees the whole sentence, both ways","Learns by filling in blanks","Search, sorting texts, finding names"]},"right":{"title":"GPT, 2018 until today","sub":"The writer. Decoder","points":["Sees only what came before","Learns by guessing what comes next","Chat, code, stories"]}}
T5 and translation models have both halves: one reads, the other writes.
@end

The same block also works for pictures, if you cut them into squares, and for sound and proteins.

::: mistake
"Attention shows why the model decided this way." The shares are interesting, but they aren't a reliable explanation. Much also happens in the small networks and the shortcuts.
:::

::: remember
Query asks, key answers, value speaks. Everybody looks at everybody at once. Attention, small network, repeat.
:::

### A "stupid" question: "attention"... is it really paying attention?
It calculates a weight for each word: how much does this one matter to me now? Nobody's sitting in there concentrating. It's a nice name for a table of percentages.

## Check yourself
::: ask What are query, key and value in your own words?
What I'm looking for, what I offer on my badge, and what I hand over if we fit.
:::
::: ask Why do transformers need a positional encoding?
Attention treats the words as a set. Without places, every order of the same words would give the same result.
:::
::: ask Why are they faster to train than an LSTM?
All words are handled at the same time. An LSTM must go one by one.
:::
::: try In the program by hand, change the query of "it" to `[0.2, 2.5]`. Whom does it listen to now?
Mostly to the suitcase, whose badge is strong in the second number. The query decides what counts as a fit.
:::
