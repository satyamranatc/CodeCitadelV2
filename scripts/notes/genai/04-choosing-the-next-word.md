# Choosing the Next Word
> Scores, softmax, temperature, top-k and top-p, the context window, the KV cache, and the real reason a model makes things up.
---
## The last step of the machine
The tower of layers is done. Out comes one score for every token in the vocabulary, perhaps 200,000 of them. The scores are called **logits**, and they can be any number.

**Softmax** turns them into chances that add up to 100%.

```run
from math import exp

scores = {"blue": 4.0, "teal": 3.2, "green": 1.9, "car": -2.0}
total = sum(exp(s) for s in scores.values())
for word, s in scores.items():
    print(f"{word:<6} score {s:>5} -> {exp(s) / total:.1%}")
```

A slightly higher score gets a much bigger share, and silly words get almost nothing. Almost. “car” is still possible.

## A real look inside
These are not made up. We asked Gemma 3, a small open model that runs on a laptop, to go on with two sentences.

@art chances
{"start":"Once upon a","sets":[{"items":[["time",87],["Time",3],["story",2],["tale",1],["dream",1]]}]}
Here it is almost certain. The other 6% is spread over thousands of words.
@end

@art chances
{"start":"My favourite colour is","sets":[{"items":[["blue",30],["teal",13],["turquoise",10],["a",4],["green",4]]}]}
Here it isn't sure, and that's right. There is no correct answer.
@end

Look at the difference. The model doesn't store “the answer”. It always has a spread of chances, sometimes sharp and sometimes flat. Then something must choose.

## Always take the best?
Taking the top token every time is called **greedy**. It is steady, but it tends to sound flat and can get stuck repeating itself. And the best first step isn't always the start of the best sentence.

So we usually throw a weighted dice: “blue” wins most often, “teal” sometimes.

## Temperature
**Temperature** changes the shape of the chances before the dice is thrown. Low makes the favourite even stronger. High gives the others a chance.

@art chances
{"start":"My favourite colour is","sets":[{"name":"Temperature 0.3","items":[["blue",92],["teal",6],["turquoise",2],["a",0],["green",0]]},{"name":"Temperature 1","items":[["blue",50],["teal",22],["turquoise",16],["a",7],["green",6]]},{"name":"Temperature 2","items":[["blue",34],["teal",22],["turquoise",19],["a",12],["green",12]]}]}
The same five words from the same model, at three temperatures. Only these five are counted here.
@end

The whole trick is one division:

```run
from math import exp

scores = [4.0, 3.2, 1.9]
for t in [0.3, 1.0, 2.0]:
    w = [exp(s / t) for s in scores]
    print(f"temperature {t}:", [f"{x / sum(w):.0%}" for x in w])
```

| You want | Temperature | Because |
|---|---|---|
| Facts, code, pulling out data | 0 to 0.3 | You want the same good answer again |
| Normal chat | 0.5 to 1 | Natural, not robotic |
| Names, poems, ideas | 1 to 1.3 | Surprise is welcome |

We asked the same small model for one line about rain in Indore. At 0 it gave the same line both times. At 1 we got “a gentle, soothing soak” and then “skies crackle with a soft, persistent patter”, where it also spelled Indore as “Indoro”. More freedom, more surprises, and also more mistakes.

::: mistake
“Temperature 0 makes it correct.” It makes it *steady*. If the likeliest answer is wrong, you now get the same wrong answer every time.
:::

Some reasoning models don't let you change the temperature at all. Check the page of the model you use.

## Top-k and top-p
Even with a sensible temperature, the long tail of silly words can be drawn once in a while. Two filters cut it off first.

@art chances
{"start":"The tea is","sets":[{"name":"No filter","items":[["hot",45],["sweet",25],["cold",15],["late",10],["seven",5]]},{"name":"Top-k = 2","items":[["hot",64],["sweet",36],["cold",0,"x"],["late",0,"x"],["seven",0,"x"]]},{"name":"Top-p = 0.85","items":[["hot",53],["sweet",29],["cold",18],["late",0,"x"],["seven",0,"x"]]}]}
Invented numbers. Top-k keeps a fixed count. Top-p keeps the best words until their shares reach 85%, then shares the chances out again.
@end

Top-p is the smarter one. After “Once upon a” it keeps a single word. After “My favourite colour is” it keeps many. Change temperature *or* top-p, not both, or you won't know which one helped.

## One token at a time
The chosen token is added to the text, and the whole machine runs again for the next one.

