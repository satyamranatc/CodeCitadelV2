# Searching by Meaning
> Why keyword search misses good answers, how embeddings fix it, how a vector database finds neighbours fast, and how to build one with Chroma.
---
## When the words don't match
A student types “my laptop won't turn on”. The help page says “battery is dead and the notebook will not boot”. Not one useful word is the same, so a normal search finds nothing.

You already know the cure from chapter 2. Turn both into embeddings, and look for **neighbours** on the map.

@art map
{"points":[["battery is dead",92,40,0],["won't boot",52,128,0],["cake recipe",286,206,2],["laptop bag",268,92,1],["fees and dates",104,218,3]],"ask":["won't turn on",158,134],"near":[0,1],"h":250}
The question lands in the “broken laptop” street. The closest pages win, whatever words they use.
@end

Real scores, from a small model that runs on a laptop:

| The page | Score for “My laptop won't turn on” |
|---|---|
| Battery is dead and the notebook will not boot | **0.67** |
| The laptop bag comes in three colours | 0.25 |
| How to bake a chocolate cake | 0.14 |

The bag shares the word “laptop” and still loses. That is searching by meaning, also called **semantic search**.

## Sentences, not only words
In chapter 2 every token had a list. For search we want **one list for a whole piece of text**. An embedding model reads the text, lets the words listen to each other, and sums the result up in a single list, with 384, 768 or 1,536 numbers for example.

@art graph
{"nodes":["A paragraph of 200 words","Embedding model","[0.04, -0.12, 0.31, ...]"],"links":[[0,1,""],[1,2,"always the same length"]]}
Two words or two hundred, the list has the same length, so everything can be compared.
@end

Two rules to write on the wall:

1. **One model for both sides.** The pages and the question must go through the same embedding model. Another model has another map.
2. **Change the model, and do it all again.** Old lists are worthless on the new map.

## Finding the nearest
The simplest way compares the question with every page:

```run
from math import sqrt

def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (sqrt(sum(x * x for x in a)) * sqrt(sum(y * y for y in b)))

pages = {
    "Battery is dead":     [0.9, 0.8, 0.1],
    "Laptop bag colours":  [0.8, 0.1, 0.2],
    "Chocolate cake":      [0.0, 0.1, 0.9],
}
question = [0.9, 0.7, 0.0]   # "won't turn on"
best = sorted(pages, key=lambda p: cosine(question, pages[p]), reverse=True)
for p in best:
    print(f"{cosine(question, pages[p]):.2f}  {p}")
```

For ten thousand pages this is perfect, and you need no special database. For a hundred million it's too slow.

## Faster: ask fewer
To find a house in Indore, you don't compare your address with every house in India. First the state, then the city, then the street.

The most popular index, **HNSW**, works like that. It links every point with its neighbours, and puts thinner and thinner floors on top.

@art floors
{}
Begin on the top floor with few points and long jumps. Go down when you can't get closer. On the ground floor, take the last small steps.
@end

| Way | How it works | Good for |
|---|---|---|
| **Flat** | Compare with everything. Always exact | Up to some tens of thousands |
| **IVF** | Sort into groups first, search only the closest groups | Very large sets, less memory |
| **HNSW** | Walk from neighbour to neighbour | Most apps: very quick, needs more memory |

The price is that HNSW may miss the very best match once in a while. It is an **approximate** search. You can tell it to look longer, and then it misses less.

@art curve
{"x":"how long it looks","y":"how many true matches it finds","lines":[{"name":"found","points":[[0,42],[10,68],[25,84],[50,93],[100,98]]}],"marks":[[25,"a good place"]]}
A sketch of the trade. The first little bit of patience brings the most.
@end

## What a vector database adds
Finding neighbours is only one job. You also have to save the text with it, change and delete pages, and filter.

@art graph
{"nodes":["Question","To a list of numbers","Filter: only class 12","Nearest neighbours","Top 3 pages with their source"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""]]}
The filter uses facts, such as the class, the date or the owner. Numbers for meaning, facts for limits.
@end

The facts beside each page are **metadata**. They matter for privacy too. If a page belongs to one student, the filter must say so in *your* code, on the server. Don't ask the model politely to ignore other people's pages.

## Build one
Chroma is a small vector database that runs inside your Python program. It brings an embedding model along.

```bash
pip install chromadb
```

```python
import chromadb

db = chromadb.Client()
notes = db.create_collection("notes", metadata={"hnsw:space": "cosine"})
notes.add(
    ids=["1", "2", "3"],
    documents=["Fees must be paid before the 10th of each month.",
               "The library opens at 9 in the morning.",
               "Python classes are on Monday and Thursday."],
    metadatas=[{"file": "fees.pdf"}, {"file": "rules.pdf"}, {"file": "timetable.pdf"}],
)
found = notes.query(query_texts=["When is the last date to pay?"], n_results=2)
for text, meta, far in zip(found["documents"][0], found["metadatas"][0], found["distances"][0]):
    print(round(far, 2), meta["file"], text)
```

```text
0.39 fees.pdf Fees must be paid before the 10th of each month.
0.77 rules.pdf The library opens at 9 in the morning.
```

Look closely. These are **distances**, so *smaller is better*. And something always comes second, even if it has nothing to do with the question. A vector search never says “nothing found”. You have to set a limit yourself.

`chromadb.Client()` forgets everything when the program ends. Use `chromadb.PersistentClient(path="my_db")` to keep it on disk.

## Which database?
| You have | Take |
|---|---|
| A project to learn with | Chroma, or a plain Python list |
| PostgreSQL already | Its extension **pgvector** |
| MongoDB Atlas already | Its vector search |
| Many millions of pages | Qdrant, Milvus, Weaviate or Pinecone |
| Only the search, no database | FAISS, a library from Meta |

If you have a database already, look there first. One system less to look after.

## Where meaning fails
Semantic search has blind spots. Know them before your users find them.

- **Codes and names.** “ERR-4012” and “ERR-4021” look nearly the same to it. In our test the pair scored 0.64.
- **Not.** “I like this course” and “I do not like this course” scored **0.81**. Same topic, opposite meaning.
- **Very short questions.** “Timing?” could mean anything.

::: mistake
Throwing out keyword search because meaning is newer. For codes, names and exact phrases, the old way is better. Good systems use both, and chapter 12 shows how.
:::

::: remember
Same model for pages and questions. Nearest neighbours win. Filters are for facts and privacy. And there is always a nearest one, even when nothing fits.
:::

### A "stupid" question: why not simply search for the word?
Do, whenever it's a name or an order number! Meaning helps when people say it differently from you: "won't turn on" and "will not boot". The best search does both.

## Check yourself
::: ask You switch to a better embedding model but only use it for new pages. What happens?
The old and the new lists come from different maps, so comparing them means nothing. All pages must be embedded again.
:::
::: ask Why does HNSW sometimes miss the best match, and why do we accept that?
It only looks at a small part of the points. In return it is many times faster. If it finds 98 of 100 true neighbours, hardly any user will notice.
:::
::: try Write down five sentences about your own day. Ask a question with none of the same words and guess which sentence should win. Then test it with Chroma.
If it surprises you, look at the second and third result too. You will start to see how the map thinks.
:::
