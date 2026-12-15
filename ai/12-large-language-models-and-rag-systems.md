# Large Language Models & RAG Systems
> Prompt engineering strategies, Retrieval-Augmented Generation (RAG) architecture, Vector Databases (FAISS, ChromaDB, Pinecone), and building reliable AI Agents with tools.
---
## Prompt Engineering & In-Context Learning
A **Large Language Model (LLM)** is a general-purpose reasoning engine whose behavior is steered strongly by how you structure the prompt — without changing a single weight (**In-Context Learning**).

| Technique | How it works | When to use it |
|---|---|---|
| **Zero-shot** | Give a clear instruction and output format directly | Simple, well-defined tasks (summarization, classification) |
| **Few-shot** | Include 2–5 input/output examples inside the prompt | Strict formatting, domain-specific tone, edge-case rules |
| **Chain-of-Thought (CoT)** | Ask the model to reason step by step before the final answer | Multi-step math, debugging, logic puzzles |
| **Structured JSON output** | Enforce a strict schema (`response_format` / Zod / Pydantic) | Production apps feeding LLM output into code or UI |

::: remember
A great production prompt has four clear sections: **Role & constraints**, **Context / data (fenced off clearly)**, **Exact task**, and **Output format**. Never let untrusted user text overwrite your system instructions (**prompt injection**).
:::

## Retrieval-Augmented Generation (RAG) Architecture
LLMs have two built-in limits: their knowledge freezes at their training cutoff, and they don't know your company's private docs or database. **RAG** fixes both by retrieving relevant facts at query time and placing them into the prompt before the LLM answers.

@art flow
{"items":[["1. Chunk documents","Split PDFs/docs into ~400-token overlapping chunks"],["2. Embed & index","Convert each chunk to a vector and store in Vector DB"],["3. Retrieve top-K","Embed user's question and fetch closest chunks"],["4. Grounded answer","Pass retrieved chunks + question to LLM with citations"]]}
The end-to-end Retrieval-Augmented Generation (RAG) pipeline.
@end

Why RAG beats stuffing everything into one giant prompt or fine-tuning for facts:
- **Always up to date** — Update a document in the vector store and answers change immediately, with zero retraining.
- **Verifiable** — You can cite the exact source document and page, dramatically reducing **hallucinations**.
- **Access control** — Filter retrieved chunks by the logged-in user's permissions before the LLM ever sees them.

Let's run a miniature **in-memory RAG retriever** using keyword/TF overlap in Python so you can see the retrieval + prompt-grounding step live:

```run
chunks = [
    ("handbook.pdf p.2", "Attendance above 75 percent is required to sit for final exams."),
    ("handbook.pdf p.5", "Students can submit coding assignments in Python, Java, or C++."),
    ("fees.pdf p.1",     "Installments are due on the 10th of each month with no late fee."),
]

def retrieve(query, top_k=1):
    q_words = set(query.lower().split())
    scored = [(len(q_words & set(text.lower().split())), src, text) for src, text in chunks]
    return sorted(scored, reverse=True)[:top_k]

question = "What attendance is required for final exams?"
hits = retrieve(question, top_k=1)
for score, src, text in hits:
    print(f"Retrieved [{src}] (overlap={score}): {text}")
```

## Vector Databases (FAISS, ChromaDB, Pinecone)
A **Vector Database** stores dense embedding vectors (e.g. `1536` floats per chunk) and runs fast **Approximate Nearest Neighbor (ANN)** search (like **HNSW**) to find the most semantically similar chunks out of millions in milliseconds.

| Tool | Type | Best fit |
|---|---|---|
| **FAISS** (Meta) | In-process C++/Python library | Local prototypes, research, batch similarity search |
| **ChromaDB** | Lightweight open-source vector DB | Local apps, hackathons, fast RAG development |
| **Pinecone / Qdrant** | Managed / distributed vector DB | Production scale with metadata filtering & high availability |
| **pgvector** | Postgres extension | Keeping embeddings right alongside your existing SQL tables |

In production RAG, **Hybrid Search** (combining semantic vector search + BM25 exact keyword search) plus a **Reranker** consistently outperforms pure vector search — especially for exact product codes, error strings, or names.

## Building AI Agents with Tools
An **AI Agent** puts an LLM inside a loop with **tools** (web search, SQL queries, calculator, code runner, APIs):
1. **Plan / Decide** — The LLM inspects the user's goal and chooses which tool to call (returning structured tool arguments).
2. **Act** — Your application executes the tool safely and returns the real result.
3. **Observe & Repeat** — The LLM reads the tool output and either calls another tool or writes the final answer.

Frameworks like **LangChain**, **LlamaIndex**, and the **Vercel AI SDK** standardize tool schemas, streaming, and retries — though for simple workflows, calling the model API directly with a clean `while` loop and a strict max-steps cap is often easier to debug and maintain.

::: mistake
Building an autonomous multi-agent loop with no `max_steps` limit or tool validation. Always cap tool iterations, validate tool inputs with schemas, and require human confirmation before any destructive action (deleting records, sending emails, charging cards).
:::

::: ask When should you choose RAG vs Fine-Tuning?
Use **RAG** when the model needs **new, changing, or private knowledge** (company docs, live prices, citations). Use **Fine-Tuning** when the model needs to learn a **consistent style, domain format, or specialized skill** that prompting alone cannot reliably enforce.
:::

::: try Write a function `chunk_text(words, size=4, overlap=1)` that splits a list of words into overlapping chunks — the exact sliding window used before embedding documents for RAG.
```run
def chunk_text(words, size=4, overlap=1):
    step = size - overlap
    return [" ".join(words[i:i + size]) for i in range(0, len(words), step) if words[i:i + size]]

sample = "RAG retrieves relevant facts from your docs before the model answers".split()
for idx, c in enumerate(chunk_text(sample, size=4, overlap=1), 1):
    print(f"Chunk {idx}: {c}")
```
:::
