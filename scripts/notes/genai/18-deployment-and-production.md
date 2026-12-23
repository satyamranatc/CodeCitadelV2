# Going Live
> From a script to a real service: the parts, a streaming backend, caching, limits, speed, cost, watching it run, and changing it safely.
---
## Your kitchen and a restaurant
It works on your laptop, for you, on a good day. Now a thousand people come, some write nonsense, and on a Sunday night the model is down.

@art graph
{"nodes":["Browser","Your server","Sign-in and limits","Cache","Search your pages","Model A","Model B","Logs"],"links":[[0,1,""],[1,2,""],[2,3,""],[2,4,""],[4,5,""],[4,6,"if A is down"],[5,7,""],[6,7,""]]}
The model is one box out of eight. The others are what makes it a product.
@end

## The backend
The browser must never hold the key, so there is a server in between. With FastAPI, streaming takes only a few lines:

```python
from fastapi import FastAPI
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

app = FastAPI()

class Ask(BaseModel):
    question: str = Field(min_length=2, max_length=1000)

@app.post("/ask")
def ask(body: Ask):
    def pieces():
        stream = client.chat.completions.create(model=MODEL, stream=True, max_tokens=600,
            messages=[{"role": "system", "content": RULES}, {"role": "user", "content": body.question}])
        for part in stream:
            if part.choices:
                yield part.choices[0].delta.content or ""
    return StreamingResponse(pieces(), media_type="text/plain")
```

`client` and `MODEL` come from chapter 8, and `RULES` is your system message. Small things with a large effect: `max_length` stops someone from sending you a whole book, and `max_tokens` stops the model from writing one.

In a real app you also check who is asking, *before* the model is called.

## Limits
One user with a script can use up your whole month in a night. So count for each person.

```run
from collections import defaultdict

used = defaultdict(list)
def allowed(user, now, most=3, seconds=60):
    used[user] = [t for t in used[user] if now - t < seconds]
    if len(used[user]) >= most:
        return False
    used[user].append(now)
    return True

for t in (0, 5, 10, 15, 70):
    print(f"second {t:>2}: {'ok' if allowed('ravi', t) else 'please wait a minute'}")
```

On a real server keep the count in a database or in Redis. With several servers, each would otherwise count on its own. Also set a spending limit at the provider. That's your last net.

## Don't ask twice: caching
The cheapest call is the one that never happens.

@art compare
{"left":{"title":"Your own cache","sub":"The same question again","points":["Save the answer with the question as the key","Costs nothing, comes at once","Only for answers that are the same for everybody","Must expire when the facts change"]},"right":{"title":"Prompt caching","sub":"The same beginning again","points":["The provider keeps the worked-out start","Much cheaper, and a quicker start","Put fixed parts first, changing parts last","One changed letter early on, and it's lost"]}}
The second is the KV cache from chapter 4, kept between calls.
@end

@art budget
{"name":"The right order for prompt caching","parts":[["Rules",26,"never change, so they come first"],["Examples",24,"never change"],["Documents",26,"the same for this chat"],["The talk",14,"grows at the end"],["New question",10,"different every time"]]}
A date or a name in the very first line breaks the cache for everything after it.
@end

## Fast, and fast in feeling
Two numbers count: the time to the **first** word, and the words per second after that.

| Slow at | Try |
|---|---|
| First word | A shorter prompt, prompt caching, a smaller model |
| The whole answer | Ask for a shorter one, a quicker model |
| Several calls in a row | Run those that don't need each other side by side |
| Feels slow | Stream, and say what is happening: “Reading 3 pages” |

Work that nobody waits for, such as marking 30 exams, goes into a **queue**. The user gets an answer at once, and the rest happens afterwards.

@art talk
{"who":["Student","Server","Queue","Model"],"says":[[0,1,"hands in the exam"],[1,2,"30 answers to mark"],[1,0,"Got it! Results soon"],[2,3,"one after another"],[3,2,"marks"],[2,0,"Your result is ready"]]}
The student is free after one second. If the model is busy, the queue simply waits.
@end

## Cost
Sort the questions first. Most are easy, and a small model can answer them.

```run
small, large = 0.02, 0.60     # rupees for one answer, invented
n = 10_000
everything_large = n * large
with_router = n * small * 0.1 + n * 0.85 * small + n * 0.15 * large
print(f"all with the large model:  ₹{everything_large:,.0f}")
print(f"15% large, the rest small: ₹{with_router:,.0f}")
print(f"saved: {1 - with_router / everything_large:.0%}")
```

The first part of the sum is the sorting itself, which is another small call. After that the order is: shorter prompts, caching, shorter answers. Changing the provider comes last.

## When the model is down
It will be. Decide *now* what happens then.

@art flow
{"items":[["Model A","Wait at most 20 seconds"],["Once more","After a short pause. Many failures are only hiccups"],["Model B","From another provider, so both are rarely down together"],["An honest message","And keep the question, so nobody has to type it again"]]}
Go down only as far as you must. An honest “please try again in a minute” is far better than an endless spinner.
@end

Everything without AI must go on working. If the AI marks exams, a teacher must still be able to mark by hand.

## Watch it
With normal software an error is red. Here a wrong answer looks just like a right one. So write down for each call: which version of the prompt, the model, tokens, time, cost, and whether the user was happy. Take care with the text itself, because it may be private.

@art years
{"items":[["Daily","Cost, errors, speed","A sudden jump is the first sign of trouble"],["Weekly","Read 20 conversations","With your own eyes. Nothing replaces this"],["Monthly","Add bad cases to the test set","And run the whole set again"],["New model","Run the test set before you change","Quick, because you have it ready"]]}
This is the work after the launch, and it never quite ends.
@end

## Changing it safely
A prompt is code. Keep it in git, with a version. Name the exact model, not “latest”, so it doesn't change overnight.

And don't give a change to everybody at once:

```run
import hashlib

def group(user, percent):
    n = int(hashlib.sha256(user.encode()).hexdigest(), 16) % 100
    return "new" if n < percent else "old"

users = [f"user{i}" for i in range(1000)]
for p in (5, 25, 100):
    print(f"{p:>3}% planned -> {sum(group(u, p) == 'new' for u in users)} of 1000 get the new prompt")
print("user7 always gets the same:", group("user7", 25), group("user7", 25))
```

5% first. If the numbers stay good, then more. If not, go back, and only a few noticed.

## The packing
**Docker** puts your program and everything it needs into one box that runs the same everywhere.

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

The key does *not* go into the box. It comes in as an environment variable when the box starts.

::: mistake
Launching to everybody on the day it works for the first time. Start with ten friendly people for two weeks. They will ask things you would never have thought of, and these become your best tests.
:::

::: remember
Server in the middle, limits for each person, cache what repeats, stream, a plan B, and read real conversations each week.
:::

### A "stupid" question: what happens if somebody asks ten thousand questions in one night?
You pay for them. So before the first guest comes: a limit per person, an upper limit for the month, an alarm. Set all of this up *before* you share the link.

## Check yourself
::: ask Why do fixed parts of the prompt go first?
Prompt caching only works for the same beginning. If something changes early, everything after it must be worked out again.
:::
::: ask The bill doubled over night. Where do you look?
Is one user or script sending very many requests? Did prompts get longer, or the history grow? Is an agent going round in circles? Logs with tokens for each user and feature answer that in minutes.
:::
::: ask Why should you write down the exact model name?
“Latest” can change without you. Then your answers change too, and no test has told you.
:::
