# Fine-Tuning and Model Customization
> Deciding between Prompt Engineering, RAG, and Fine-Tuning, preparing clean instruction datasets, running SFT with PEFT (LoRA & QLoRA) on Hugging Face, quantizing models, and evaluating custom weights.
---
## Prompt Engineering vs RAG vs Fine-Tuning
Before spending money on GPUs, always climb the **simplest-first ladder**. Imagine trying to help a new chef cook your family's biryani:
1. **Prompt Engineering** = Tell them the recipe clearly *(takes 5 minutes, costs ₹0)*.
2. **RAG** = Hand them your family recipe book whenever they cook *(takes hours, easy to update anytime)*.
3. **Fine-Tuning** = Send them to a 2-week training camp so the style becomes muscle memory *(takes GPUs and clean training data)*.

@art flow
{"items":[["Step 1 · Prompt Engineering","Fix instructions & examples first (minutes, ₹0 training)"],["Step 2 · Add RAG","Connect live PDFs & databases when facts are missing"],["Step 3 · Fine-Tune (LoRA / QLoRA)","Only when you need custom style, strict format, or a tiny fast model"]]}
The simplest-first ladder: 90% of apps succeed at Step 1 or Step 2.
@end

| Approach | What changes | Cost & Speed | Best used for |
|---|---|---|---|
| **Prompt Engineering** | Instructions & few-shot examples | Minutes, ₹0 training | General tasks, quick iteration, tone/format tweaks |
| **RAG** | External retrieved knowledge | Hours, low cost | Up-to-date facts, private docs, verifiable citations |
| **Fine-Tuning** | The model's actual weights | Hours–days, GPU cost | Strict domain style, compact cheaper models, specialized JSON/code behavior |

## Dataset Preparation & Supervised Fine-Tuning (SFT)
**Data quality beats data volume every single time.** Five hundred carefully reviewed, diverse `(system, user, assistant)` pairs outperform 50,000 noisy scraped examples.

Standard **Instruction Tuning / SFT** JSONL format:
```json
{"messages": [
  {"role": "system", "content": "Grade student Python answers concisely."},
  {"role": "user", "content": "Explain why `a = [1, 2]; b = a; b.append(3)` changes `a`."},
  {"role": "assistant", "content": "`b = a` copies the reference, not the list itself, so both names point to the exact same list in memory."}
]}
```

Always split your dataset into **train (85–90%)** and **held-out validation (10–15%)** and deduplicate near-identical prompts before training.

## PEFT: LoRA & QLoRA with Hugging Face
Full fine-tuning is like **rebuilding an entire 500-page encyclopedia from scratch** just to teach it your company's tone — it needs huge GPU clusters. **LoRA** is like **sticking 5 neat sticky notes** onto the right pages while keeping the original book untouched! You train less than `1%` of the weights and get nearly the same quality on a single normal GPU.

@art bars
{"items":[["Full Fine-Tuning (100% weights)",100,"Needs 4–8 big GPUs (80GB+ VRAM)"],["LoRA Adapters (<1% weights)",12,"Runs on 1 medium GPU"],["QLoRA (4-bit + LoRA)",4,"Runs on a single 16GB GPU / Colab"]]}
Rough GPU memory needed to fine-tune an 8B parameter LLM: QLoRA shrinks it by ~25×.
@end

- **LoRA (Low-Rank Adaptation)** — Adds two small matrices `A (d × r)` and `B (r × d)` (rank `r = 8` or `16`) to attention projections, training `< 1%` of total weights.
- **QLoRA** — Loads the frozen base weights in **4-bit NF4** precision while training LoRA adapters in `bfloat16`, letting you fine-tune a `7B–8B` model on a single 16–24 GB GPU (like an RTX 4090 or Colab T4/L4).

```python
from datasets import load_dataset
from transformers import AutoModelForCausalLM, AutoTokenizer, BitsAndBytesConfig
from peft import LoraConfig
from trl import SFTTrainer, SFTConfig

bnb = BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype="bfloat16")
model = AutoModelForCausalLM.from_pretrained("meta-llama/Llama-3.2-3B-Instruct", quantization_config=bnb, device_map="auto")
tokenizer = AutoTokenizer.from_pretrained("meta-llama/Llama-3.2-3B-Instruct")

lora = LoraConfig(r=16, lora_alpha=32, target_modules=["q_proj", "k_proj", "v_proj", "o_proj"], task_type="CAUSAL_LM")
trainer = SFTTrainer(model=model, train_dataset=load_dataset("json", data_files="train.jsonl")["train"], peft_config=lora, args=SFTConfig(output_dir="./out", num_train_epochs=3, learning_rate=2e-4))
trainer.train()
```

## Quantization, Evaluation & Deployment
Once trained, merge the LoRA adapter (`model.merge_and_unload()`) or serve multiple adapters dynamically on top of one base model:
- **Quantize** to **INT8** or **INT4 (GGUF for Ollama / AWQ for vLLM)** to cut VRAM by 2x–4x and double tokens/sec.
- **Evaluate** on your held-out test set against the untuned base model — check both **task accuracy** and **catastrophic forgetting** (ensure the model didn't lose general reasoning ability).

Let's inspect a small JSONL dataset validator in runnable Python — the exact sanity check you should run before spending GPU money:

```run
import json

lines = [
    '{"messages":[{"role":"user","content":"What is a primary key?"},{"role":"assistant","content":"A column that uniquely identifies every row in a table."}]}',
    '{"messages":[{"role":"user","content":"Empty reply test"},{"role":"assistant","content":""}]}',
]

valid, bad = 0, 0
for i, raw in enumerate(lines, 1):
    row = json.loads(raw)
    msgs = row.get("messages", [])
    ok = len(msgs) >= 2 and all(m.get("content", "").strip() for m in msgs)
    if ok: valid += 1
    else: bad += 1; print(f"Line {i} rejected: empty or missing message content")

print(f"Dataset check -> {valid} valid, {bad} rejected")
```

::: mistake
Overfitting a small fine-tuning dataset by training for 15+ epochs. For LLM SFT, **1 to 3 epochs** is usually ideal; watch validation loss closely and stop as soon as it starts rising.
:::

::: ask What is catastrophic forgetting during fine-tuning, and how does LoRA help prevent it?
**Catastrophic forgetting** happens when updating all weights on a narrow dataset erases the model's general knowledge and instruction-following skills. Keeping the base weights frozen with **LoRA** and using a low learning rate (`1e-4` to `2e-4`) preserves the base model's broad capabilities.
:::

::: try Calculate how many trainable parameters LoRA adds across 32 Transformer layers if each layer applies rank `r = 16` adapters to `2` matrices (`q_proj`, `v_proj`) of size `4096 × 4096`.
```run
layers, matrices, d, r = 32, 2, 4096, 16
trainable = layers * matrices * (2 * d * r)
print(f"Total LoRA trainable params: {trainable:,} ({trainable / 1e6:.2f}M)")
```
:::