@art graph
{"nodes":["My favourite colour is","Model","blue","My favourite colour is blue","Model again","a full stop"],"links":[[0,1,""],[1,2,"picks"],[2,3,"added"],[3,4,""],[4,5,"picks"]]}
A 300-token answer means 300 rounds.
@end

This has three results you will feel every day:

1. Long answers take longer, so asking for “two sentences” is also a way to be fast.
2. The text can be shown while it is being made. That is **streaming**.
3. An early wrong word pulls the rest with it. The model goes on from what it wrote, even if that was a slip.

### The KV cache
Does it really read everything again each round? That would be a terrible waste. The keys and values of old tokens don't change, so they are kept. Only the new token is worked out.

@art compare
{"left":{"title":"Without the cache","sub":"Token 500","points":["Works through all 500 tokens again","Gets slower with every word","Throws the work away"]},"right":{"title":"With the KV cache","sub":"Token 500","points":["Works through 1 new token","Looks up the 499 old ones","Costs memory instead of time"]}}
Like keeping your page open in a book instead of reading it from the start after every sentence.
@end

It also explains a habit of chatbots: a short wait for the first word, while your whole prompt is read, and then a steady flow.

## The context window
The **context window** is everything the model can see at once: your instructions, the talk so far, the files, the question and its own answer. It is counted in tokens.

@art budget
{"name":"What fills a context window","parts":[["Instructions",8,"who it is and what the rules are"],["Earlier messages",30,"grows with every turn"],["Pages you gave it",37,"documents, search results"],["Your question",5,"often the smallest part"],["Room for the answer",20,"if none is left, it stops in the middle"]]}
One shared bag. When one thing grows, the others get less.
@end

Windows today go from some tens of thousands of tokens to a million and more. But “it fits” doesn't mean “it is read with care”. Tests have found that many models use the beginning and the end better than the middle.

@art curve
{"x":"where the fact stands in the text","y":"how often it is found","lines":[{"name":"found","points":[[2,92],[20,74],[45,52],[60,50],[80,68],[98,88]]}]}
The shape that researchers called “lost in the middle”. The curve is drawn by hand, and newer models are better, so test your own.
@end

::: class
The context window is a desk, not a cupboard. Only what lies on the desk can be used. If you put a thousand papers on it, they may all fit, but finding the right one gets harder. And when the talk is over, somebody clears the desk.
:::

So a chatbot doesn't remember yesterday by itself. Apps that seem to remember keep notes and put them back on the desk.

## Why it makes things up
Now you can explain hallucination properly. Ask for “a book about Indore's rainwater pipes by R. Sharma”. The machine *must* pick a next token. If no real book is strong in its memory, the likeliest thing is something that *looks* like a book title. So it writes one.

@art graph
{"nodes":["A question","Does it know this well?","Sharp chances: likely right","Flat chances: it still must pick one","A smooth answer","A smooth answer that is wrong"],"links":[[0,1,""],[1,2,"yes"],[1,3,"no"],[2,4,""],[3,5,""]]}
Both answers come out in the same confident voice. That is the danger.
@end

Training makes it worse in one way. If guessing sometimes earns a mark and “I don't know” never does, a model learns to guess, just like a student in a test without negative marks.

What helps: give it the facts (RAG, chapter 11), allow “I don't know” in the prompt, ask for the source, and let tools do sums and look things up.

::: remember
The model gives chances. The settings throw the dice. Temperature changes how brave the dice is, never how much the model knows.
:::

### A "stupid" question: I ask the same thing twice and get two answers. Is it broken?
No, it rolls dice, on purpose. Not wildly: likely words come up more often. Turn the temperature down, and it becomes nearly always the same. Never rely on *exactly*, though.

## Check yourself
::: ask A bank wants account numbers taken out of letters. Which temperature?
0, or close to it. There is one right answer, and it should be the same each time.
:::
::: ask What does the KV cache save, and what does it cost?
It saves working out all earlier tokens again for each new one. It costs memory, which grows with the length of the text.
:::
::: ask Why is the answer cut off in the middle of a sentence?
It reached the limit of tokens you allowed, or the context window was full. In the API the finish reason says `length` instead of `stop`.
:::
::: try Add a fourth temperature, 0.05, to the code, and then try 100.
Near 0 one word takes everything. At 100 all words are almost equal, so the output is nonsense. Temperature runs from “always the favourite” to “anything goes”.
:::
