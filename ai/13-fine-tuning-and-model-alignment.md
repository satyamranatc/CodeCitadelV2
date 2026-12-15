# Fine-tuning & Model Alignment
> Adapting pretrained LLMs efficiently with LoRA and QLoRA, aligning behavior with RLHF and DPO, shrinking models with quantization, and running real evaluation benchmarks.
---
## Parameter-Efficient Fine-Tuning (LoRA & QLoRA)
Full fine-tuning of a 7-billion-parameter LLM requires updating all 7 billion weights plus storing optimizer states — easily needing 80+ GB of GPU VRAM. **LoRA (Low-Rank Adaptation)** freezes all original weights `W` and injects two tiny trainable low-rank matrices `A` and `B` beside key attention layers (`W' = W + A · B`).

- Instead of training 100% of weights, LoRA trains **0.1% to 1%** of parameters, saving massive VRAM and producing tiny adapter files (~20–100 MB) you can swap on top of one shared base model.
- **QLoRA** loads the frozen base model in **4-bit quantized precision (NF4)** and trains LoRA adapters in 16-bit precision — allowing you to fine-tune a 7B–14B model on a single consumer GPU (16–24 GB VRAM).

Let's calculate the exact parameter savings of LoRA on a `4096 × 4096` Transformer layer in runnable Python:

```run
d = 4096
full_params = d * d
for rank in [4, 8, 16, 32]:
    lora_params = 2 * d * rank     # matrices A (d x r) + B (r x d)
    pct = (lora_params / full_params) * 100
    print(f"rank={rank:2d} -> {lora_params:>8,} params vs {full_params:,} ({pct:.2f}% of full layer)")
```

```python
from peft import LoraConfig, get_peft_model

lora_cfg = LoraConfig(
    r=16,
    lora_alpha=32,
    target_modules=["q_proj", "v_proj"],
    lora_dropout=0.05,
    task_type="CAUSAL_LM",
)
model = get_peft_model(base_model, lora_cfg)
model.print_trainable_parameters()
```

## Reinforcement Learning from Human Feedback (RLHF) & DPO
A raw pretrained LLM only predicts likely internet text — it may ramble, ignore instructions, or produce unsafe replies. Turning a base model into a helpful assistant happens in two alignment stages:

@art flow
{"items":[["1. Pretraining","Next-token prediction on trillions of tokens -> Base Model"],["2. SFT (Supervised Fine-Tuning)","Train on curated prompt + ideal answer pairs"],["3. Preference Alignment","RLHF (PPO + Reward Model) or DPO on chosen vs rejected pairs"],["4. Aligned Assistant","Follows instructions, refuses harm, admits uncertainty"]]}
How a raw base LLM becomes a helpful, aligned chat model.
@end

- **RLHF** trains a separate **Reward Model** on human preference rankings (`Response A > Response B`), then optimizes the LLM with reinforcement learning (PPO) to earn higher rewards without drifting too far from the SFT model.
- **DPO (Direct Preference Optimization)** achieves the same alignment directly on `(prompt, chosen, rejected)` pairs using a simple classification-style loss — no separate reward model and much easier to stabilize.

## Model Quantization (FP16, INT8, INT4, GGUF, AWQ)
**Quantization** reduces the numeric precision of model weights so the model uses far less RAM and runs faster at inference time, with minimal quality loss:

| Precision / Format | Bytes per param | Approx. VRAM for 8B model | Typical runtime |
|---|---|---|---|
| **FP32** (full) | 4 bytes | ~32 GB | Training reference |
| **FP16 / BF16** | 2 bytes | ~16 GB | Standard GPU training & serving |
| **INT8** | 1 byte | ~8 GB | Fast server inference |
| **INT4 (GGUF / AWQ)** | ~0.5 bytes | ~4.5–5.5 GB | Local laptops (`llama.cpp`, Ollama) & low-cost GPU serving (`vLLM`) |

```run
params_b = 8  # 8-billion parameter model
for name, bits in [("FP32", 32), ("BF16", 16), ("INT8", 8), ("INT4 (Q4)", 4)]:
    gb = params_b * (bits / 8)
    print(f"{name:10s}: ~{gb:.1f} GB weights (+ KV cache overhead)")
```

## Model Evaluation Benchmarking
Public leaderboards (MMLU for general knowledge, HumanEval for Python coding, GSM8K for math) help compare foundation models, but **benchmark contamination** means leaderboard scores don't guarantee performance on *your* app.

For real projects, build a **golden eval set** of 50–200 real user inputs from your own product, and score every prompt or fine-tune change using:
- **Deterministic checks** (valid JSON, code passes unit tests, exact SQL result matches).
- **LLM-as-a-Judge** (a stronger model grading faithfulness, tone, and completeness against a rubric).

::: mistake
Fine-tuning a model on 50 noisy examples before trying good prompting + RAG. Fine-tuning amplifies whatever patterns are in your training data — 500 clean, diverse examples beat 50,000 sloppy ones every time.
:::

::: ask Why does QLoRA allow fine-tuning a 7B model on a single consumer GPU?
QLoRA shrinks the frozen base weights to 4-bit precision (~4 GB instead of 14+ GB) and only allocates gradients and optimizer states for the tiny LoRA adapter matrices (<1% of parameters).
:::

::: try Calculate the memory (in GB) needed for the weights of a 70B model in BF16 (16-bit) vs INT4 (4-bit).
```run
for label, bits in [("BF16", 16), ("INT4", 4)]:
    print(f"70B in {label}: {70 * (bits / 8):.1f} GB")
```
:::
