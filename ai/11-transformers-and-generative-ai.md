# Transformers & Generative AI
> Understanding Self-Attention, Multi-Head Attention, Encoder vs Decoder Transformers (BERT vs GPT), and how Diffusion Models power modern Generative AI.
---
## Self-Attention & Multi-Head Attention
RNNs had to read text strictly left-to-right, one token at a time, which prevented parallel GPU training and blurred long-range memory. The 2017 paper *"Attention Is All You Need"* replaced recurrence entirely with **Self-Attention**.

In Self-Attention, every token creates three learned vectors:
- **Query (`Q`)** — What this token is looking for.
- **Key (`K`)** — What information this token advertises to others.
- **Value (`V`)** — The actual content this token passes along if attended to.

The attention score between two tokens is the scaled dot product `softmax((Q · K^T) / sqrt(d_k)) · V`. Dividing by `sqrt(d_k)` keeps dot products from growing too large and saturating softmax.

**Multi-Head Attention** runs several attention heads in parallel — one head can track subject-verb agreement, another resolves pronouns (`"it"` -> `"the trophy"`), and another captures nearby phrasing.

Let's run **Scaled Dot-Product Self-Attention** on 3 toy token vectors in pure Python:

```run
import math

def dot(a, b): return sum(x * y for x, y in zip(a, b))
def softmax(xs):
    m = max(xs)
    exps = [math.exp(x - m) for x in xs]
    s = sum(exps)
    return [e / s for e in exps]

# 3 tokens ("The", "cat", "slept") with 2-dim Q, K, V
Q = [[1.0, 0.0], [0.0, 1.0], [1.0, 1.0]]
K = [[1.0, 0.0], [0.0, 1.0], [0.8, 0.2]]
V = [[1.0, 2.0], [3.0, 4.0], [5.0, 6.0]]
scale = math.sqrt(len(Q[0]))

for i, q in enumerate(Q):
    weights = softmax([dot(q, k) / scale for k in K])
    out = [round(sum(w * v[d] for w, v in zip(weights, V)), 3) for d in range(2)]
    print(f"Token {i} attention weights: {[round(w, 2) for w in weights]} -> output {out}")
```

## Transformer Architecture (Encoder & Decoder)
A Transformer block combines four clean pieces:
1. **Positional Encoding** — Because attention looks at all tokens simultaneously, positional signals are added so the model knows word order.
2. **Multi-Head Self-Attention** — Lets every token exchange context with every other token.
3. **Feed-Forward Network (MLP)** — Processes each token's updated representation independently.
4. **Residual Connections + Layer Normalization** — Stabilizes gradients across dozens or hundreds of stacked layers.

@art flow
{"items":[["Token + Position Embeddings","Turn token IDs into vectors with position info"],["Multi-Head Self-Attention","Every token attends to relevant context tokens"],["Add & LayerNorm","Residual skip connection keeps gradients clean"],["Feed-Forward MLP + Norm","Non-linear per-token transformation"],["Output Head","Predict next token or class label"]]}
One Transformer layer — stacked 12 to 100+ times in modern models.
@end

## BERT for Understanding vs GPT for Generation
Modern Transformer models specialize into three architectural families:

| Family | Architecture | Attention visibility | Best suited for | Famous models |
|---|---|---|---|---|
| **Encoder-only** | Bidirectional self-attention | Every token sees **both left and right** | Classification, search embeddings, NER | BERT, RoBERTa, DeBERTa |
| **Decoder-only** | Causal (masked) self-attention | Each token sees only **previous tokens** | Chat, code generation, reasoning | GPT-4, Claude, Gemini, Llama |
| **Encoder-Decoder** | Full encoder + causal decoder | Encoder bidirectional, decoder causal | Translation, structured summarization | T5, BART |

**Causal masking** in Decoder models (like GPT) sets future attention scores to `-infinity` before softmax so the model cannot cheat by peeking at the next word during training.

## Generative AI Foundations & Diffusion Models
Generative AI spans two major paradigms:
- **Autoregressive LLMs** predict one token at a time (`P(next_token | all_previous_tokens)`). Controlled at inference by **temperature** (higher = more creative/random; `0` = deterministic) and **top-p (nucleus sampling)**.
- **Diffusion Models** (Stable Diffusion, Imagen, Midjourney) generate images by learning to **reverse noise**:
  1. During training, Gaussian noise is gradually added to a real photo until it becomes pure static, and a network learns to predict the noise added at each step.
  2. At generation time, the model starts from pure random noise + a text prompt embedding and denoises it step by step into a crisp image.

::: class
Think of a Diffusion Model like a sculptor who trained by watching thousands of statues slowly dissolve into sand. When you hand them a pile of random sand and say "a mountain at sunset", they play the process backward, removing a tiny bit of noise at each step until the image appears.
:::

::: ask Why do Decoder-only models like GPT use causal masking during training?
GPT is trained to predict the next token given only prior context. Without causal masking, token 5 could attend to token 6 during parallel training, letting the model trivially copy the answer instead of learning to predict it.
:::

::: try Write a function `sample_probs(logits, temp)` that applies temperature scaling `z / temp` before Softmax and compare `temp = 0.3` (sharp/focused) vs `temp = 2.0` (flat/creative) on `[2.0, 1.0, 0.5]`.
```run
import math

def softmax_temp(logits, temp):
    scaled = [x / temp for x in logits]
    m = max(scaled)
    exps = [math.exp(x - m) for x in scaled]
    s = sum(exps)
    return [round(e / s, 3) for e in exps]

print("temp=0.3 (focused) :", softmax_temp([2.0, 1.0, 0.5], 0.3))
print("temp=2.0 (creative):", softmax_temp([2.0, 1.0, 0.5], 2.0))
```
:::
