# RAG: Let It Look Things Up
> Give a model your own documents: cutting them up, finding the right pages, writing the prompt, showing the source, and the mistakes everyone makes first.
---
## The open-book exam
Ask a model about your institute's fee rules, and it can only guess. Those rules were never in its training text. And even things it did read, it remembers like a book from years ago.

**RAG**, retrieval-augmented generation, changes the exam. First *your* program finds the right pages. Then the model answers with the pages in front of it.

@art compare
{"left":{"title":"Without RAG","sub":"Closed book","points":["Answers from memory","Doesn't know your files","Knowledge stops at a date","No source to check"]},"right":{"title":"With RAG","sub":"Open book","points":["Answers from pages you chose","Knows your files","Change the file, and the answer changes","Can show file and page"]}}
The model stays exactly the same. Only the desk in front of it is different.
@end

::: class
A new person at the front desk doesn't know the rules yet. You don't send them to college. You give them the folder and say: “Look it up, and if it isn't in there, say that you'll ask.” That is the whole of RAG.
:::

## Two halves
Half of the work is done once, before anybody asks. The other half happens for every question.

@art rag
{}
Upper row: prepare the library. Lower row: answer one question.
@end

When something goes wrong later, first ask *which half* it is.

## Half one: prepare the pages
### Get clean text
Sounds dull, and decides everything. PDFs bring headers on every page, broken tables and two columns mixed together. Scanned pages have no text at all and need **OCR**, reading letters from a picture.

Open ten extracted pages and read them *yourself*. If you can't follow them, the model can't either.

### Cut it into chunks
A 60-page file is too much to hand over, and one embedding for 60 pages would be a grey mix of all topics. So you cut it into **chunks**.

@art chunks
{}
The pieces overlap a little. A rule that stands on a border is then complete in at least one of them.
@end

How big? Both extremes hurt:

@art curve
{"x":"size of a chunk","y":"how well the right one is found","lines":[{"name":"found","points":[[2,22],[15,58],[32,84],[46,90],[62,78],[80,52],[98,30]]}],"marks":[[46,"200 to 500 tokens"]]}
Too small loses the meaning: “It costs ₹500.” What does? Too large mixes topics. The curve is a sketch, so try it with your files.
@end

Better than a fixed size is cutting where the text itself has a break: first at headings, then at paragraphs, then at sentences.

```run
def chunks(text, size=110, overlap=1):
    parts, now = [], []
    sentences = [s.strip() + "." for s in text.replace("\n", " ").split(".") if s.strip()]
    for s in sentences:
        if now and len(" ".join(now + [s])) > size:
            parts.append(" ".join(now))
            now = now[-overlap:]           # take the last sentence along
        now.append(s)
    return parts + [" ".join(now)]

rules = """Fees are due on the 10th. A late fee of 200 rupees is added after that.
Scholarship students pay half. Refunds are possible in the first week only.
Ask at the front desk for the form."""
for n, c in enumerate(chunks(rules), 1):
    print(n, c)
```

### Give each chunk its papers
Save where it came from: file, page, heading, date, and who may read it. Without that you can't show a source, and you can't keep things private.

One small trick helps a lot: write the title into the chunk. “Fee rules 2026, refunds: Possible in the first week only” is found far more easily than “Possible in the first week only”.

## Half two: answer a question
Find the closest chunks, put them in the prompt, and ask. Here is the whole thing in miniature, with word matching in place of embeddings, so you can run it here:

```run
import re

library = [
    ("fees.pdf, page 1", "Fees are due on the 10th of each month. After that a late fee of 200 rupees is added."),
    ("fees.pdf, page 2", "Refunds are possible in the first week only."),
    ("rules.pdf, page 4", "The library opens at 9 in the morning and closes at 8."),
]
SMALL = {"the", "is", "a", "of", "in", "on", "at", "and", "are", "what", "when", "how", "i", "do", "my"}
words = lambda s: set(re.findall(r"[a-z0-9]+", s.lower())) - SMALL

def find(question, k=2):
    scored = [(len(words(question) & words(text)), source, text) for source, text in library]
    return [x for x in sorted(scored, reverse=True) if x[0] > 0][:k]

def prompt(question):
    pages = "\n".join(f"[{i}] ({src}) {text}" for i, (_, src, text) in enumerate(find(question), 1))
    return f"""Answer only from the pages. Put the number of the page after each fact, like [1].
If the pages don't contain the answer, say: "I couldn't find that in the documents."

<pages>
{pages or "(nothing found)"}
</pages>

Question: {question}"""

print(prompt("When are my fees due?"))
```

Three lines in that prompt do the work:

1. **Only from the pages.** It shouldn't mix in old memories.
2. **The number after each fact.** A person can check it.
3. **A way out.** If “I couldn't find that” is allowed, it guesses far less.

## The journey of one question
@art talk
{"who":["Student","Your app","Search","Model"],"says":[[0,1,"When are fees due?"],[1,2,"find similar chunks"],[2,1,"3 chunks + sources"],[1,3,"rules + chunks + question"],[3,1,"On the 10th [1]"],[1,0,"answer + link to page 1"]]}
The model never touches your files. Your app decides what it may see.
@end

## Which half failed?
Your first RAG will give some bad answers. Don't change the prompt blindly. Print the chunks that were found, and read them.

@art graph
{"nodes":["A wrong answer","Was the right chunk found?","Is it in the library at all?","Was it in the prompt and ignored?","Fix loading or cutting","Fix the search","Fix the prompt or model"],"links":[[0,1,""],[1,2,"no"],[1,3,"yes"],[2,4,"no"],[2,5,"yes"],[3,6,""]]}
In practice the search is to blame far more often than the model.
@end

| What you see | Likely cause |
|---|---|
| “I couldn't find it”, but it's there | Bad text from the PDF, or chunks too large |
| Mixes last year and this year | Old files still in the library. Filter by date |
| Right page, wrong number | A table was torn apart when cutting |
| Good for one question, bad for the next one | “And for SQL?” was searched without the talk before it |

## RAG, a long prompt, or fine-tuning?
@art graph
{"nodes":["What is missing?","Facts","A way of writing","Few pages: put them in the prompt","Many pages, or they change: RAG","Examples, then fine-tuning"],"links":[[0,1,""],[0,2,""],[1,3,""],[1,4,""],[2,5,""]]}
If everything fits into twenty pages, you don't need RAG at all. Just send the pages.
@end

::: mistake
“We'll fine-tune it on our documents, then it knows them.” Fine-tuning teaches style and habits well, and facts badly. And when a fee changes, you can't take the old one out again. For facts, use RAG.
:::

::: remember
Find first, then answer. Clean text, sensible pieces, sources, and permission to say “I don't know”.
:::

### A "stupid" question: why not just give it all our documents each time?
For ten pages, do exactly that. For ten thousand it doesn't fit, it's expensive, and it overlooks things. You don't take the whole library into the exam either, only the right three pages.

## Check yourself
::: ask Why do chunks overlap?
So that a sentence or rule standing on a border is complete in at least one chunk.
:::
::: ask A user asks something that isn't in any file. What should a good RAG system do, and what makes that possible?
It should say it couldn't find the answer. The prompt has to allow that, and the search should drop chunks that are too far away.
:::
::: ask Two customers' files are in one library. How do you keep them apart?
Save the owner with each chunk, and filter by the signed-in owner in your server code *before* the search. Never leave it to the prompt.
:::
::: try In the small example, ask “Can I get my money back?”. Why does it find nothing?
No word matches “Refunds are possible”. With embeddings it would be found. You have just seen, in one line, why chapter 10 exists.
:::
