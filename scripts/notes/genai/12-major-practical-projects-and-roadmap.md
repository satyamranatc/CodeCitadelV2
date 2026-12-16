# Major Practical Projects & Course Roadmap
> Five portfolio-grade GenAI projects to build throughout the course, the recommended technology stack, the 12-week three-track learning plan, and how to master concepts before frameworks.
---
## Five Major Practical Projects
Build these projects **progressively across the course** rather than saving all coding for the end — each project cements the exact modules you just learned, moving from a simple chatbot all the way to a voice-powered AI assistant:

@art bars
{"items":[["1. AI Chatbot (Beginner)",20,"Weeks 2–3 · API + Streaming UI"],["2. PDF Q&A Assistant (Intermediate)",45,"Weeks 5–6 · Embeddings + RAG"],["3. Support Agent (Intermediate)",65,"Weeks 8–9 · Tool Calling + DB"],["4. Multi-Agent Researcher (Advanced)",85,"Weeks 10–11 · LangGraph + MCP"],["5. AI Voice Assistant (Advanced)",100,"Week 12 · STT + LLM + TTS"]]}
How the 5 portfolio projects build your skills step by step across 12 weeks.
@end

| # | Project | Level | What you build | Core stack |
|---|---|---|---|---|
| **1** | **AI Chatbot** | Beginner | ChatGPT-like web app with streaming replies, conversation history, and system personas | Python (FastAPI), React, OpenAI / Gemini API |
| **2** | **PDF-Based AI Assistant** | Intermediate | Upload PDFs/DOCX, chunk & embed into a vector DB, answer questions with page citations | Python, ChromaDB / FAISS, RAG, FastAPI |
| **3** | **AI Customer Support Agent** | Intermediate | Tool-calling agent that looks up orders, checks policy docs, and escalates tricky tickets | Python, Function Calling / LangGraph, SQL/MongoDB |
| **4** | **Multi-Agent Research Assistant** | Advanced | Researcher, Analyst, and Writer agents collaborating with web/doc tools to draft cited reports | LangGraph, MCP tools, Structured JSON, Evals |
| **5** | **AI Voice Assistant** | Advanced | Real-time voice loop: microphone -> Speech-to-Text -> LLM + tools -> Text-to-Speech | Whisper / STT, LLM API, TTS, FastAPI WebSockets |

## Recommended Technology Stack
| Category | Core technologies to learn |
|---|---|
| Language | Python |
| LLM APIs | OpenAI, Google Gemini, Anthropic Claude |
| Open-Weight & Local Models | Llama, Mistral, DeepSeek, Ollama |
| Application Frameworks | LangChain, LangGraph, LlamaIndex |
| Vector Databases | ChromaDB, FAISS, Qdrant, Pinecone |
| Model Hub & Fine-Tuning | Hugging Face Transformers & Datasets, PEFT, LoRA, QLoRA |
| Backend & Frontend | FastAPI, Django, React |
| Storage & Caching | PostgreSQL, MongoDB, Redis |
| Deployment | Docker, AWS / Cloud Run / Vercel |

## 12-Week Course Structure (Three Tracks)
@art flow
{"items":[["Track 1 (Weeks 1–3)","GenAI Foundations, LLMs, Popular Models & Prompt Engineering"],["Track 2 (Weeks 4–7)","Python LLM APIs, Embeddings, Vector DBs, RAG & LangChain"],["Track 3 (Weeks 8–12)","AI Agents, MCP, Fine-Tuning, Production Deployment & Capstone"]]}
Suggested 12-week institute progression from fundamentals to production GenAI systems.
@end

| Track | Modules covered | Suggested duration | Milestone project |
|---|---|---|---|
| **Track 1** | Modules 1–4: Foundations, LLMs, Models, Prompting | 3 weeks | Prompt evaluator & CLI assistant |
| **Track 2** | Modules 5–8: Python APIs, Vector DBs, RAG, LangChain | 4 weeks | AI Chatbot + PDF Q&A Assistant |
| **Track 3** | Modules 9–12: Agents, MCP, Fine-Tuning, Production | 5 weeks | Support Agent, Multi-Agent Research, or Voice Assistant |

## Core Teaching Philosophy: Concepts Before Frameworks
::: remember
**Don't start directly with LangChain or AI agents.** First understand how an LLM predicts tokens, how embeddings measure similarity, how raw HTTP APIs stream JSON, and how RAG retrieves context. Frameworks should come *after* concepts — that is what turns you into a real GenAI developer who can debug anything, rather than someone who only copies library snippets.
:::

Let's run a small progress tracker for the 5 course projects in Python:

```run
projects = [
    ("AI Chatbot", "Beginner", True),
    ("PDF-Based AI Assistant", "Intermediate", True),
    ("AI Customer Support Agent", "Intermediate", False),
    ("Multi-Agent Research Assistant", "Advanced", False),
    ("AI Voice Assistant", "Advanced", False),
]

done = sum(1 for _, _, ok in projects if ok)
print(f"Completed {done} of {len(projects)} GenAI projects ({done / len(projects):.0%}):")
for name, level, ok in projects:
    print(f"  [{'x' if ok else ' '}] {name} ({level})")
```

::: ask Why should you build a raw Python RAG script before using LangChain or LlamaIndex?
When retrieval returns irrelevant chunks or citations break in production, you need to know whether the bug is in chunking, embedding mismatch, metadata filtering, or the prompt. Building it once in plain Python makes every layer crystal clear.
:::

::: try Write a short checklist printer that groups your 12 GenAI modules into Track 1 (1–4), Track 2 (5–8), and Track 3 (9–12) and prints the total weeks (`3 + 4 + 5`).
```run
tracks = [
    ("Track 1: Foundations & Prompting", range(1, 5), 3),
    ("Track 2: APIs, Vector DBs & RAG",  range(5, 9), 4),
    ("Track 3: Agents, MCP & Production", range(9, 13), 5),
]
for name, mods, weeks in tracks:
    print(f"{name:36s} | Modules {mods.start}-{mods.stop - 1} | {weeks} weeks")
print("Total duration:", sum(w for _, _, w in tracks), "weeks")
```
:::
