# Understanding Generative AI
> What Generative AI is, how it differs from Traditional and Discriminative AI, the four families of generative models (GANs, VAEs, Diffusion, Autoregressive), and where LLMs fit.
---
## What is Generative AI?
Traditional software follows hand-written rules. Classic Machine Learning predicts a label or a number from existing data. **Generative AI (GenAI)** goes one step further: it learns the underlying structure of text, code, images, or audio so well that it can **create brand-new outputs** that never existed in its training set.

## Traditional AI vs Discriminative AI vs Generative AI
A clean way to remember the difference is by the **question** each model answers:

| Kind of AI | Core question it answers | Example output |
|---|---|---|
| **Traditional / Rule-based AI** | "Which hand-written rule matches this input?" | Chess move tree, keyword spam filter |
| **Discriminative AI** (`P(y \| x)`) | "Which class or number does this input belong to?" | `"Spam"` (94%), `"House price = ₹62L"` |
| **Generative AI** (`P(x)` or `P(x \| prompt)`) | "What new sample looks like it belongs to this world?" | A full Python function, an essay, a photo, a spoken voice |

@art flow
{"items":[["Machine Learning","Learns patterns from data"],["Deep Learning","Multi-layer neural networks on raw text/images"],["Generative AI","Neural networks that generate new content"],["LLMs","Generative models specialized in language & reasoning"]]}
Where Generative AI and LLMs sit inside the broader AI landscape.
@end

## Types of Generative Models
Four major model families power modern Generative AI:

| Family | How it generates | Best known for | Trade-off |
|---|---|---|---|
| **GANs** (Generative Adversarial Networks) | A Generator creates fakes while a Discriminator tries to spot them; both improve together | Fast photo synthesis, upscaling, style transfer | Hard to train stably (mode collapse) |
| **VAEs** (Variational Autoencoders) | Compresses inputs into a smooth latent space and decodes new points back out | Anomaly detection, smooth interpolation, latent image compression | Slightly blurrier images than Diffusion |
| **Diffusion Models** | Learns to reverse gradual Gaussian noise step by step into a crisp sample | High-resolution images, video, audio (Imagen, Stable Diffusion) | Needs multiple denoising steps at inference |
| **Autoregressive Models** | Predicts the next token given all previous tokens, one step at a time | Text, code, reasoning, chat (GPT, Claude, Gemini, Llama) | Sequential token-by-token generation |

Let's run a tiny **Markov-chain autoregressive text generator** in pure Python so you can see next-token prediction in action:

```run
import random
from collections import defaultdict

corpus = "code builds logic and logic builds skill and skill builds confidence".split()
transitions = defaultdict(list)
for a, b in zip(corpus, corpus[1:]):
    transitions[a].append(b)

random.seed(7)
word = "code"
out = [word]
for _ in range(8):
    nxt = transitions.get(word)
    if not nxt:
        break
    word = random.choice(nxt)
    out.append(word)

print("Generated sequence:", " ".join(out))
```

## Real-World Applications & Introduction to LLMs
Generative AI has moved well beyond novelty chatboxes into everyday software engineering and business workflows:
- **Software engineering** — Code completion, refactoring, test generation, and debugging assistants.
- **Knowledge & support** — Searching company PDFs, policies, and tickets with grounded citations (RAG).
- **Content & education** — Personalized tutoring, study plans, translation, and accessibility captions.
- **Multimodal workflows** — Reading invoices/diagrams, transcribing meetings, and generating voice agents.

A **Large Language Model (LLM)** is an autoregressive Transformer trained on trillions of words of text and code. Because language encodes facts, logic, instructions, and code syntax, predicting the next token at massive scale produces a general-purpose reasoning engine.

::: class
Think of a **Discriminative** model as an art critic who can tell a Picasso from a Van Gogh. Think of a **Generative** model as a painter who studied both artists so closely that they can paint a brand-new canvas in either style.
:::

::: ask What is the key difference between Discriminative AI and Generative AI?
**Discriminative AI** learns boundaries between classes (`P(y | x)`) to classify or score inputs. **Generative AI** learns the distribution of the data itself (`P(x)` or `P(x | prompt)`) to produce new content.
:::

::: try Modify the transition table above to start from `"logic"` and generate 6 words.
```run
import random
from collections import defaultdict

corpus = "logic leads to clean code and clean code leads to fast apps".split()
nxt = defaultdict(list)
for a, b in zip(corpus, corpus[1:]):
    nxt[a].append(b)

random.seed(3)
w, out = "logic", ["logic"]
for _ in range(6):
    if not nxt[w]: break
    w = random.choice(nxt[w])
    out.append(w)
print(" ".join(out))
```
:::
