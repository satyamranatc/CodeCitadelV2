# Large Language Models, the Short Version
> What ChatGPT is made of, seen with the eyes of somebody who knows machine learning. Tokens, training, hallucination and RAG, and where to go deeper.
---
## You know all the parts
A **large language model**, LLM, isn't a new kind of thing. You have met every piece:

@art flow
{"items":[["Classification","Which of 1,00,000 tokens comes next? (chapter 11)"],["Embeddings","Each token is a list of numbers (chapter 33)"],["Transformer","Blocks of attention (chapter 35)"],["Gradient descent","On a large part of the internet (chapter 9)"]]}
Guess the next piece, add it, guess again. That's how the answer grows on your screen.
@end

The surprise was what happened when people made it bigger. To guess the next word really well, you must know grammar, facts, and a bit of logic. So the model picked all of that up on the way.

This chapter is only a bridge. **The Gen AI notes on this site take each topic below and give it a chapter of its own.**

## Raised in three steps
| Step | It sees | It learns |
|---|---|---|
| **Pre-training** | trillions of tokens | language and knowledge. This is nearly all of the cost |
| **Instruction tuning** | many good questions and answers | to answer, and not just to go on writing |
| **Preference training** | pairs of answers, with the better one marked | to be helpful, polite and careful |

## Turning up the heat
The model gives a chance to each token. The **temperature** decides how bold the choice is. It's your softmax from chapter 11, with one more number.

```run
import numpy as np
words = ["hot", "ready", "cold", "purple"]
score = np.array([4.0, 3.0, 2.0, -1.0])
print("The chai is ...      ", words)
for t in [0.2, 1.0, 2.0]:
    p = np.exp(score / t) / np.exp(score / t).sum()
    print(f"temperature {t}: ", p.round(2))
```

Low for facts and code. Higher for ideas and stories.

## Why it makes things up
It was trained to say what is **likely**, not what is **true**. Ask about a book that doesn't exist, and it gives you a likely author. This is a **hallucination**. It doesn't mean to lie. It has no idea that it's wrong.

It also knows nothing after its training ended, and nothing about your own files.

## RAG: an open-book exam
Instead of asking from memory, give it the right page and say: answer from this. That's **RAG**, retrieval-augmented generation.

@art rag
{}
First find the pages, then let the model read them and answer.
@end

The search part is pure classic ML, the nearest neighbour from chapter 12:

```run
from sklearn.feature_extraction.text import TfidfVectorizer
notes = ["The fees for the Python course are 12000 rupees, in two parts.",
         "The institute is closed on Sunday and on public holidays.",
         "A certificate is given after the final project is checked."]
v = TfidfVectorizer(stop_words="english"); M = v.fit_transform(notes)

def prompt_for(question):
    best = (M @ v.transform([question]).T).toarray().ravel().argmax()
    return f"Answer only from this text. If it isn't there, say so.\nText: {notes[best]}\nQuestion: {question}"
print(prompt_for("Is the institute open on Sunday?"))
```

This text goes to the LLM. Real systems use embeddings instead of TF-IDF, so that "shut" also finds "closed".

## Prompt, RAG or fine-tuning?
@art stairs
{"items":[["Prompt","Say it better, give two examples. Minutes"],["RAG","Give it your facts. Days"],["Tune","Teach it a habit or a style. Weeks"],["Own","Train from zero. Almost never"]],"up":"try this first","over":"dear"}
Most people climb far too early.
@end

## When a small model is better
You want to sort 1,00,000 support mails a day into five boxes. An LLM can do that. TF-IDF with logistic regression can do it too, in seconds, for nothing, on your laptop, and it always gives the same answer.

::: mistake
Using an LLM for everything because it's new. If you have labels and a clear task, a small trained model is often cheaper, quicker and just as good. Use the LLM to make the first labels, perhaps.
:::

::: remember
An LLM predicts the next token. What is likely isn't always true, so give it the facts and check the answer.
:::

### A "stupid" question: why does it lie to me so politely?
It isn't lying, because it doesn't know what's true. It writes what would *sound* right here. Mostly that's true as well. For everything that matters, look it up.

## Check yourself
::: ask Is an LLM supervised or unsupervised?
Self-supervised. The text gives its own answers, since the next word is the label. Nobody has to mark anything by hand.
:::
::: ask Your chatbot must know today's menu. Fine-tuning or RAG?
RAG. The menu changes daily. You change a text, not the model.
:::
::: ask What happens at a very low temperature?
It nearly always takes the most likely token, so you get almost the same answer each time.
:::
::: try Ask the little RAG program "When do I get my certificate?" and then "What does it cost?". Why does the second one fail?
"Cost" isn't on any page, so all scores are 0 and it takes the first page by chance. Embeddings would know that cost and fees are close.
:::
