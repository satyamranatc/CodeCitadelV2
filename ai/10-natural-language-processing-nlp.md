# Natural Language Processing (NLP)
> Turning raw human text into numbers: tokenization, text preprocessing, TF-IDF and Word2Vec embeddings, RNNs, LSTMs, and Sequence-to-Sequence architectures.
---
## Text Preprocessing (Tokenization, Stemming, Lemmatization)
Computers cannot multiply words directly. Classic NLP pipelines clean text and break it into **tokens** before converting tokens into numbers:
- **Tokenization** — Splitting text into pieces: words (`["learn", "python"]`), characters, or **subwords** (like BPE used in modern LLMs, which splits `"unbelievable"` into `["un", "believ", "able"]` so no word is ever completely unknown).
- **Stop words** — High-frequency filler words (`the`, `is`, `at`) sometimes removed for classic search/TF-IDF, though modern Transformers keep them because words like `"not"` flip the entire meaning!
- **Stemming vs Lemmatization** — **Stemming** crudely chops word endings (`"studies"` -> `"studi"`). **Lemmatization** uses a dictionary and grammar to return the real base word (`"studies"` -> `"study"`, `"better"` -> `"good"`).

```run
import re

text = "Students are learning Python, building projects, and solving problems!"
stop = {"are", "and", "the", "is", "a"}
tokens = [w for w in re.findall(r"[a-z]+", text.lower()) if w not in stop]
print("Cleaned tokens:", tokens)
```

## Vector Representation (TF-IDF, Word2Vec, GloVe)
Once text is tokenized, how do we turn words or documents into numeric vectors?

| Representation | How it works | Strength | Limitation |
|---|---|---|---|
| **Bag of Words (BoW)** | Counts how many times each vocabulary word appears | Simple, fast baseline | Treats `"the"` as equally important as `"backpropagation"` |
| **TF-IDF** | Boosts words frequent in *this* doc (TF) but rare across *all* docs (IDF) | Strong for search, keyword ranking, classic classifiers | Sparse vectors; no sense of synonyms (`"car"` vs `"automobile"`) |
| **Word2Vec / GloVe** | Dense vectors (e.g. 300 dims) where words used in similar contexts sit close together | Captures semantic geometry (`king - man + woman ≈ queen`) | Static: `"bank"` gets one single vector for river bank and money bank |

Let's compute **TF-IDF** and **Cosine Similarity** between two short documents from scratch:

```run
import math
from collections import Counter

docs = [
    "python machine learning models",
    "python web apps with html css",
    "machine learning and neural models",
]
tokenized = [d.split() for d in docs]
vocab = sorted({w for d in tokenized for w in d})
N = len(docs)

def tfidf(doc):
    counts = Counter(doc)
    return [
        (counts[w] / len(doc)) * math.log((N + 1) / (1 + sum(w in d for d in tokenized)))
        for w in vocab
    ]

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    na, nb = math.sqrt(sum(x * x for x in a)), math.sqrt(sum(y * y for y in b))
    return dot / (na * nb)

vecs = [tfidf(d) for d in tokenized]
print("Sim(doc0 ML, doc1 Web):", round(cosine(vecs[0], vecs[1]), 3))
print("Sim(doc0 ML, doc2 ML) :", round(cosine(vecs[0], vecs[2]), 3))
```

## Recurrent Neural Networks (RNN) & LSTM Architectures
Unlike tabular rows, language is **sequential** — `"dog bites man"` and `"man bites dog"` contain the exact same words in a different order.

- **RNN** reads one token at a time while carrying forward a **hidden state** (`h_t`) that summarizes everything seen so far.
- **The Vanishing Gradient problem in RNNs** — Over long sentences (30+ words), gradients shrink exponentially during backpropagation through time, so a plain RNN forgets the start of a paragraph.
- **LSTM (Long Short-Term Memory)** adds a protected **cell state** ("conveyor belt") controlled by three learned gates:
  1. **Forget gate** — What old information to discard.
  2. **Input gate** — What new information to store.
  3. **Output gate** — What to pass to the next step.
- **GRU** is a streamlined cousin of LSTM with 2 gates instead of 3, often achieving similar accuracy with fewer parameters.

## Sequence-to-Sequence Models
Many real NLP tasks map one variable-length sequence to another: English -> Hindi translation, long article -> short summary, question -> answer.

@art flow
{"items":[["Input sequence","e.g. English sentence tokens"],["Encoder RNN/LSTM","Compresses input into a context vector"],["Attention / Decoder","Generates output tokens one word at a time"],["Output sequence","e.g. Translated Hindi sentence"]]}
Sequence-to-Sequence architecture with Encoder and Decoder.
@end

Squeezing an entire 100-word paragraph into one fixed-size context vector created an information bottleneck. Adding **Attention** — letting the decoder look back at *every* encoder word directly — solved that bottleneck and directly led to the **Transformer** revolution.

::: mistake
Stripping punctuation and stop words when feeding text into a modern Transformer (BERT/GPT). Pretrained language models rely on grammar, casing, and words like `"not"` or `"but"` — pass them raw, clean text instead.
:::

::: ask Why does Cosine Similarity work better than Euclidean distance for comparing text vectors?
A 200-word article and a 2,000-word article on the exact same topic have very different vector lengths (magnitudes), so Euclidean distance calls them far apart. **Cosine Similarity** measures only the **angle** between vectors, capturing topic similarity regardless of document length.
:::

::: try Compute the Cosine Similarity between vectors `[1, 2, 3]` and `[2, 4, 6]` (same direction, twice the length).
```run
import math

def cosine(a, b):
    return sum(x*y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))

print("Cosine similarity:", round(cosine([1, 2, 3], [2, 4, 6]), 4))
```
:::
