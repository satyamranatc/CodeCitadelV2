# Deep Inside LLMs — Every Core Term Explained
> Follow one sentence all the way through a Large Language Model: Tokenization & BPE, Embeddings & Latent Space, Positional Encoding (RoPE), Q/K/V Self-Attention, Multi-Head Attention, Residuals & LayerNorm, KV Cache, Logits/Temperature/Top-P, and the full Pre-training -> SFT -> RLHF lifecycle.
---
## Follow One Sentence Through an LLM
Imagine you type `"Explain recursion simply"` and press Enter. Behind the scenes, the model does not "understand English words" — it runs a relay race of pure linear algebra and probability. Let's trace **every single deep-down term** in the exact order your sentence hits it.

@art flow
{"items":[["1. Tokenizer (BPE)","Text -> integer IDs [1842, 49210, 4192]"],["2. Embeddings + RoPE","IDs -> dense vectors + word-order geometry"],["3. N × Transformer Blocks","Multi-Head Attention + Residual + Norm + MLP"],["4. KV Cache","Reuses past Keys & Values so each new token is fast"],["5. Logits -> Sampling","Softmax + Temperature / Top-P picks next token"]]}
The exact internal journey of a prompt through a modern Decoder-only LLM.
@end

## 1. Tokenization, Vocabulary & BPE
A computer cannot multiply the string `"recursion"`. First, a **Tokenizer** splits text into **tokens** and maps each piece to an integer ID from a fixed **Vocabulary** (`50K`–`250K` entries).
- **BPE (Byte Pair Encoding)** builds that vocabulary by starting with individual characters and repeatedly merging the most frequent adjacent pairs (`"t"+"h" -> "th"`, `"th"+"e" -> "the"`).
- Common words (`" code"`) become `1` token; rare words (`"electroencephalogram"`) split into familiar chunks so the model never crashes on unseen words.
- **Why it matters:** Context limits, speed, and API pricing are all measured in **tokens** (`1 token ≈ 4 English characters ≈ 0.75 words`).

```run
# Miniature BPE intuition: count the most frequent adjacent character pair
word = list("low lower lowest")
pairs = {}
for a, b in zip(word, word[1:]):
    if a != " " and b != " ":
        pairs[(a, b)] = pairs.get((a, b), 0) + 1

top_pair, freq = max(pairs.items(), key=lambda x: x[1])
print(f"Most frequent pair to merge first: {top_pair} (appears {freq} times)")
```

## 2. Embeddings & Latent Space
Next, each token ID looks up its row in a giant **Embedding Matrix** (for example, `100,000 rows × 4,096 columns`). That row of `4,096` numbers is the token's **Embedding** — a coordinate in a high-dimensional **Latent Space** where geometry equals meaning:
- Synonyms (`"fast"`, `"quick"`) sit near each other.
- Directions encode relationships (`king - man + woman ≈ queen`).
- **Cosine Similarity** measures the angle between two vectors (`1.0` = same meaning, `0.0` = unrelated).

## 3. Positional Encoding & RoPE
Because Self-Attention looks at all tokens at once, without position info `"Dog bites man"` and `"Man bites dog"` would look identical!
- Early Transformers added sine/cosine waves (**Sinusoidal Positional Encoding**) to each token embedding.
- Modern LLMs (Llama, Gemini, Qwen, DeepSeek) use **RoPE (Rotary Positional Embedding)**, which rotates each token's `Q` and `K` vectors by an angle proportional to its position so attention naturally measures **relative distance** between words.

## 4. Self-Attention (`Q`, `K`, `V`) & Multi-Head Attention
Imagine reading the sentence: *"The trophy didn’t fit in the suitcase because **it** was too big."*
Your brain immediately knows **"it"** means the **trophy**, not the suitcase. How does an LLM figure that out? Through **Self-Attention** — every word asks every other word *"Are you relevant to me?"* and draws a stronger spotlight on the ones that matter:

@art attention
{}
Self-Attention lets “it” look straight back at “trophy” in one step instead of guessing from memory.
@end

