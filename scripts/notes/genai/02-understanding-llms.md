# Understanding LLMs – Large Language Models
> Inside an LLM: tokenization, embeddings, semantic similarity, self-attention, Transformer architecture, encoder vs decoder, context windows, parameters, training vs inference, and pre-training vs fine-tuning.
---
## What is an LLM & How Does It Work Internally?
At its core, an LLM is a giant next-token probability machine. Given a sequence of tokens (`"The capital of India is"`), it assigns a probability to every token in its vocabulary (`50,000` to `250,000` tokens), picks the next token (`" New"`), appends it to the prompt, and repeats until it outputs a stop token.

@art flow
{"items":[["1. Text input","User prompt string"],["2. Tokenizer","Splits text into integer token IDs"],["3. Embeddings + Positions","Maps each ID to a dense vector"],["4. Transformer Blocks","Self-attention + MLP layers build deep context"],["5. Output Head","Softmax probabilities -> pick next token"]]}
One forward pass inside an autoregressive Large Language Model.
@end

## Tokenization & Tokens
LLMs do not read raw characters or whole words — they use **subword tokenization** (such as **BPE — Byte Pair Encoding**).
- Common words like `"python"` become a single token.
- Rare or long words like `"unbelievable"` split into familiar subwords `["un", "believ", "able"]`.
- **Rule of thumb:** `1 token ≈ 4 English characters ≈ 0.75 words`. A 1,000-word document is roughly `1,300` tokens.
- APIs bill **per token** (input tokens + output tokens), and every model has a finite **Context Window** (e.g. `128K` to `1M+` tokens) that bounds everything it can "see" at once.

```run
# Quick token estimator (1 token ~ 4 chars for English text)
def estimate_tokens(text):
    return max(1, round(len(text) / 4))

sample = "Large Language Models process text as subword tokens, not whole words."
print(f"Words: {len(sample.split())} | Est. tokens: {estimate_tokens(sample)}")
```

## Embeddings & Semantic Similarity
Each token ID is looked up in an **embedding table** to get a dense vector of numbers (e.g. `4096` floats). During training, words and sentences with similar meanings drift close together in this vector space.

We measure closeness using **Cosine Similarity** (`-1` to `+1`), which checks the angle between two vectors:

```run
import math

def cosine(a, b):
    dot = sum(x * y for x, y in zip(a, b))
    return dot / (math.hypot(*a) * math.hypot(*b))

# Toy 3D embeddings: [programming, web, cooking]
python_vec = [0.95, 0.30, 0.02]
java_vec   = [0.92, 0.25, 0.01]
pasta_vec  = [0.02, 0.05, 0.98]

print("Python vs Java :", round(cosine(python_vec, java_vec), 3))
print("Python vs Pasta:", round(cosine(python_vec, pasta_vec), 3))
```

## Attention, Self-Attention & Transformer Architecture
In **Self-Attention**, every token inspects every other token in the prompt to decide which words matter most for understanding it. For example, in *"The trophy didn't fit in the suitcase because it was too big"*, attention links `"it"` strongly to `"trophy"`.

- **Query (`Q`), Key (`K`), Value (`V`)** — Learned projections that compute `softmax((Q · K^T) / sqrt(d_k)) · V`.
- **Positional Encoding** (like **RoPE** in modern LLMs) — Injects word order so `"dog bites man"` and `"man bites dog"` stay distinct.
- **Encoder vs Decoder:**
  - **Encoder-only (BERT)** reads left-to-right and right-to-left simultaneously — great for embeddings and classification.
  - **Decoder-only (GPT, Claude, Gemini, Llama)** uses **causal masking** so each token only attends to earlier tokens — ideal for generation and chat.

## Parameters, Training vs Inference & Pre-training vs Fine-tuning
| Concept | What it means |
|---|---|
| **Parameters & Weights** | The billions of floating-point numbers (`8B`, `70B`, `400B+`) adjusted during training to store knowledge and reasoning patterns |
| **Training vs Inference** | **Training** computes loss and updates weights via backprop (massive GPU clusters). **Inference** freezes weights and only runs forward passes to answer users |
| **Pre-training** | Self-supervised next-token prediction on trillions of web/book/code tokens -> creates a raw **Base Model** |
| **Fine-tuning & Alignment** | Post-training with instruction pairs (SFT) and human preferences (RLHF/DPO) -> turns the base model into a safe, helpful assistant |

::: remember
An LLM's **Context Window** is its working memory (RAM), while its **Parameters** are its long-term knowledge learned during pre-training.
:::

::: ask Why do modern LLMs use subword tokenization (like BPE) instead of word-level or character-level tokenization?
Word-level vocabularies explode in size and fail on typos or new names (`<UNK>`). Character-level sequences become way too long for attention. Subwords hit the sweet spot: compact vocabulary, zero unknown words, and short sequence lengths.
:::

::: try Write a function that calculates the API cost for a request given `input_tokens`, `output_tokens`, and per-million rates `$0.50` (input) and `$1.50` (output).
```run
def request_cost(in_tok, out_tok, in_per_m=0.50, out_per_m=1.50):
    return (in_tok / 1_000_000) * in_per_m + (out_tok / 1_000_000) * out_per_m

print(f"Cost for 2000 in / 500 out: ${request_cost(2000, 500):.6f}")
```
:::
