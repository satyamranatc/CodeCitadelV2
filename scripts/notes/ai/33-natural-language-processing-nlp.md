# Text: From Words to Numbers
> A computer can't read. Tokens, bags of words, TF-IDF, and word vectors where king minus man plus woman lands near queen.
---
## The problem with words
To a computer "good" and "great" are as different as "good" and "brick". They're only letters. Before any model can work with text, we have to turn it into numbers, and the better the numbers hold the meaning, the better the model.

That is the story of language processing, **NLP**, in three steps.

@art years
{"items":[["1","Count the words","Bag of words and TF-IDF. Simple, quick, still useful"],["2","Give words a place","Word vectors. Similar words lie close together"],["3","Read in context","Transformers. “Bank” by a river isn't “bank” with money"]]}
This chapter covers the first two. Chapter 35 is the third.
@end

## Cut it into pieces
A **token** is one piece: a word, part of a word, or a sign. Cutting is called **tokenising**. Then there's some tidying that you may or may not want:

| Step | Example | Careful |
|---|---|---|
| Lower case | "Indore" → "indore" | "US" and "us" are then the same |
| Drop stop words | "the", "is", "and" go out | **not** is on many lists, and it matters! |
| Stemming | "running" → "run", "studies" → "studi" | quick and rough |
| Lemmatising | "better" → "good" | exact and slower |

Modern models such as BERT and GPT want the raw text, so don't tidy anything for them.

## Step 1: a bag of words
Write each word on a slip, throw all slips in a bag and shake. The order is gone, but you still see what the text is about.

```run
from sklearn.feature_extraction.text import CountVectorizer
texts = ["the chai is hot", "the samosa is hot and the chai is sweet", "my phone is broken"]
v = CountVectorizer().fit(texts)
print(v.get_feature_names_out())
print(v.transform(texts).toarray())
```

Each column is a word, each row a text. Now it's a table, and you know what to do with tables.

### TF-IDF: rare words say more
"is" comes in every text, so it says nothing. "samosa" comes in one, so it says a lot. **TF-IDF** gives a word more weight if it's common **here** and rare **elsewhere**.

```run
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
pages = ["fees are paid at the office on monday", "the exam is on monday at ten", "our library opens at nine and keeps old question books"]
v = TfidfVectorizer()
M = v.fit_transform(pages)
words = v.get_feature_names_out()
for i, row in enumerate(M.toarray()):
    print(i, [words[j] for j in row.argsort()[::-1][:3]])

q = v.transform(["when is the exam"])
score = (M @ q.T).toarray().ravel()
print("best page for the question:", pages[score.argmax()])
```

You have just built a small search engine. Real ones used this idea for decades.

## A useful model in ten lines
TF-IDF plus logistic regression is the first thing to try for any text with labels. Quick, and surprisingly good.

```run
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import make_pipeline
texts = ["my order has not arrived", "where is my parcel", "the parcel is three days late", "still waiting for delivery",
         "i want my money back", "please refund my payment", "you charged me twice", "return the money to my card",
         "how do i change my password", "i cannot log in", "login page shows an error", "reset my password please"]
kind = ["delivery"] * 4 + ["money"] * 4 + ["login"] * 4
m = make_pipeline(TfidfVectorizer(ngram_range=(1, 2)), LogisticRegression(C=10)).fit(texts, kind)
for t in ["my parcel is late", "refund please", "password does not work", "the box never came"]:
    print(f"{t:<24} {m.predict([t])[0]:<9} {m.predict_proba([t]).max():.2f}")
```

`ngram_range=(1, 2)` also counts pairs of words, so "not arrived" is its own thing.

Now look at the last line. To us it's clearly about delivery. The model has never seen "box" or "came", so it guesses, and it guesses wrong. At least the low number warns you. It doesn't know that a box and a parcel are nearly the same. That's the wall that counting runs into.

## Step 2: a place for each word
"You shall know a word by the company it keeps," said the linguist J. R. Firth in 1957. If I tell you "I drank a hot cup of *zibo* this morning", you know roughly what zibo is, although you've never heard of it. The words around it told you.

So let a small network play this game with millions of sentences: guess a word from its neighbours. The weights that it learns on the way are a list of numbers for each word, and words used alike get lists that are alike. This is an **embedding**. The famous method is **Word2Vec**, from 2013.

@art map
{"points":[["king",74,56,0],["queen",126,92,0],["man",74,160,0],["woman",126,196,0],["chai",262,48,2],["coffee",306,76,2],["samosa",262,118,2],["Indore",252,196,1],["Bhopal",310,214,1]],"h":250}
Even directions mean something here: from man to woman is the same step as from king to queen.
@end

```run
import numpy as np
#                royal  female  drink
word = {"king":   [0.95, 0.05, 0.0], "queen": [0.95, 0.95, 0.0], "man": [0.05, 0.05, 0.0],
        "woman":  [0.05, 0.95, 0.0], "chai":  [0.0, 0.1, 0.95], "coffee": [0.1, 0.0, 0.9]}
V = {w: np.array(v) for w, v in word.items()}
def near(v, skip=()):
    cos = lambda a, b: a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
    return max((w for w in V if w not in skip), key=lambda w: cos(V[w], v))
print("chai is near:", near(V["chai"], ["chai"]))
print("king - man + woman =", near(V["king"] - V["man"] + V["woman"], ["king", "man", "woman"]))
```

We made up three directions so that you can see them. Real embeddings have hundreds, nobody wrote them, and they have no names.

::: mistake
Embeddings learn from human texts, with all the prejudice in them. In older ones "doctor" was closer to "man" and "nurse" closer to "woman". If such a model sorts job applications, it copies that. Chapter 39 is about this.
:::

### The weak point
Each word has exactly one place. But "I sat on the **bank** of the river" and "the **bank** is closed" are two different things. To tell them apart, you have to look at the rest of the sentence. The next two chapters are about that.

## What people do with it
| Task | Example |
|---|---|
| Classification | spam, mood, topic |
| Finding names, NER | "**Asha** flew to **Delhi** on **Monday**" |
| Similarity and search | a question finds the right page |
| Translation, summaries, chat | today done with large language models |

::: remember
First TF-IDF and a simple model. Embeddings when the meaning matters and not the exact word. Language models when context matters.
:::

### A "stupid" question: does the computer know now what "good" means?
It knows in whose company the word is found. "Good" stands where "great" stands. Whether that is meaning, philosophers have been discussing for a long time. For searching, it's enough.

## Check yourself
::: ask Why does TF-IDF give the word "the" so little weight?
It comes in nearly every text, so it doesn't help to tell them apart.
:::
::: ask "The food was good, not bad" and "The food was bad, not good". What does a bag of words say?
They're the same. The words are equal, and the order is lost.
:::
::: ask What makes two word vectors similar?
The words appear in similar surroundings. It isn't about spelling.
:::
::: try In the search engine add the page "holidays begin on friday" and ask "when do i pay the fees". Which page comes, and which word decided it?
The first page, because of "fees". The word "pay" didn't help, since the page says "paid". Counting doesn't know that they belong together.
:::
