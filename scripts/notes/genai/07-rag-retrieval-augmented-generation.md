# RAG – Retrieval-Augmented Generation
> Building knowledge-based AI systems: why RAG matters, RAG vs fine-tuning, document loading and chunking, retrieval, Advanced RAG (hybrid search, re-ranking, multi-query), and RAG evaluation.
---
## What is RAG & Why Do We Need It?
Think of a regular LLM as a student taking a **closed-book exam** — it can only answer from whatever it memorized months ago, and if it forgets, it might make up a confident-sounding guess. **RAG (Retrieval-Augmented Generation)** turns that into an **open-book exam**: before the LLM writes a single word, your app opens the exact right pages of your PDFs, notes, or database and says: *"Answer using ONLY these pages, and cite them."*

@art rag
{}
RAG in two clear halves: prepare your documents once, then look up the exact pages for every live question.
@end

| Problem without RAG | How RAG solves it |
|---|---|
| Outdated training cutoff | Update the vector store anytime — answers reflect new docs immediately |
| Private / internal docs unknown | Index your PDFs, DOCX, CSVs securely with per-user metadata filters |
| Confident hallucinations | Grounded context + strict citation prompt lets the model say "Not found in docs" |

**RAG vs Fine-Tuning:** Think of **RAG** as handing someone a **reference book** (great for facts that change every week), and **Fine-Tuning** as sending them to **training camp** (great for changing how they speak, format, or behave).

@art compare
{"left":{"title":"Use RAG when...","sub":"Give the model an open book","points":["Your facts, prices, or PDFs change frequently","You need source citations and zero guesswork","You want to keep private user data separate","You want fast setup with low cost"]},"right":{"title":"Use Fine-Tuning when...","sub":"Train new habits & style","points":["You want a very specific tone or strict format","You need deep domain jargon (medical, legal)","You want a smaller, cheaper model to act smart","The rules stay stable over time"]}}
RAG gives fresh knowledge; Fine-Tuning teaches new behavior.
@end

## RAG Architecture: Indexing & Querying
Every RAG system has two distinct pipelines:

@art flow
{"items":[["1. Load Docs","Extract clean text from PDF, DOCX, CSV, or TXT"],["2. Split & Chunk","Break into ~300–500 token chunks with 15% overlap"],["3. Embed & Store","Save vectors + source/page metadata in Vector DB"],["4. Retrieve & Rerank","Fetch top candidates for the user's question"],["5. Generate Answer","Pass context + question to LLM with source citations"]]}
End-to-end RAG architecture from raw documents to cited answers.
@end

## Document Loading, Text Splitting & Chunking
**Chunking quality makes or breaks RAG.**
- Chunks too **large** (2,000+ tokens) dilute the embedding vector with mixed topics and waste prompt tokens.
- Chunks too **small** (1 sentence) lose surrounding context (e.g. *"It costs ₹500"* without saying what *"It"* is).
- **Recursive character splitting** tries paragraph breaks (`\n\n`), then newlines (`\n`), then sentences, keeping `10–20%` overlap so facts crossing a boundary aren't sliced in half.

Let's run a **paragraph-aware overlapping chunker** in Python:

```run
def chunk_paragraphs(text, max_words=20, overlap_words=5):
    words = text.split()
    step = max(1, max_words - overlap_words)
    chunks = []
    for i in range(0, len(words), step):
        piece = words[i:i + max_words]
        if piece:
            chunks.append(" ".join(piece))
        if i + max_words >= len(words):
            break
    return chunks

doc = "RAG loads PDF and DOCX files, cleans them, splits them into overlapping chunks, embeds each chunk into a vector database, and retrieves the best matches before asking the LLM to write a grounded cited answer."
for i, ch in enumerate(chunk_paragraphs(doc, max_words=15, overlap_words=4), 1):
    print(f"Chunk {i}: {ch}")
```

## Advanced RAG Techniques
Naive vector-only RAG works for demos, but production systems upgrade retrieval with four high-impact techniques:
1. **Hybrid Search** — Combines **dense vector search** (captures synonyms/meaning) with **BM25 keyword search** (catches exact error codes, IDs, and product names), merged via **Reciprocal Rank Fusion (RRF)**.
2. **Re-ranking** — Retrieve `top-20` fast candidates, then score `(query, chunk)` pairs jointly with a **Cross-Encoder Reranker** (e.g. Cohere Rerank, BGE-Reranker) to pick the sharpest `top-4`.
3. **Query Transformation** — Rewrite vague follow-ups (*"What about fees for that?"*) into standalone queries (*"What are the course fees for the GenAI track?"*) before searching.
4. **Multi-Query Retrieval** — Generate 3 phrasings of the user's question, retrieve for all 3, and deduplicate results to boost recall.

Let's run **Reciprocal Rank Fusion (RRF)** combining a vector ranker and a keyword ranker:

```run
vector_rank  = ["doc_A", "doc_C", "doc_B", "doc_D"]
keyword_rank = ["doc_C", "doc_B", "doc_E", "doc_A"]

scores = {}
for ranking in (vector_rank, keyword_rank):
    for pos, doc in enumerate(ranking, 1):
        scores[doc] = scores.get(doc, 0.0) + 1 / (60 + pos)

for doc, sc in sorted(scores.items(), key=lambda x: x[1], reverse=True):
    print(f"{doc}: RRF = {sc:.5f}")
```

## RAG Evaluation (The RAG Triad)
Never judge a RAG pipeline by eyeballing 2 questions. Measure the **RAG Triad** (automated with frameworks like **RAGAS** or **TruLens**):
1. **Context Relevance** — Did the retriever pull the right chunks? (If not, fix chunking/hybrid search!)
2. **Faithfulness (Groundedness)** — Is every claim in the LLM's answer actually supported by the retrieved chunks? (Catches hallucinations!)
3. **Answer Relevance** — Did the final answer directly address what the user asked?

::: class
**Practical Project — PDF Chatbot:** Load a PDF with `pypdf`, split into 400-token chunks with 60-token overlap, store in ChromaDB with `{"source": filename, "page": page_num}`, retrieve top-4 chunks on each user question, and instruct the LLM to cite `[filename, p.X]` or say *"I couldn't find that in the uploaded PDF."*
:::

::: ask Why does Hybrid Search (BM25 + Vectors) beat pure Vector Search on technical docs?
Vector search understands paraphrases (*"sign in issue"* -> *"authentication failure"*) but can miss exact strings like `ERR_CONNECTION_REFUSED` or `STU-482910`. BM25 nails exact terms, so fusing both gives the best of both worlds.
:::

::: try Write a helper that builds a grounded RAG prompt from a `question` and a list of `(source, text)` chunks, instructing the model to say "Not in the provided documents" if the answer is missing.
```run
def rag_prompt(question, hits):
    ctx = "\n".join(f"[{src}] {txt}" for src, txt in hits)
    return f"Answer ONLY using the sources below. Cite [source]. If missing, say 'Not in the provided documents'.\n\nSources:\n{ctx}\n\nQuestion: {question}"

print(rag_prompt("When are fees due?", [("fees.pdf p.1", "Fees are due on the 10th of each month.")]))
```
:::
