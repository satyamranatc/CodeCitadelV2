# LangChain and LLM Frameworks
> Understanding LangChain architecture (models, prompt templates, output parsers, LCEL runnables, loaders, splitters, retrievers, memory, and tools), LangGraph, LlamaIndex, and when to use a framework vs plain APIs.
---
## Introduction to LangChain & Architecture
Think of building a GenAI app like **building with LEGO bricks**. Without a framework, you hand-code every HTTP call, PDF reader, text splitter, and vector database connector from scratch. **LangChain** gives you pre-built LEGO bricks that snap together in one line using the pipe (`|`) operator — data flows left-to-right like an assembly line:

@art flow
{"items":[["1. PromptTemplate","Fills variables into your clean instruction template"],["2. ChatModel","Sends the prompt to OpenAI, Gemini, Claude, or Ollama"],["3. OutputParser","Turns the raw reply into plain text or strict JSON"],["4. Retriever / Tools","Plugs in your PDFs, Vector DB, or Python functions"]]}
Core composable assembly line in LangChain (Prompt | Model | Parser).
@end

## Models, Prompts, Output Parsers & Runnables
In modern LangChain, every component is a **Runnable** with the same interface (`.invoke()`, `.batch()`, `.stream()`, `.ainvoke()`):

```python
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_openai import ChatOpenAI

prompt = ChatPromptTemplate.from_messages([
    ("system", "Explain {topic} in 2 plain sentences for a beginner."),
    ("user", "{question}"),
])
model = ChatOpenAI(model="gpt-4o-mini", temperature=0.2)

chain = prompt | model | StrOutputParser()
print(chain.invoke({"topic": "RAG", "question": "Why do we chunk PDFs?"}))
```

For structured JSON, `.with_structured_output(MyPydanticSchema)` guarantees typed Python objects directly from the model.

Here is the exact same **pipe-composition (`Runnable`)** pattern built in 10 lines of pure Python so you see there is zero magic inside `|`:

```run
class Step:
    def __init__(self, fn): self.fn = fn
    def __or__(self, other): return Step(lambda x: other.fn(self.fn(x)))
    def invoke(self, x): return self.fn(x)

clean = Step(lambda s: s.strip().lower())
tokenize = Step(lambda s: s.split())
count = Step(lambda words: {"words": len(words), "unique": len(set(words))})

pipe = clean | tokenize | count
print(pipe.invoke("  LangChain chains small steps into clean pipelines  "))
```

## Loaders, Splitters, Retrievers, Memory & Tools
- **Document Loaders** — Uniform wrappers (`PyPDFLoader`, `CSVLoader`, `WebBaseLoader`) that return standardized `Document(page_content, metadata)` objects.
- **Text Splitters** — `RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=120)` cleanly slices documents while preserving paragraph boundaries.
- **Retrievers** — Wrap any vector store (`vectorstore.as_retriever(search_kwargs={"k": 4})`) behind one `.invoke(query)` method.
- **Memory & History** — Persist per-session message histories in Redis, Postgres, or MongoDB keyed by `session_id`.
- **Tools** — Decorate any Python function with `@tool` (with type hints and a clear docstring) so an LLM can decide when to call it.

## LangGraph, LlamaIndex & Framework Selection
| Framework | Core specialty | Choose it when… |
|---|---|---|
| **Plain SDK (`openai` / `google-genai`)** | Direct HTTP control, zero abstraction layers | Simple API calls, custom apps where transparency and debuggability come first |
| **LangChain** | Modular chains, 100+ integrations (loaders, vector DBs, models) | Prototyping pipelines that mix multiple providers and data sources |
| **LangGraph** | Stateful, cyclic **agent graphs** with checkpointing & human-in-the-loop | Multi-step agents, retries, branching workflows, and multi-agent systems |
| **LlamaIndex** | Deep document ingestion, hierarchical indexing, and advanced RAG | Knowledge-heavy enterprise search over complex PDFs, tables, and SQL |

::: remember
Frameworks accelerate wiring, but **concepts transfer forever**. If you can build a 40-line RAG pipeline with raw Python first, you can debug *any* LangChain or LlamaIndex failure in minutes.
:::

::: ask Why is LangGraph used instead of plain LangChain chains for complex AI Agents?
Plain chains are linear DAGs (step A -> B -> C). Agents need **cycles** (plan -> call tool -> inspect error -> retry or ask a human), persistent state across steps, and resumable checkpoints — which is exactly what **LangGraph** models as a state graph.
:::

::: try Add one more `Step` to the pure-Python `Step` pipeline above that uppercases a sentence and counts its characters.
```run
class Step:
    def __init__(self, fn): self.fn = fn
    def __or__(self, other): return Step(lambda x: other.fn(self.fn(x)))
    def invoke(self, x): return self.fn(x)

pipe = Step(str.strip) | Step(str.upper) | Step(lambda s: (s, len(s)))
print(pipe.invoke("  hello langchain  "))
```
:::