Inside every Transformer block, each token plays a simple library game using three tags:
- **Query (`Q`)** — *"What am I looking for right now?"* (like your search question)
- **Key (`K`)** — *"What topic do I represent?"* (like the label on each book spine)
- **Value (`V`)** — *"Here is the actual meaning I hand over if you pick me."* (the book's pages)

The **Scaled Dot-Product Attention** formula is `softmax((Q · K^T) / sqrt(d_k)) · V`:
1. `Q · K^T` scores how relevant every token is to every other token.
2. Dividing by `sqrt(d_k)` prevents giant dot products from pushing Softmax into flat, zero-gradient extremes.
3. **Causal Masking** sets future token scores to `-infinity` in Decoder LLMs so token 4 can only look at tokens `1..4`, never peeking ahead at token 5.
4. **Multi-Head Attention** runs 8 to 128 independent attention heads in parallel — one head tracks pronouns, another tracks syntax, another tracks code indentation — then merges their insights.

```run
import math

def dot(a, b): return sum(x * y for x, y in zip(a, b))
def softmax(xs):
    m = max(xs)
    exps = [math.exp(x - m) for x in xs]
    s = sum(exps)
    return [round(e / s, 3) for e in exps]

# Causal self-attention: token 2 ("it") can see tokens 0, 1, 2 (future tokens masked)
q_it = [0.9, 0.2]
keys = [[0.95, 0.1], [0.1, 0.9], [0.4, 0.4]]   # ["trophy", "suitcase", "it"]
scale = math.sqrt(len(q_it))

scores = [dot(q_it, k) / scale for k in keys]
print("Attention weights of 'it' over ['trophy', 'suitcase', 'it']:", softmax(scores))
```

## 5. Residual Connections, LayerNorm, MLP & KV Cache
After Multi-Head Attention, four engineering mechanisms make 100-layer LLMs actually train and run fast:
- **Residual (Skip) Connection (`x + SubLayer(x)`)** — Adds the block's input directly to its output so gradients flow cleanly through 100 layers without vanishing.
- **LayerNorm / RMSNorm** — Keeps vector numbers nicely scaled inside every layer so activations never explode.
- **Feed-Forward MLP (SwiGLU)** — Two-thirds of an LLM's parameters live here! While Attention *moves information between tokens*, the MLP *processes and recalls stored facts* per token.
- **KV Cache** — During text generation, previous tokens' `Key` and `Value` vectors never change. Caching them in GPU VRAM avoids recomputing the whole prompt on every single new word — turning generation from `O(n^2)` per token into `O(n)`!

## 6. Logits, Softmax, Temperature, Top-K & Top-P
At the very end of the final Transformer layer, the **LM Head** outputs one raw score (**Logit**) for every word in the entire vocabulary. **Softmax** converts logits into probabilities, and **Decoding Parameters** control how the next word is picked:

| Decoding Term | Plain-English meaning | Practical setting |
|---|---|---|
| **Logits** | Raw unnormalized scores before Softmax | Internal model output |
| **Greedy Decoding** | Always pick the single highest-probability token (`temp = 0`) | Code, math, JSON extraction |
| **Temperature (`T`)** | Divides logits by `T` before Softmax: low `T` = sharp/safe, high `T` = flat/creative | `0.0–0.2` factual, `0.7` writing |
| **Top-K** | Restrict sampling to only the `K` most likely tokens (e.g. `K = 40`) | Blocks absurd rare-word picks |
| **Top-P (Nucleus Sampling)** | Keep only the smallest set of top tokens whose probabilities sum to `P` (e.g. `0.9`) | Adapts dynamically to certainty |

```run
import math

def decode_probs(logits, temp=1.0):
    scaled = [z / temp for z in logits]
    m = max(scaled)
    exps = [math.exp(z - m) for z in scaled]
    s = sum(exps)
    return [round(e / s, 3) for e in exps]

words  = ["Python", "Java", "Rust", "Banana"]
logits = [4.0, 2.5, 1.5, -1.0]
for t in [0.2, 1.0, 2.0]:
    print(f"T={t}:", dict(zip(words, decode_probs(logits, t))))
```

## 7. How an LLM Grows Up (From Raw Reader to Helpful Assistant)
An LLM does not start out helpful. It goes through three simple stages — just like a student going from reading textbooks to practising with a teacher:

@art flow
{"items":[["Stage 1 · Pre-training (Read the Library)","Reads trillions of words just guessing the next word. Result: smart raw brain, bad at chatting."],["Stage 2 · SFT (Learn to Follow Instructions)","Practises on thousands of clean Question -> Good Answer examples. Result: helpful assistant."],["Stage 3 · RLHF / DPO (Learn Good Judgement)","Humans rank better vs worse replies so the model becomes polite, honest, and safe."]]}
The 3-stage journey that turns raw internet text into an AI assistant.
@end

## 8. Deep-Down Training Terms Glossary
| Term | What it really means |
|---|---|
| **Parameters / Weights** | The billions of learned numbers (`8B`, `70B`, `671B`) storing everything the model knows |
| **Context Window** | Max tokens (input + output) the model can hold in working memory at once |
| **Pre-training** | Self-supervised next-token prediction over trillions of tokens -> produces a raw **Base Model** |
| **SFT (Supervised Fine-Tuning)** | Training on curated `(prompt, ideal answer)` examples so the model follows instructions |
| **RLHF / DPO** | Preference alignment on `(chosen vs rejected)` replies so the model is helpful, honest, and safe |
| **MoE (Mixture of Experts)** | Only activates a small subset of specialized MLP "experts" per token — huge knowledge, fast inference |
| **Hallucination** | Confidently generating a plausible-sounding but false statement because LLMs optimize token likelihood, not ground truth |

::: remember
**Attention** moves information *across* tokens; **MLP layers** store and transform knowledge *within* each token; **KV Cache** remembers past tokens so generation stays fast; and **Temperature / Top-P** control creativity at the final step.
:::

::: ask What is the KV Cache, and why does every LLM inference engine rely on it?
When generating word 101, words `1..100` already had their Key and Value vectors computed on earlier steps. Storing them in the **KV Cache** prevents recomputing the entire prompt from scratch for every single new token, making chat streaming dramatically faster.
:::

::: try Write a function `top_p_filter(items, p=0.9)` that takes sorted `(word, prob)` pairs and keeps only the smallest prefix whose cumulative probability reaches `p`.
```run
def top_p_filter(items, p=0.9):
    kept, total = [], 0.0
    for word, prob in items:
        kept.append((word, prob))
        total += prob
        if total >= p:
            break
    return kept

dist = [("Python", 0.62), ("Java", 0.24), ("C++", 0.09), ("Go", 0.03), ("Ruby", 0.02)]
print("Top-P (0.90) nucleus:", top_p_filter(dist, 0.90))
```
:::
