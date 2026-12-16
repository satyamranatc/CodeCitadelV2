# Building GenAI Applications Using Python
> Calling OpenAI and Gemini APIs from Python, managing API keys safely, maintaining conversation history, streaming responses, handling rate limits, and working with Multimodal AI (vision & audio).
---
## LLM APIs, Environment Variables & API Keys
Calling an LLM from Python is just like **ordering food through a delivery app**: your Python script sends a JSON order (`model`, `messages`, `temperature`) over HTTPS, and the provider's server sends back the AI's reply.

@art flow
{"items":[["1. Your Python App","Reads API key safely from .env and builds the messages list"],["2. HTTPS POST Request","Sends JSON payload to OpenAI, Gemini, Claude, or Ollama"],["3. LLM Server","Runs the model and streams back tokens one by one"],["4. Your App UI","Displays words live and appends the reply to chat history"]]}
How every Python GenAI application talks to an LLM behind the scenes.
@end

Never paste an API key directly into `.py` files or commit it to Git — automated scanners steal leaked keys from GitHub in seconds. Always store secrets in `.env` (listed in `.gitignore`) and read them via `os.environ`:

```python
import os
from dotenv import load_dotenv
from openai import OpenAI

load_dotenv()
client = OpenAI(api_key=os.environ["OPENAI_API_KEY"])

resp = client.chat.completions.create(
    model="gpt-4o-mini",
    temperature=0.2,
    messages=[
        {"role": "system", "content": "Answer in plain, concise English."},
        {"role": "user", "content": "What is the difference between a list and a tuple in Python?"},
    ],
)
print(resp.choices[0].message.content)
```

Calling **Google Gemini** follows the same clean pattern using `google-genai`:

```python
from google import genai

client = genai.Client()   # reads GEMINI_API_KEY automatically
resp = client.models.generate_content(
    model="gemini-2.5-flash",
    contents="Explain HTTP status codes 200, 401, 404, and 500 in one line each.",
)
print(resp.text)
```

## Building Chat Applications & Conversation History
LLM APIs are **stateless** — the model remembers *nothing* between two HTTP calls. To build a multi-turn chatbot, **your application** stores the `messages` list and sends the conversation history back on every turn, trimming older messages when the list grows long so you stay inside the context window and budget.

Let's run a sliding-window **conversation history manager** in pure Python:

```run
def add_turn(history, user_msg, assistant_msg, max_turns=2):
    system = history[:1]
    turns = history[1:] + [
        {"role": "user", "content": user_msg},
        {"role": "assistant", "content": assistant_msg},
    ]
    return system + turns[-(max_turns * 2):]

chat = [{"role": "system", "content": "You are a helpful Python tutor."}]
chat = add_turn(chat, "What is a list?", "An ordered, mutable collection.")
chat = add_turn(chat, "What is a set?", "An unordered collection of unique items.")
chat = add_turn(chat, "What is a dict?", "Key-value pairs with fast lookup.")

for m in chat:
    print(f"{m['role']:9s}: {m['content']}")
```

## Streaming Responses, Error Handling & Rate Limits
Waiting 6 seconds for a full paragraph feels slow. **Streaming** (`stream=True`) sends tokens over Server-Sent Events (SSE) as soon as the model generates them, cutting perceived latency to under half a second:

```python
stream = client.chat.completions.create(
    model="gpt-4o-mini",
    messages=[{"role": "user", "content": "Write a 3-line haiku about debugging."}],
    stream=True,
)
for chunk in stream:
    delta = chunk.choices[0].delta.content
    if delta:
        print(delta, end="", flush=True)
```

In production, APIs occasionally return `429 Too Many Requests` (rate limit) or `503 Service Unavailable`. Always wrap calls with:
- **Timeouts** (never wait forever on a hung socket).
- **Exponential backoff with jitter** (wait 1s, 2s, 4s + small random delay before retrying).
- **Fallback models or backup API keys** when the primary provider is overloaded.

```run
# Exponential backoff schedule calculation (in seconds)
for attempt in range(4):
    wait = min(30, 1.5 * (2 ** attempt))
    print(f"Retry {attempt + 1} -> wait {wait:.1f}s")
```

## Multimodal AI (Vision, Audio, STT & TTS)
Modern GenAI apps handle far more than plain text:
- **Image Understanding (Vision)** — Send a base64 image or URL alongside a prompt to read receipts, grade handwritten diagrams, or explain UI screenshots.
- **Speech-to-Text (STT)** — Transcribe user voice recordings into text (Whisper, Deepgram, Gemini audio).
- **Text-to-Speech (TTS)** — Turn LLM replies into natural spoken audio for voice tutors and phone assistants.

@art flow
{"items":[["User speaks","Microphone audio"],["Speech-to-Text","Whisper / STT turns audio into text"],["LLM Reasoning","Generates a concise spoken-style answer"],["Text-to-Speech","Streams natural voice audio back to user"]]}
End-to-end architecture of a Multimodal AI Voice Assistant.
@end

::: mistake
Sending the entire 100-message chat history on every single turn. Costs grow quadratically (`1 + 2 + 3 + ... + 100`) and old irrelevant turns confuse the model. Keep the last `6–10` turns and optionally store a short running summary.
:::

::: ask Why do LLM APIs require you to send previous messages back on every turn?
LLM HTTP endpoints are **stateless** — each request is processed independently without server-side session memory, so passing the message history is how the model sees prior turns.
:::

::: try Write a function `trim_messages(messages, max_chars=120)` that always keeps the first `system` message and the newest messages that fit within `max_chars`.
```run
def trim_messages(messages, max_chars=120):
    sys_msg, rest = messages[0], messages[1:]
    kept, total = [], len(sys_msg["content"])
    for m in reversed(rest):
        if total + len(m["content"]) > max_chars:
            break
        kept.append(m)
        total += len(m["content"])
    return [sys_msg] + list(reversed(kept))

msgs = [
    {"role": "system", "content": "Tutor."},
    {"role": "user", "content": "Old very long message " * 5},
    {"role": "user", "content": "Short recent question?"},
]
print([m["content"] for m in trim_messages(msgs, 80)])
```
:::
