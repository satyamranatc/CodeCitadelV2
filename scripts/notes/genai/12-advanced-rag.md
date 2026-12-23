# Making RAG Good
> Search with words and meaning together, sort the results again, rewrite the question, let the model search by itself, and measure whether it helped.
---
## A demo is easy, trust is hard
A first RAG takes an afternoon and answers perhaps seven questions out of ten. The other three are the reason this chapter exists.

Add one improvement at a time, in this order, and measure after each. Most projects need only the first two.

@art stairs
{"items":[["Both","Search with words and with meaning"],["Sort","Let a careful model sort the results again"],["Rewrite","Turn the question into a better one"],["Agent","Let the model search until it has enough"]],"up":"do this first","over":"only if needed"}
Every step costs time and money for each question. Don't climb higher than you must.
@end

## Search with both
Meaning finds “refund” when you type “money back”. Words find “ERR-4012”, exactly. Each is strong where the other is weak.

We measured it with one small embedding model and the question “how do I pay my fees”:

| Page | Meaning | Shares a word? |
|---|---|---|
| Payment can be made by UPI at the front desk | **0.41** | no |
| The fee for Python is 12,000 rupees | 0.34 | almost |
| Error code 4012 means the card was refused | 0.15 | no |

Good. Now search for just “4012”. Meaning does find the error page first, with 0.57. But among hundreds of error codes, all of them look alike to it. Word search takes the right one at once.

**BM25** is the classic word search. It counts matching words, and a rare word counts more than a common one.

@art graph
{"nodes":["Question","Search by meaning","Search by words","Join the two lists","Top 20"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,3,""],[3,4,""]]}
This is hybrid search. Two searches run side by side.
@end

### Joining two lists
The scores can't be added. 0.41 and 17.3 aren't the same kind of number. So forget the scores and use the **places**. First place gives the most points. That is **reciprocal rank fusion**, RRF.

```run
meaning = ["payment by UPI", "fee table", "refund rules", "library times"]
words   = ["fee table", "late fee", "payment by UPI"]

points = {}
for ranking in (meaning, words):
    for place, page in enumerate(ranking, 1):
        points[page] = points.get(page, 0) + 1 / (60 + place)
for page, p in sorted(points.items(), key=lambda x: -x[1]):
    print(f"{p:.4f}  {page}")
```

A page that is fairly good in both lists beats one that is great in only one. The 60 keeps first place from being worth too much.

## Sort again, carefully
The first search is quick but shallow. It pressed every page into one list of numbers long before it knew your question. A **reranker** reads the question and the page *together*, so it can judge much better. It is also slower, so it only gets a few.

@art funnel
{"items":[["1,00,000 chunks","everything you have"],["Top 50","quick search, words and meaning"],["Top 5","the reranker reads each with the question"],["One answer","the model reads only five"]]}
Wide and quick first, narrow and careful later. The same pattern as choosing from a pile of job applications.
@end

::: class
Two hundred people apply for a job. First you flip through and take out twenty: that's the quick search. Then you read those twenty slowly with the job in mind: that's the reranker. Nobody reads two hundred slowly, and nobody hires after flipping.
:::

## Rewrite the question
People ask badly, especially in the middle of a chat: “And for SQL?” Searched alone, that finds nonsense.

@art turns
{"sends":[{"name":"The chat","says":[["you","What does the Python course cost?"],["model","₹12,000."],["you","And for SQL?"]]},{"name":"Searched as it is","says":[["tool","“And for SQL?” finds pages about SQL commands"]]},{"name":"Rewritten first","says":[["tool","“What does the SQL course cost?” finds the fee table"]]}]}
A small, quick model can do the rewriting. This is the most useful fix for chatbots.
@end

Two more ways, for when that isn't enough:

- **Several questions.** Write three versions of the question, search with all, and join the lists with RRF.
- **Split it.** “Is Python or SQL cheaper, and which is shorter?” becomes four small searches.

## Small to find, large to read
Small chunks are found well, but the model understands more from a large one. Have both: search in the small ones, and hand over the bigger part they belong to.

@art nest
{"layers":[["The section, about 1,200 tokens: this goes to the model","Fee rules 2026"],["The chunk, about 200 tokens: this is searched","Refunds are possible in the first week only."]]}
You search with a fine net and then pull up the whole bucket.
@end

## Let the model search by itself
Until now your code searched once, always. In **agentic RAG** the search is a *tool*. The model decides whether, what and how often.

@art graph
{"nodes":["Question","Do I need to look it up?","Search","Is this enough?","Answer with sources"],"links":[[0,1,""],[1,2,"yes"],[2,3,""],[3,2,"no, search again"],[3,4,"yes"]]}
Good for questions with several parts. Slower and harder to predict, so set a limit, for example four searches.
@end

There is also **GraphRAG**. It first builds a map of people, places and how they are connected. That helps with questions about the whole, such as “What are the main complaints this year?”, where no single chunk holds the answer. Building the map is expensive.

## Does it work? Measure
“It feels better” is not a result. Look at three things, one on each side of this triangle:

@art triad
{"corners":["Question","Pages found","Answer"],"sides":["Are these the|right pages?","Is every claim|in the pages?","Does it answer|the question?"]}
Left side bad: fix the search. Bottom bad: fix the prompt, or the model is inventing. Right side bad: it talks past the question.
@end

Collect about 30 real questions, and write down which page has the answer. Then you can measure the search alone, without any LLM:

```run
right = {"q1": "fees p1", "q2": "fees p2", "q3": "rules p4", "q4": "faq p1"}
found = {"q1": ["fees p1", "faq p3", "rules p1"], "q2": ["faq p1", "fees p2", "rules p2"],
         "q3": ["rules p1", "rules p2", "faq p2"], "q4": ["faq p1", "faq p2", "fees p1"]}

hits = [q for q in right if right[q] in found[q]]
recall = len(hits) / len(right)
mrr = sum(1 / (found[q].index(right[q]) + 1) if q in hits else 0 for q in right) / len(right)
print(f"recall@3: {recall:.0%}  (right page among the first three)")
print(f"MRR: {mrr:.2f}  (1.00 would mean: always in first place)")
print("look at:", [q for q in right if q not in hits])
```

The last line is the most useful. Go and read q3. One failure you understand is worth more than any average.

For the other two sides you can let a second model be the judge: give it the pages and the answer, and ask, “Is every claim supported? Quote the line.” Check some of its judgements yourself first. Chapter 17 says more.

::: mistake
Adding reranking, three questions, a graph and an agent on the first day. Now it is slow, dear, and when it's wrong you don't know where. Add one thing, measure, keep it or throw it out.
:::

::: remember
Both searches, then sort again, then rewrite the question. And measure the search alone before you blame the model.
:::

### A "stupid" question: my answers are bad. Shall I take a better model?
First look at which pages it *found*. If the right one isn't there, the cleverest model can't help. Most of the time it's the search, not the thinking.

## Check yourself
::: ask Why isn't the reranker used for all chunks?
It has to read the question with every chunk, which is far too slow for a hundred thousand. So a quick search first picks about fifty.
:::
::: ask Recall is 95%, but users still complain about wrong answers. Where do you look?
The search is fine. Look at the prompt, at whether the model keeps to the pages, at the order and number of chunks, and at whether the files themselves are out of date.
:::
::: try In the RRF example, add “late fee” to the `meaning` list in last place. What changes?
It is now in both lists, so its points almost double and it moves far ahead of the pages that stand in only one.
:::
