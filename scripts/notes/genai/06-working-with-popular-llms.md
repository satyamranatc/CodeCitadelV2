# Choosing and Running a Model
> Open and closed models, small and large ones, how to test them on your own work, and how to run one on your laptop with Ollama.
---
## There is no best model
New models come out almost every month, so a list of winners would be old before you finish reading it. What lasts is *how to choose*.

Think of vehicles. A truck, a scooter and a bus are all good. The question is what you carry, how far, and what you can pay.

@art triad
{"corners":["Quality","Speed","Price"],"sides":["big models:|good and slow","small models:|quick and cheap","paying more|for speed"]}
Usually you can get two corners easily. The third one has to give.
@end

## The big families
| Family | Made by | Can you download it? |
|---|---|---|
| **GPT** | OpenAI | No. The separate gpt-oss models, yes |
| **Claude** | Anthropic | No |
| **Gemini** | Google | No. Its small sister Gemma, yes |
| **Llama** | Meta | Yes, under Meta's own licence |
| **Qwen** | Alibaba | Most of them |
| **DeepSeek** | DeepSeek | Yes |
| **Mistral** | Mistral AI | Many of them |

Every family has sizes. A small one for quick, simple jobs, a middle one for daily work, and a large one for hard thinking. Choosing the **size** matters more than choosing the family.

## Closed, or open weights?
With a **closed** model you send text to the company's computers and get an answer. With **open weights** you can download the file of numbers and run it where you like.

@art compare
{"left":{"title":"Closed, through an API","sub":"Like eating in a restaurant","points":["Start in five minutes","Often the strongest models","You pay for each token","Your text leaves your computer","The company can change or stop a model"]},"right":{"title":"Open weights, on your machine","sub":"Like cooking at home","points":["Your text can stay with you","No price per token, but you need the machine","It doesn't change unless you change it","You can fine-tune it","You are the one who keeps it running"]}}
There is a third way: companies such as Groq and Together run open models for you, and you use them like an API.
@end

::: mistake
“Open weights” is not always “open source”. You get the numbers, but often not the training data. And some licences have limits, so read the licence before you sell something built on it.
:::

## How big a model can your computer hold?
The model has to fit in memory. A quick rule: billions of parameters × bytes for each parameter = gigabytes.

```run
for name, billions in [("1B", 1), ("8B", 8), ("70B", 70)]:
    sizes = [f"{bits}-bit {billions * bits / 8:>5.1f} GB" for bits in (16, 8, 4)]
    print(f"{name:>4}:", " | ".join(sizes))
```

Storing each number with fewer bits is called **quantization**.

@art rounding
{}
The same wave with less and less detail. At 8 bits you hardly see the difference. At 4 bits it's rough, but the shape is still there.
@end

That is how an 8B model fits on a laptop with 16 GB. You also need some memory for the context, so leave room.

::: class
It's a photo sent on WhatsApp. The file is much smaller, and on the phone you can't tell. Only when you zoom in, or print it on a poster, do you see what is missing.
:::

## Run one on your own laptop
**Ollama** makes this easy. Install it from ollama.com, then:

```bash
ollama run gemma3:1b
```

The first time it downloads about 800 MB. Then you can chat in the terminal, even without internet. Other useful commands:

```bash
ollama list
ollama show gemma3:1b
ollama rm gemma3:1b
```

For your programs, Ollama also opens a door on your own computer, at port 11434:

@art talk
{"who":["Your code","Ollama","Model file"],"says":[[0,1,"question"],[1,2,"load it once"],[1,1,"works out tokens"],[1,0,"answer, piece by piece"]]}
The same shape as a paid API, but the cable never leaves your laptop.
@end

```python
import json, urllib.request

body = {"model": "gemma3:1b", "stream": False,
        "messages": [{"role": "user", "content": "Give me one tip for learning SQL."}]}
req = urllib.request.Request("http://localhost:11434/api/chat", json.dumps(body).encode())
print(json.loads(urllib.request.urlopen(req).read())["message"]["content"])
```

Try the same question on a 1B model and an 8B model. You will *feel* what size buys: the small one is quick and writes nicely, but it makes more mistakes with facts and with several steps.

## Reading the scoreboards
Companies show **benchmarks**: tests for knowledge, maths, code and so on. They are useful for sorting out the weak ones. Don't choose by them alone.

- A test question may have been in the training text. Then the model remembers it and doesn't solve it.
- The test is about *their* questions, not yours.
- Two points more on a table is often less than you would notice.

## Test on your own work
This takes an evening and is worth more than any scoreboard.

@art flow
{"items":[["Collect 20 real questions","From your users or your own work. Include some nasty ones."],["Write down what a good answer needs","One line each, before you see any answer"],["Run them through 3 models","One small, one middle, one large"],["Mark them without names","Hide which model wrote what"],["Take the cheapest one that passes","And keep the 20 questions for the next new model"]]}
Keep this set. When a new model comes out, you need ten minutes instead of a discussion.
@end

```run
marks = {"small": [1,1,0,1,1,1,0,1,1,1], "middle": [1,1,1,1,1,1,0,1,1,1], "large": [1,1,1,1,1,1,1,1,1,1]}
rupees_per_1000 = {"small": 9, "middle": 60, "large": 450}
need = 0.85
for name, m in marks.items():
    score = sum(m) / len(m)
    print(f"{name:<7} {score:.0%} right, ₹{rupees_per_1000[name]} for 1,000 answers", "<- enough" if score >= need else "")
```

The prices here are invented, but the pattern is real. The large one is the best, the middle one is good enough, and it costs far less.

## Which one first?
@art graph
{"nodes":["What is the job?","May the text leave your computer?","Run an open model yourself","Is it simple? Sorting, short texts","Small model","Middle model, then test"],"links":[[0,1,""],[1,2,"no"],[1,3,"yes"],[3,4,"yes"],[3,5,"no"]]}
Go to a large or a reasoning model only when your own test shows that you need it.
@end

A good app often uses several: a small one to sort the questions, a larger one for the hard few. Our own site does this too. If one model is busy, the next one takes over.

::: remember
Choose the size before the family. Test on your own 20 questions. Take the cheapest one that passes.
:::

### A "stupid" question: shall I take the biggest, to be safe?
Would you take a truck to buy milk? For sorting emails a small one is enough. It's faster and costs a fraction. Try the small one first, with twenty of your own examples.

## Check yourself
::: ask How much memory does a 7B model need at 4 bits, roughly?
7 × 4 / 8 = 3.5 GB for the numbers, plus some room for the context. About 5 GB is a safe guess.
:::
::: ask A clinic wants to summarise patients' letters. What speaks for an open model?
The letters can stay on the clinic's own machine. That may matter more than having the very strongest model. They would still have to look after the machine and its security.
:::
::: ask Why can a model with a great benchmark score be bad for you?
Its test may look nothing like your questions, and some test questions may have been in its training text.
:::
