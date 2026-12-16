# Deployment and Production
> Taking GenAI from notebook to live users: FastAPI/Django backends, React streaming UIs, auth and API security, Redis caching, Docker & cloud deployment, LLM evaluation, hallucination checks, cost/latency optimization, and Responsible AI.
---
## Building GenAI Backends (FastAPI / Django) & React Frontend
Building a GenAI demo in a notebook takes 10 minutes. Putting it in front of 1,000 real users safely is like **turning a home kitchen recipe into a real restaurant**: you need a front counter (React), a locked cash register (Auth & Rate Limits), a fast prep station (Redis Cache), and a kitchen (FastAPI + LLM).

**Never call an LLM API directly from browser JavaScript** — anyone can open DevTools and steal your API key in 2 seconds. Always place a backend (FastAPI, Django, or Next.js Server Actions) between your React UI and the LLM provider.

@art flow
{"items":[["React Frontend","Renders streamed tokens & chat UI"],["Auth & Rate Limit","Verifies JWT/session + per-user quota"],["FastAPI / Django API","Checks Redis cache, runs RAG, calls LLM"],["Database + Logs","Persists chat history, token cost & traces"]]}
Production web architecture for a secure GenAI application.
@end

Minimal **FastAPI** streaming endpoint:

```python
from fastapi import FastAPI, Depends
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI()

class Ask(BaseModel):
    prompt: str = Field(min_length=1, max_length=2000)

@app.post("/api/chat")
async def chat(body: Ask, user=Depends(require_auth)):
    async def tokens():
        async for chunk in stream_llm(body.prompt, user_id=user.id):
            yield chunk
    return StreamingResponse(tokens(), media_type="text/plain")
```

On the **React** side, read chunks incrementally from `response.body.getReader()` (or use the Vercel AI SDK `useChat`) so words appear immediately as they arrive.

## Security, Caching & Docker Deployment
- **Authentication & Rate Limits** — Require login and enforce per-user token/request quotas (in **Redis** or your database) so one script can't run up a ₹50,000 API bill overnight.
- **Caching with Redis** — Cache identical or semantically equivalent FAQ queries and document embeddings in Redis with a TTL (e.g. 24 hours) to slash both cost and latency to `< 10 ms`.
- **Docker & Cloud** — Package FastAPI + pinned dependencies in a slim Docker image, inject secrets via cloud environment variables (AWS ECS, Render, Railway, Cloud Run, or Vercel), and never bake `.env` files into images.

## Cost, Latency & Hallucination Optimization
| Goal | Practical production levers |
|---|---|
| **Lower Latency** | Stream tokens (cuts perceived wait 5x), use smaller/faster models for routing & classification, run retrieval + checks in parallel (`asyncio.gather`) |
| **Lower Cost** | Prompt caching for long static system prompts, trim old chat history, route easy tasks to Flash/Mini models, cache frequent answers in Redis |
| **Fewer Hallucinations** | Strict RAG grounding with citations, temperature `0–0.2`, automated faithfulness checks, allow explicit *"I don't have enough information"* fallback |
| **Observability** | Log latency, input/output tokens, model name, cost, and user thumbs-up/down feedback (LangSmith, Langfuse, or OpenTelemetry) |

Let's run a simple **prompt-cache & model-routing cost simulator** in Python:

```run
def daily_cost(requests, cache_hit_rate, avg_cost_per_req):
    billed = requests * (1 - cache_hit_rate)
    return billed * avg_cost_per_req

for hit in [0.0, 0.35, 0.60]:
    c = daily_cost(10_000, hit, 0.0012)
    print(f"Cache hit {hit:4.0%} -> ${c:5.2f}/day (${c * 30:6.2f}/month)")
```

## Responsible AI & Data Privacy
- **Strip PII** (emails, phone numbers, IDs) before logging prompts or sending them to external providers.
- **Check vendor data policies** — Use API tiers that guarantee **zero training on your customer data**.
- **Defense in depth** — Validate inputs (length limits, prompt-injection checks), restrict tool permissions, and keep humans in the loop for consequential decisions.

::: mistake
Skipping automated evals when updating a system prompt or swapping models. Always run a regression suite of 30–100 saved test cases before shipping prompt changes to production.
:::

::: ask Why must LLM API calls always go through your backend instead of calling OpenAI/Gemini directly from React?
Any key shipped to browser JavaScript is publicly visible in the Network tab and bundle, allowing attackers to steal it and drain your quota. A backend keeps keys secret and enforces authentication, rate limits, and logging.
:::

::: try Write a simple in-memory TTL cache lookup `get_or_compute(cache, key, fn)` that tracks cache hits vs misses across 5 queries.
```run
cache, hits, misses = {}, 0, 0
def ask(q):
    global hits, misses
    if q in cache:
        hits += 1
        return cache[q]
    misses += 1
    cache[q] = f"Answer({q})"
    return cache[q]

for q in ["What is RAG?", "What is LoRA?", "What is RAG?", "What is MCP?", "What is RAG?"]:
    ask(q)
print(f"Hits: {hits}, Misses: {misses}, Hit rate: {hits / (hits + misses):.0%}")
```
:::
