# Inside the Transformer
> Attention explained with one sentence, then queries, keys and values, many heads, the layers of a transformer, and where its knowledge is kept.
---
## The problem attention solves
Read this sentence: **“The trophy didn't fit in the suitcase because it was too big.”**

What was too big? You knew at once that “it” means the trophy. Now change one word: “because it was too **small**”. Suddenly “it” is the suitcase.

You didn't learn a grammar rule for that. You looked back at the other words and decided which ones mattered. **Attention** lets a model do the same.

@art arcs
{"words":["The","trophy","didn't","fit","in","suitcase","it","big"],"from":6,"links":[[1,62],[3,8],[5,17],[7,13]]}
An invented example. “it” listens mostly to “trophy”, a little to “suitcase”. The thicker the line, the more it listens.
@end

After this step, the list of numbers for “it” is no longer about any “it”. It carries some *trophy* inside.

## Query, key and value
How does a word know whom to listen to? Each word makes three new lists from its own.

@art keys
{}
One word, three roles. Every word asks, offers and gives at the same time.
@end

::: class
Walk into a library with a question in your head. That is the **query**. Every book has a title on its spine. That is the **key**. You compare your question with the titles, take the books that match, and read what is inside. That is the **value**. You read most from the best match, and a little from the others.
:::

The steps, for one word:

@art flow
{"items":[["Compare","Multiply my query with every key. A big number means a good match."],["Calm it down","Divide by the square root of the list's length, so no number gets too large."],["Turn into shares","Softmax makes the scores add up to 100%."],["Mix","Take that share of each value and add them up."]]}
Four small steps. In a paper they are written as one line: softmax(QKᵀ / √d) V.
@end

Here it is with lists so short you can check them by hand:

```run
from math import exp, sqrt

words = ["trophy", "suitcase", "it"]
key   = {"trophy": [2.0, 0.2], "suitcase": [0.9, 1.0], "it": [0.3, 0.3]}
value = {"trophy": [10, 0],    "suitcase": [0, 10],    "it": [1, 1]}
query_of_it = [2.0, 0.1]

scores = [sum(q * k for q, k in zip(query_of_it, key[w])) / sqrt(2) for w in words]
total = sum(exp(s) for s in scores)
shares = [exp(s) / total for s in scores]
for w, s in zip(words, shares):
    print(f"it listens to {w:<9} {s:.0%}")

new_it = [sum(s * value[w][i] for w, s in zip(words, shares)) for i in range(2)]
print("new meaning of 'it':", [round(x, 1) for x in new_it])
```

The new list is much nearer to trophy `[10, 0]` than to suitcase `[0, 10]`. “It” has found out what it is.

Who decides what makes a good query or key? Training does. The three tables that make them start as random numbers and are improved millions of times.

## No looking ahead
While writing, a model can't look at words that aren't there yet. So during training the future is covered too. This is the **causal mask**.

@art heat
{"side":"reads","cols":["The","tea","is","hot"],"rows":["The","tea","is","hot"],"cells":[[1,null,null,null],[0.35,0.65,null,null],[0.1,0.6,0.3,null],[0.05,0.55,0.15,0.25]]}
Invented shares. Each row adds up to 1. “tea” may look at “The” and at itself, but not at “is” or “hot”.
@end

It is like covering the next line of a poem with your hand while you learn it. Without the hand you would only be reading.

## Many heads
One look is not enough. In “Asha gave her brother the book he wanted”, you want to know who *gave*, who *he* is, and what was *wanted*. So attention runs many times side by side. Each copy is a **head**, and each can learn to notice something else.

@art hub
{"middle":"one word","items":[["Head 1","who did it?"],["Head 2","which noun?"],["Head 3","the word before"],["Head 4","same topic"],["Head 5","open bracket"],["Head 6","no clear job"]]}
Researchers have found heads like these. Nobody assigns the jobs, and many heads do something no one can name.
@end

The results of all heads are joined and mixed into one list again.

## One block, repeated many times
Attention lets words *share*. After that each word needs a moment to *think* about what it heard. A small neural network, the **feed-forward network** or MLP, does that, for every word separately.

The two together make a **block**.

@art tower
{"times":"32 times"}
Read it from the bottom up. The gold lines are skip connections: the old value walks around each room and is added back.
@end

Two small parts make deep towers possible:

- **Skip connections.** Each room only adds a correction, so nothing is lost if a room does little. In training, the signal can travel back down the same way.
- **Normalisation**, the “tidy” step. It keeps the numbers in a steady range, so block 30 doesn't receive something huge.

Small models have about a dozen blocks, and large ones around a hundred. Early blocks tend to deal with spelling and grammar, later ones with meaning and the answer. The border is blurry.

## Where the knowledge is kept
A model is a large file of numbers, called **parameters** or **weights**. There is no list of facts inside. “Paris is the capital of France” is spread over many numbers, and much of it seems to sit in the feed-forward networks.

@art bars
{"items":[["Gemma 3, 1B",1,"1 billion"],["Qwen 3, 8B",8.2,"8.2 billion"],["Llama 3.3, 70B",70,"70 billion"],["gpt-oss-120b",117,"117 billion"]]}
Parameters of some open models. The makers of closed models usually don't publish theirs.
@end

That is why you can't simply open a model and correct one fact. It is like trying to remove one memory from a brain with tweezers. Giving it the right page, as in RAG, is far easier.

### Not every part works every time
Many big models are a **mixture of experts**. A small router sends each token to a few expert networks, and the rest sleep.

@art graph
{"nodes":["A token arrives","Router","Expert 1","Expert 2: asleep","Expert 3","Joined again"],"links":[[0,1,""],[1,2,"70%"],[1,3,""],[1,4,"30%"],[2,5,""],[4,5,""]]}
gpt-oss-120b has 117 billion parameters but uses about 5 billion for each token. So it knows like a big model and runs like a smaller one.
@end

## Why long texts cost so much
If every word looks at every word, the work grows with the square of the length.

```run
for n in [1_000, 10_000, 100_000]:
    print(f"{n:>7,} tokens -> {n * n:>14,} pairs to compare")
```

Ten times the text is a hundred times the pairs. Real systems use clever shortcuts, but the lesson stays: a long prompt is slower and dearer, so don't paste a whole book to ask about one page.

::: remember
Attention: words share news. Feed-forward: each word thinks about it. One block is both, and a model is the same block many times over.
:::

### A "stupid" question: do I have to understand this to use it?
No. But if you know that each word looks at all the others, you'll understand why long texts cost more, and why your most important sentence shouldn't be buried in the middle.

## Check yourself
::: ask Explain query, key and value to someone who has never coded.
The query is what a word is looking for. The key is what each word has to offer. The value is what it hands over when the two match. Better matches hand over more.
:::
::: ask Why is there a mask during training?
The model learns by guessing the next word. If it could see that word, there would be nothing to learn. The mask hides everything to the right.
:::
::: ask What would happen without the feed-forward network?
Words could only mix what is already there. The network after attention gives each word room to work something new out of it, and much of what the model knows seems to be stored there.
:::
::: try In the attention code, change `query_of_it` to `[0.1, 2.0]` and run it.
Now “it” listens mostly to the suitcase. The same words, another question, another meaning. That is what “too small” does to the sentence.
:::
