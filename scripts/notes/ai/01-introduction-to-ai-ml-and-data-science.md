# Introduction to AI, ML & Data Science
> How Artificial Intelligence, Machine Learning, Deep Learning, and Generative AI fit together, the three learning paradigms, essential math, and the end-to-end project lifecycle.
---
## AI vs ML vs Deep Learning vs GenAI
People often use **Artificial Intelligence**, **Machine Learning**, **Deep Learning**, and **Generative AI** as synonyms, but they are nested layers — each one is a more specialized slice of the layer before it.

| Layer | What it means | Everyday example |
|---|---|---|
| Artificial Intelligence (AI) | Any computer system that performs tasks requiring human-like judgment or perception | Chess engines, rule-based fraud alerts, voice assistants |
| Machine Learning (ML) | AI systems that learn patterns from data instead of hand-written `if/else` rules | Email spam filter, house price prediction, loan risk scoring |
| Deep Learning (DL) | ML built with multi-layer neural networks that learn representations automatically from raw inputs | Face unlock, speech-to-text, medical X-ray screening |
| Generative AI (GenAI) | Deep Learning models trained to create new text, code, images, or audio | ChatGPT, Gemini, Claude, image and code generators |

Traditional programming takes **rules + data** and produces **answers**. Machine Learning flips that around: it takes **data + answers** and learns the **rules** (a model) so it can answer new cases it has never seen.

@art flow
{"items":[["Traditional code","You write the rules -> computer outputs answers"],["Machine Learning","You give data + answers -> computer learns the rules"],["Trained model","Feed new unseen data -> model predicts answers"]]}
The core shift from rule-based programming to Machine Learning.
@end

::: class
Think of teaching a child to recognize mangoes. You don't write a 50-line rulebook about exact RGB values and curvature. You show them 30 mangoes and 30 apples, and their brain extracts the pattern. Machine Learning works the same way — examples replace manual rules.
:::

## Supervised, Unsupervised & Reinforcement Learning
Almost every ML algorithm falls into one of three paradigms, defined by the kind of feedback the model receives during training.

| Paradigm | What the training data has | Main goal | Classic examples |
|---|---|---|---|
| Supervised Learning | Inputs `X` paired with known labels `y` | Predict a label or number for new inputs | Spam detection, exam score prediction, disease diagnosis |
| Unsupervised Learning | Inputs `X` only — no labels at all | Discover hidden structure, groups, or anomalies | Customer segmentation, topic grouping, fraud anomaly detection |
| Reinforcement Learning | An agent taking actions in an environment for rewards | Learn a policy that maximizes long-term reward | Game playing (Go, Chess), robotics, dynamic pricing |

Inside **Supervised Learning**, there are two sub-tasks:
- **Regression** predicts a continuous number (house price in lakhs, tomorrow's temperature, monthly sales).
- **Classification** predicts a discrete category (spam vs not spam, pass vs fail, cat vs dog vs bird).

Here is a tiny, runnable example of the difference between a hand-written rule and a simple learned threshold on exam hours:

```run
# Training data: (study_hours, passed)
data = [(1, 0), (2, 0), (3, 0), (4, 1), (5, 1), (6, 1)]

# Learn the best single threshold from data
best_t, best_acc = 0, -1
for t in [1.5, 2.5, 3.5, 4.5, 5.5]:
    correct = sum((1 if h >= t else 0) == y for h, y in data)
    acc = correct / len(data)
    if acc > best_acc:
        best_t, best_acc = t, acc

print(f"Learned rule: pass if hours >= {best_t} (accuracy: {best_acc:.0%})")
for h in [2.0, 3.8, 5.0]:
    print(f"  {h} hrs -> {'Pass' if h >= best_t else 'Fail'}")
```

## Mathematical Prerequisites
You do not need a PhD in mathematics to build strong ML systems, but four core ideas appear everywhere under the hood:

1. **Linear Algebra** — Data is stored as **vectors** (one student's features) and **matrices** (a full table of students). Dot products measure similarity and power every layer of a neural network.
2. **Probability & Statistics** — Real-world data is noisy. Mean, variance, standard deviation, and conditional probability (`P(Spam | "free lottery")`) let models quantify uncertainty.
3. **Calculus (Derivatives & Gradients)** — Training a model means minimizing error. A derivative tells the model *which direction* to nudge each weight to reduce error (gradient descent).
4. **Optimization** — Choosing step sizes (learning rate) so the model converges smoothly without overshooting.

Let's compute a dot product, mean, and standard deviation in pure Python — the exact building blocks behind feature scaling and linear models:

```run
import math

weights = [0.6, 0.3, 0.1]      # importance of [exam, labs, attendance]
student = [85, 90, 95]

# Dot product: weighted sum
score = sum(w * x for w, x in zip(weights, student))
print(f"Weighted score (dot product): {score:.2f}")

# Mean and standard deviation of class scores
scores = [62, 70, 74, 81, 88, 93]
mean = sum(scores) / len(scores)
variance = sum((x - mean) ** 2 for x in scores) / len(scores)
std = math.sqrt(variance)
print(f"Mean: {mean:.2f}, Std Dev: {std:.2f}")
```

::: remember
A **dot product** (`sum(w * x)`) is the single most common operation in all of Machine Learning and Deep Learning — from linear regression to attention layers in GPT.
:::

## Data Science Project Lifecycle
In real teams, training the model is only about 15% of the work. Most projects succeed or fail on problem framing, data quality, and deployment.

@art flow
{"items":[["1. Frame the problem","Define the target metric and business goal"],["2. Collect & clean data","Fix missing values, duplicates, and leaks"],["3. Explore & engineer","Visualize distributions and craft features"],["4. Train & evaluate","Compare baselines with cross-validation"],["5. Deploy & monitor","Serve via API and watch for data drift"]]}
The five stages of a production Data Science and ML project.
@end

::: mistake
Jumping straight to Deep Learning or LLMs before building a simple baseline. Always start with a fast, interpretable baseline (like Logistic Regression or a Decision Tree) — you need a benchmark to prove that a complex model actually helps.
:::

::: ask What is the difference between Regression and Classification?
**Regression** predicts a continuous numerical value (like ₹45.5 lakhs or 82.4 marks). **Classification** predicts a discrete class label (like Fraud vs Legitimate, or Grade A / B / C).
:::

::: try Write a function that computes the dot product of two equal-length lists and test it on `[2, 4, 6]` and `[0.5, 0.25, 0.25]`.
```run
def dot(a, b):
    return sum(x * y for x, y in zip(a, b))

print(dot([2, 4, 6], [0.5, 0.25, 0.25]))
```
:::
