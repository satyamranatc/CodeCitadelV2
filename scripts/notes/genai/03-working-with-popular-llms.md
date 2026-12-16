# Working with Popular LLMs
> Comparing OpenAI GPT, Google Gemini, Anthropic Claude, Meta Llama, DeepSeek, and Mistral, choosing between closed-source APIs and open-weight models, and running local LLMs with Ollama.
---
## Major LLM Families Compared
No single model is best at everything. Production GenAI engineers match the model to the task's **quality, latency, context length, privacy, and cost** requirements.

| Family | Maker | License / Access | Known strengths |
|---|---|---|---|
| **GPT** (`gpt-4o`, `o3` series) | OpenAI | Closed-source API | Strong general reasoning, tool calling, multimodal voice/vision |
| **Gemini** (`2.5 Pro` / `Flash`) | Google | Closed-source API | Huge context windows (1M+ tokens), native multimodal (video/audio/PDF), fast Flash tier |
| **Claude** (`Sonnet` / `Opus` / `Haiku`) | Anthropic | Closed-source API | Coding, long-document writing, careful instruction following |
| **Llama** (`Llama 3/4`) | Meta | Open weights | Widely supported local & cloud self-hosting ecosystem |
| **DeepSeek** (`R1` / `V3`) | DeepSeek | Open weights + API | Strong math/coding reasoning at very low token cost |
| **Mistral / Mixtral** | Mistral AI | Open weights + API | Fast, compact European models; strong multilingual support |

## Open-Source (Open-Weight) vs Closed-Source LLMs
Think of this like **eating at a restaurant vs cooking in your own kitchen**: cloud APIs are instant and top-quality right away, while open-weight models give you total privacy and control over every ingredient.

@art compare
{"left":{"title":"Cloud APIs (Closed-Source)","sub":"OpenAI, Gemini, Claude","points":["Ready in 2 minutes with just an API key","Strongest overall reasoning and multimodal polish","Zero GPU hardware to buy or maintain","Your prompt travels to the provider's servers"]},"right":{"title":"Open-Weight Models","sub":"Llama, Mistral, DeepSeek","points":["Run 100% privately on your laptop or company server","Zero per-token bills when self-hosted with Ollama","Full freedom to fine-tune and customize","Needs GPU memory for larger model sizes"]}}
Choosing between hosted cloud APIs and open-weight models you control.
@end

| Dimension | Closed-Source APIs (OpenAI, Gemini, Claude) | Open-Weight Models (Llama, Mistral, DeepSeek) |
|---|---|---|
| **Setup speed** | Instant — just an API key | Needs local GPU or inference host (vLLM, Groq, Together, Fireworks) |
| **Peak intelligence** | Frontier reasoning & multimodal polish | Rapidly closing the gap; great for focused tasks |
| **Data privacy** | Data leaves your network to vendor API | Can run 100% inside your own VPC or laptop |
| **Customization** | Prompting + limited vendor fine-tuning | Full LoRA/QLoRA fine-tuning, custom quantization, zero vendor lock-in |

::: remember
A common production pattern is **model routing**: send 80% of simple tasks (classification, formatting, extraction) to a fast, cheap small model (Flash / Haiku / 8B), and reserve the expensive frontier model for hard reasoning.
:::

## Local LLMs Using Ollama
**Ollama** lets you download and run quantized open-weight models (Llama, Mistral, Gemma, Qwen, DeepSeek) right on your laptop with zero API fees and complete privacy:

```bash
# Install from ollama.com, then pull and chat with a model:
ollama pull llama3.2
ollama run llama3.2 "Explain Python decorators in 3 plain sentences."
```

Ollama also exposes a local OpenAI-compatible HTTP endpoint at `http://localhost:11434/v1`, meaning the exact same Python code can switch between a local model and a cloud API just by changing `base_url` and `model`!

## Model Selection & API-Based LLM Access
Every modern LLM API works over standard HTTPS `POST` requests with JSON payloads:
- **Authentication:** `Authorization: Bearer <API_KEY>` (never hard-coded in source files!).
- **Core parameters:** `model`, `messages` (`system`, `user`, `assistant`), `temperature`, and `max_tokens`.

Let's write a small runnable **model router** in Python that picks the right tier based on task complexity and estimates monthly cost:

```run
MODELS = {
    "fast":   {"name": "flash-tier", "in_per_m": 0.15, "out_per_m": 0.60},
    "smart":  {"name": "pro-tier",   "in_per_m": 2.50, "out_per_m": 10.00},
}

def pick_model(task_type):
    return MODELS["fast"] if task_type in {"classify", "summarize", "extract"} else MODELS["smart"]

for task in ["classify", "debug_architecture", "extract"]:
    m = pick_model(task)
    print(f"{task:20s} -> {m['name']} (${m['in_per_m']}/M in)")
```

::: mistake
Hard-coding one vendor's model name everywhere across 20 files. Centralize model selection in one config module so you can upgrade or switch providers in one line when better/cheaper models launch.
:::

::: ask When is running a local LLM via Ollama better than calling a cloud API?
When working offline, testing prompts without burning API credits, or handling strictly confidential data (medical, legal, internal financials) that must never leave your local network.
:::

::: try Calculate how much money you save per 100,000 requests (1,000 input tokens, 200 output tokens each) by routing 80% of traffic to `fast` (`$0.15/$0.60` per M) instead of sending 100% to `smart` (`$2.50/$10.00` per M).
```run
def cost(reqs, in_tok, out_tok, in_m, out_m):
    return reqs * ((in_tok / 1e6) * in_m + (out_tok / 1e6) * out_m)

all_smart = cost(100_000, 1000, 200, 2.50, 10.00)
routed = cost(80_000, 1000, 200, 0.15, 0.60) + cost(20_000, 1000, 200, 2.50, 10.00)
print(f"All smart: ${all_smart:.2f} | Routed: ${routed:.2f} | Saved: ${all_smart - routed:.2f}")
```
:::
