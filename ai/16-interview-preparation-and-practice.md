# Interview Preparation & Practice
> Cracking AI and Machine Learning interviews: high-frequency conceptual questions, ML system design framework, coding ML algorithms from scratch, LLM/RAG project defense, and resume strategy.
---
## Core ML & Deep Learning Conceptual Questions
Interviewers rarely want textbook definitions memorized word-for-word. They test whether you understand **trade-offs** and **why things break**. Practice answering these in 60 seconds with a concrete example:

| Question | Strong, concise answer structure |
|---|---|
| **Bias vs Variance trade-off?** | Bias = error from overly simple assumptions (underfitting). Variance = sensitivity to training noise (overfitting). Diagnose via train vs validation gap. |
| **Why L1 vs L2 regularization?** | L1 (`|w|`) produces sparse exact-zero weights (feature selection); L2 (`w^2`) shrinks correlated weights smoothly. |
| **Why Accuracy fails on imbalanced data?** | A 99% negative dataset gives 99% accuracy to a constant predictor. Use Precision, Recall, F1, or PR-AUC instead. |
| **Why BatchNorm & Dropout?** | BatchNorm stabilizes layer activations for faster training; Dropout randomly zeros neurons during training to prevent co-adaptation/overfitting. |
| **Why did Transformers beat RNNs?** | Self-attention computes all token interactions in parallel on GPUs and links distant words in `O(1)` path length, avoiding RNN vanishing gradients. |
| **RAG vs Fine-Tuning?** | RAG injects fresh/private knowledge with citations; Fine-tuning teaches consistent style, formatting, or domain behavior. |

## Machine Learning System Design Scenarios
In an ML System Design round (*"Design YouTube recommendations"*, *"Design real-time fraud detection"*, *"Design a support RAG chatbot"*), don't jump straight to naming a model. Walk calmly through five structured pillars:

@art flow
{"items":[["1. Clarify Goal & Metric","Business KPI + offline metric (e.g. PR-AUC, Recall@10)"],["2. Data & Features","Data sources, labels, leakage risks, cold-start handling"],["3. Baseline -> Architecture","Fast baseline first, then two-stage retrieval + ranking"],["4. Serving & Latency","Online vs batch predictions, p95 budget, caching"],["5. Monitoring & Retraining","Data drift alerts, A/B testing, feedback loops"]]}
A five-step framework that works for almost any ML System Design interview.
@end

::: class
If asked to design a recommendation system for 10 million items, always propose a **two-stage funnel**: a fast **Candidate Retrieval** stage (vector search / collaborative filtering narrowing 10M -> 200 items in 10ms) followed by a richer **Ranking** model (XGBoost or deep net scoring those 200 items).
:::

## Coding ML Algorithms from Scratch in Python
Many technical rounds ask you to implement a core ML building block in pure Python or NumPy without calling scikit-learn — such as cosine similarity, K-Means, confusion matrix metrics, softmax, or linear regression gradient descent.

Here is a clean, interview-ready implementation of **Precision@K** (used in search, recommendations, and RAG retrieval evaluation):

```run
def precision_at_k(retrieved, relevant, k):
    top_k = retrieved[:k]
    hits = sum(1 for doc in top_k if doc in relevant)
    return hits / k

retrieved_docs = ["doc_a", "doc_b", "doc_c", "doc_d", "doc_e"]
relevant_docs  = {"doc_a", "doc_c", "doc_f"}

for k in [1, 3, 5]:
    print(f"Precision@{k}: {precision_at_k(retrieved_docs, relevant_docs, k):.2f}")
```

## LLM & GenAI Project Discussion
When interviewers ask about your LLM or RAG project, expect deep follow-ups beyond *"I called the OpenAI/Groq API"*:
- **Chunking & Retrieval** — How did you pick chunk size and overlap? Did you test hybrid search (BM25 + embeddings) or reranking?
- **Hallucination control** — How did you ground answers, enforce citations, and handle "I don't know" when context is missing?
- **Evaluation** — How did you *measure* whether a prompt or model change actually improved quality (golden test set, latency, cost per query)?
- **Failure modes** — Tell one real bug you hit (e.g. prompt injection, JSON parse failure, rate-limit spike) and how you fixed it.

## Portfolio Project Defense & Resume Review
Strong AI resumes show **measured impact**, not buzzword lists:
- **Weak bullet:** *"Built a chatbot using LangChain, Python, and LLMs."*
- **Strong bullet:** *"Built a RAG assistant over 400+ course PDFs using hybrid search and FastAPI; reduced unsupported answers from 28% to 6% on a 100-question eval set with 1.4s p95 latency."*
- Keep **2–3 polished, deployed projects** with a clean README, architecture diagram, live demo or short video, and clear evaluation numbers.

## Technical & HR Mock Interviews
Before real interviews, practice speaking your thought process out loud:
1. **Think aloud while coding** — State brute-force approach, time/space complexity, and edge cases (`empty input`, `zero variance`, `division by zero`) before typing.
2. **Use STAR for behavioral questions** — **Situation**, **Task**, **Action** (what *you* specifically did), and **Result** (quantified outcome).
3. **Prepare 3 thoughtful questions** for the interviewer about their data pipeline, how they evaluate model quality in production, and what the team's biggest current bottleneck is.

::: remember
Saying *"I'm not 100% sure about that exact detail, here's how I would reason through it or test it"* beats bluffing every single time in senior technical interviews.
:::

::: ask What should you do first when an interviewer gives you a vague ML System Design prompt like "Design a spam filter"?
Ask **clarifying questions** before designing: scale (messages/sec), latency budget, whether false positives (blocking real emails) hurt more than false negatives, available labeled data, and whether users can report missed spam.
:::

::: try Write a function `recall_at_k(retrieved, relevant, k)` that measures what fraction of all relevant documents appear in the top `k` results, and test it on `retrieved = ["d1", "d2", "d3", "d4"]`, `relevant = {"d2", "d4", "d5"}`, `k = 3`.
```run
def recall_at_k(retrieved, relevant, k):
    if not relevant:
        return 0.0
    hits = sum(1 for doc in retrieved[:k] if doc in relevant)
    return hits / len(relevant)

print("Recall@3:", round(recall_at_k(["d1", "d2", "d3", "d4"], {"d2", "d4", "d5"}, 3), 3))
```
:::
