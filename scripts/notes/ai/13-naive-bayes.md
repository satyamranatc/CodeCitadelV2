# Naive Bayes
> How a spam filter thinks. Counting words, turning them into chances, the naive idea that makes it work, and the small trick that saves it from zero.
---
## A letter arrives
"Congratulations, you won a free prize." You haven't opened it, and you already know. Why? Not because of one rule. You have seen words like *free*, *won* and *prize* in hundreds of bad mails, and hardly ever in a mail from your sister.

**Naive Bayes** does just that. It counts, and then it compares two stories: how likely is this mail if it's spam, and how likely is it if it's normal?

## Bayes, with counting only
A formula scares people here, so let's count first. Out of 100 mails, 40 are spam. The word "free" is in 24 of the spam mails, and in 3 of the normal ones.

A mail arrives with the word "free". How likely is it spam?

@art funnel
{"items":[["100 mails","40 spam, 60 normal"],["27 mails","have the word “free”: 24 spam and 3 normal"],["24 of 27","are spam, which is 89%"]]}
Keep only the mails with the word, then count again. That is all of Bayes' rule.
@end

We began with 40%. After one word we are at 89%. Each new fact moves the belief. In symbols:

`P(spam | free) = P(free | spam) × P(spam) / P(free)`

```run
p_spam = 40 / 100
p_free_if_spam = 24 / 40
p_free = 27 / 100
print(round(p_free_if_spam * p_spam / p_free, 2))
```

The belief before is called the **prior**. The belief after is the **posterior**.

## The naive part
A real mail has many words. How often have you seen a mail with exactly these twelve? Never. So you can't count it.

Naive Bayes makes a brave simplification. It pretends that the words have nothing to do with each other, and simply multiplies their chances.

That's wrong, of course. "Prize" comes more often when "won" is there. That is why it is called naive. But we only want to know *which* story is more likely, and for that it works surprisingly well.

```run
from collections import Counter

spam = ["win free prize now", "free money win", "claim your free prize"]
normal = ["lunch at home now", "are you home", "your notes for class", "class at nine"]
count = {"spam": Counter(" ".join(spam).split()), "normal": Counter(" ".join(normal).split())}
mails = {"spam": len(spam), "normal": len(normal)}
words = set(count["spam"]) | set(count["normal"])

def judge(text):
    score = {}
    for kind in count:
        total = sum(count[kind].values())
        s = mails[kind] / 7                                        # the prior
        for w in text.split():
            s *= (count[kind][w] + 1) / (total + len(words))       # each word, plus one
        score[kind] = s
    return {k: round(v / sum(score.values()), 2) for k, v in score.items()}

for t in ["free prize", "home for lunch", "your class now"]:
    print(f"{t:<16}", judge(t))
```

You have just written a spam filter. Real ones were built like this for years.

## Why plus one?
The word "lunch" was never in a spam mail. Its chance there is 0. And 0 times anything is 0. So a spammer writes "free free free money lunch", and one innocent word wipes out everything else.

Adding 1 to every count fixes that. No word is ever impossible, only rare. This is **Laplace smoothing**, and in scikit-learn it's the `alpha` knob.

::: mistake
Multiplying hundreds of small chances. The result becomes so small that the computer rounds it to 0. The libraries add logarithms instead, which gives the same order without the problem.
:::

## With scikit-learn
`CountVectorizer` turns text into a table: one row for each mail, one column for each word.

```run
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.pipeline import make_pipeline

texts = ["the food was lovely", "lovely place and kind people", "cold food and rude waiter",
         "never again so rude", "great tea great people", "waited an hour for cold tea"]
feeling = ["good", "good", "bad", "bad", "good", "bad"]

m = make_pipeline(CountVectorizer(), MultinomialNB()).fit(texts, feeling)
for t in ["kind waiter lovely tea", "cold and rude", "not lovely"]:
    print(f"{t:<24} {m.predict([t])[0]:<5} {m.predict_proba([t]).max():.2f}")
```

Look at the last one. "Not lovely" is judged good, since the model only sees a bag with words in it. It doesn't know the order, and it never met "not". Chapter 33 on text goes on from here.

## Three kinds
| Name | Your features are | Example |
|---|---|---|
| `MultinomialNB` | counts | words in a text |
| `BernoulliNB` | yes or no | does the word occur? |
| `GaussianNB` | measured numbers | height, sugar level |

For numbers it doesn't count. It keeps the mean and spread of each group, and asks how well a value fits the bell curve.

## When to use it
It's very fast, needs few examples, and doesn't mind thousands of columns. So it's an excellent first model for text.

Its weakness: the chances it gives are often far too sure, like 0.999, because it counts the same hint several times. Trust the order, not the exact number.

::: remember
Count how common each feature is in each group, multiply, and see which group explains the example better.
:::

### A "stupid" question: "naive" means a bit silly. Why use a silly model?
It pretends that words have nothing to do with each other. That's wrong, everyone knows it, and still it finds spam very well. Useful and true are two different things.

## Check yourself
::: ask What is naive about it?
It pretends that the features don't influence each other.
:::
::: ask 1 person in 1,000 has an illness. A test finds every sick person, but is also wrong for 1% of healthy people. Your test is positive. How worried should you be?
Out of 1,000 people about 1 is sick and 10 healthy ones get a false alarm. So it's about 1 in 11, or 9%. The prior matters a lot, and even doctors get this wrong.
:::
::: ask Why does a word that was never seen in spam not give a chance of 0?
Because of Laplace smoothing: every count starts at one.
:::
::: try In the spam program, take the `+ 1` away and judge "free lunch prize".
Both kinds get a word that they have never seen, so both scores become 0, and Python stops because it divides 0 by 0. With the plus one it says spam.
:::
