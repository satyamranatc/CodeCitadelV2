# Vector Databases and Embeddings
> Turning text into semantic vectors, running similarity search with Cosine Similarity, how vector indexing works, comparing FAISS, ChromaDB, Pinecone, and Qdrant, and filtering by metadata.
---
## What is a Vector Database?
Imagine a **giant GPS map of meaning**. On this map, `"laptop won't turn on"` and `"battery boot issue"` live right next door on the same street — even though they don't share a single word! Meanwhile, `"chocolate cake recipe"` lives on a completely different continent.

@art compare
{"left":{"title":"Traditional Keyword / SQL Search","sub":"Matches exact letters","points":["Searching 'laptop dead' misses 'battery issue'","Great for exact IDs, emails, prices, and dates","Has zero idea that two phrases mean the same thing","Breaks as soon as a user uses a synonym"]},"right":{"title":"Vector Database Search","sub":"Matches real meaning","points":["Turns every sentence into a GPS coordinate (embedding)","Finds nearby meanings even with totally different words","Searches millions of documents in milliseconds","Combines meaning search with metadata filters"]}}
Why Vector Databases power modern AI search and RAG.
@end

A **Vector Database** stores dense numerical embeddings (`[0.012, -0.44, 0.89, ...]`) alongside your documents and metadata, letting you retrieve the top-K items closest in **meaning** out of millions in milliseconds.

## Generating Embeddings & Semantic Search
An **embedding model** (such as `text-embedding-3-small`, `gemini-embedding-001`, or open-source `bge-small-en`) reads a chunk of text and outputs a fixed-length vector (commonly `384`, `768`, or `1536` floats).

- Texts with similar meaning land close together in vector space.
- Texts on unrelated topics land far apart.
- **Cosine Similarity** (`dot(a, b) / (||a|| * ||b||)`) is the standard similarity metric for text embeddings (`1.0` = identical direction, `0.0` = unrelated).

Let's run a complete **semantic search engine** over 4 documents in pure Python using Cosine Similarity:

```run
import math

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))

# Toy 4D embeddings: [python, web, database, career]
store = [
    ("doc1", "Building REST APIs with FastAPI",   [0.8, 0.9, 0.2, 0.1], {"track": "web"}),
    ("doc2", "Indexing PostgreSQL tables",        [0.1, 0.2, 0.95, 0.1], {"track": "data"}),
    ("doc3", "Preparing for Python interviews",   [0.9, 0.1, 0.1, 0.95], {"track": "career"}),
    ("doc4", "CSS Flexbox layout guide",          [0.0, 0.95, 0.0, 0.1], {"track": "web"}),
]

query_vec = [0.85, 0.15, 0.05, 0.9]  # "How do I prepare for a Python coding interview?"
ranked = sorted(store, key=lambda d: cosine(query_vec, d[2]), reverse=True)
for doc_id, title, vec, meta in ranked[:2]:
    print(f"{cosine(query_vec, vec):.3f} | {doc_id} | {title} ({meta['track']})")
```

## Vector Indexing (Brute Force vs HNSW / IVF)
Comparing a query vector against 5,000 vectors by brute force takes <1 ms. Comparing against 50 million vectors by brute force is too slow. Vector databases use **Approximate Nearest Neighbor (ANN)** indexes:
- **HNSW (Hierarchical Navigable Small World)** — Multi-layer proximity graph (like express highways above local streets). Fast, high recall, standard default in Qdrant, ChromaDB, Pinecone, and pgvector.
- **IVF (Inverted File Index)** — Clusters vectors with K-Means and searches only the nearest clusters. Great for very large memory-constrained datasets in FAISS.

## FAISS vs ChromaDB vs Pinecone vs Qdrant
| Tool | Deployment model | Metadata filtering | Best used when… |
|---|---|---|---|
| **FAISS** | In-process Python/C++ library | Manual (DIY) | Fast local benchmarks, static datasets, research |
| **ChromaDB** | Embedded local or lightweight server | Built-in | Learning RAG, local prototypes, small-to-medium apps |
| **Qdrant** | Open-source Docker / Managed cloud | Fast indexed payload filters | Production hybrid search (dense + sparse) & self-hosting |
| **Pinecone** | Fully managed serverless cloud | Built-in | Zero-ops production scale with high availability |

## Metadata Filtering & Storing Documents
Never rely on vector similarity alone when your app has multiple users, courses, or dates. Attach **metadata** (`{"course": "python", "user_id": "u42", "year": 2026}`) to every stored chunk and filter *during* retrieval:

```python
import chromadb

client = chromadb.PersistentClient(path="./chroma_db")
col = client.get_or_create_collection("course_notes")

col.add(
    ids=["c1", "c2"],
    documents=["Use JOIN to combine rows from two SQL tables.", "Use venv to isolate Python packages."],
    metadatas=[{"subject": "sql"}, {"subject": "python"}],
)

res = col.query(
    query_texts=["How do I combine two tables?"],
    n_results=1,
    where={"subject": "sql"},          # metadata filter restricts search to SQL notes only
)
print(res["documents"])
```

::: mistake
Using one embedding model to index your documents and a *different* embedding model to embed user queries. Embeddings from two different models live in completely incompatible coordinate spaces — always use the exact same model for both!
:::

::: ask Why is metadata filtering critical in a multi-tenant RAG app?
Without a metadata filter like `where={"tenant_id": user.org_id}`, semantic search could retrieve private documents belonging to another customer and leak them into the LLM's answer.
:::

::: try Filter the `store` list above to ONLY documents where `meta["track"] == "web"` before ranking against `query_vec = [0.2, 0.9, 0.1, 0.0]`.
```run
import math
def cosine(a, b): return sum(x*y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))

store = [
    ("doc1", "Building REST APIs with FastAPI", [0.8, 0.9, 0.2, 0.1], {"track": "web"}),
    ("doc2", "Indexing PostgreSQL tables",      [0.1, 0.2, 0.95, 0.1], {"track": "data"}),
    ("doc4", "CSS Flexbox layout guide",        [0.0, 0.95, 0.0, 0.1], {"track": "web"}),
]
q = [0.2, 0.9, 0.1, 0.0]
web_only = [d for d in store if d[3]["track"] == "web"]
for _, title, vec, _ in sorted(web_only, key=lambda d: cosine(q, d[2]), reverse=True):
    print(f"{cosine(q, vec):.3f} | {title}")
```
:::
