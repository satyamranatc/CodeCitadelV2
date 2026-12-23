# AI Agents
> From a chatbot to something that acts: the loop, good tools, planning, memory, limits, and how to know whether you need an agent at all.
---
## Talking and doing
Ask a chatbot to find a train to Bhopal, and it tells you how to look for one. An **agent** opens the timetable, compares, and comes back with a suggestion.

An agent is a model that **uses tools in a loop until a goal is reached**. It decides itself what to do next.

@art compare
{"left":{"title":"Chatbot","sub":"A clever friend in a locked room","points":["One question, one answer","Can only talk","You do the steps","A mistake is a wrong sentence"]},"right":{"title":"Agent","sub":"The friend gets a phone and a list","points":["One goal, many steps","Can search, count, write and send","It chooses the steps","A mistake can be a wrong action"]}}
The last line is why half of this chapter is about limits.
@end

## Workflow or agent?
Between the two there is something very useful. In a **workflow** *you* write the steps, and the model only helps inside them.

@art stairs
{"items":[["One call","Ask, answer, done"],["Workflow","Your code decides the order"],["Agent","The model decides the order"],["Team","Several agents share the work"]],"up":"cheap, predictable","over":"free, risky"}
Stay as low as you can. Most “agents” in companies are really good workflows.
@end

| | Workflow | Agent |
|---|---|---|
| The steps are | known before | found on the way |
| Example | Read a bill, check the sum, save it | “Find out why sales fell in March” |
| Cost and time | about the same each time | can be ten times different |
| Finding a mistake | look at step 3 | read the whole diary |

::: ask A form arrives by email. Read it, check that nothing is missing, put it into a table. Agent or workflow?
A workflow. The steps are always the same. The model reads, and normal code checks and saves.
:::

## The loop
@art agentloop
{}
Think, act, look, decide. This is called ReAct, from reasoning and acting.
@end

Let's take the magic out of it. Here is a complete agent. In place of the model there is a tiny fake one, so you can see every step:

```run
def search(q):  return {"fee python": "12000", "fee sql": "8000"}.get(q, "nothing found")
def calc(e):    return str(sum(int(n) for n in e.split("+")))
TOOLS = {"search": search, "calc": calc}

def fake_model(diary):                      # a real one would read the diary and decide
    plan = [("search", "fee python"), ("search", "fee sql"), ("calc", "12000+8000")]
    done = len([line for line in diary if line.startswith("saw")])
    return plan[done] if done < len(plan) else ("finish", f"Both cost {diary[-1].split()[-1]} rupees.")

diary = ["goal: What do Python and SQL cost together?"]
for step in range(1, 7):                    # the limit
    tool, value = fake_model(diary)
    if tool == "finish":
        print("ANSWER:", value)
        break
    result = TOOLS[tool](value)
    diary += [f"did {tool}({value})", f"saw {result}"]
    print(f"step {step}: {tool}({value!r}) -> {result}")
```

Three parts: a **model** that chooses, **tools** that act, and a **diary** that keeps everything that happened. The model reads the whole diary again before every step.

That also shows what an agent costs. The diary grows, and it is sent again each time.

```run
start, per_step = 1000, 600
sent = 0
for step in range(1, 11):
    sent += start + per_step * (step - 1)
    if step in (1, 3, 5, 10):
        print(f"after step {step:>2}: {sent:>6,} tokens read in total")
```

Ten steps are not ten times one step. Here they are 37 times.

## Good tools make good agents
The model sees only the name, the description and the fields of a tool. Write them for a new colleague.

@art compare
{"left":{"title":"A tool that confuses","sub":"process(data, flag)","points":["What does it process?","What is the flag for?","Returns 4,000 lines","Error: “failed”"]},"right":{"title":"A tool that helps","sub":"find_student(name)","points":["“Find a student by name. Use this before booking.”","One clear job","Returns the 5 best matches","Error: “No Asha in batch B. Did you mean batch C?”"]}}
A good error message is an instruction for the next step.
@end

- **Few tools.** Five good ones beat thirty that overlap.
- **Short results.** Everything that comes back lands on the desk.
- **Split reading and writing.** Reading is harmless. Writing needs a closer look.

## Planning
For a long task, let the agent write a plan first, and tick it off. That keeps the goal in sight while the diary grows.

@art graph
{"nodes":["Goal","Write a plan of 3 to 7 steps","Do the next step","Does the plan still fit?","Report what was done and what wasn't"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,2,"next step"],[3,4,"all ticked"]]}
Plans may change on the way. What matters is that the change is written down.
@end

Another useful habit is **checking its own work**. Not “Are you sure?”, which only makes the model nervous. A real check: run the tests, add up the sum again, open the page and look.

## Memory
The desk is cleared after each task. If something should stay, it has to be written down.

@art nest
{"layers":[["Long-term: kept for months in a database","Ravi likes short answers. His exam is in March."],["This task: the diary","Found three trains. Two are full."],["Right now: the context window","The goal, the last steps, the tools"]]}
Memory is only notes that are put back on the desk at the right moment.
@end

Don't save everything. Save what will matter next time, let the user see and delete it, and never save secrets.

## Limits
An agent works while you aren't looking. So give it a fence, *in code* and not only in the prompt.

@art flow
{"items":[["Only the tools it needs","An agent that answers questions needs no delete button"],["Limits","At most 15 steps, 5 minutes, ₹20"],["Ask before it counts","Sending, paying, deleting and publishing need a person's yes"],["A safe room","Code runs in a sandbox, not on your server"],["A diary you can read","Who did what, when, and why"]]}
Ask at every tool: what is the worst that could happen if it's called with the wrong value?
@end

```run
ASK = {"send_mail", "refund", "delete"}

def use(tool, value, approve):
    if tool in ASK and not approve(tool, value):
        return "The person said no. Suggest something else."
    return f"{tool} done"

careful = lambda tool, value: value <= 500
print(use("search", 0, careful))
print(use("refund", 300, careful))
print(use("refund", 90000, careful))
```

::: class
It's like a new employee. On day one they may read everything. After a week they may write letters, and you sign them. After a year they may spend small sums alone. Trust grows with proof, and the big cheques still need two signatures.
:::

## Where agents go wrong
| What happens | What helps |
|---|---|
| Goes round in circles | A step limit, and a note: “This was already tried” |
| Loses the goal | Repeat goal and plan at the end of the diary |
| Says “done” but isn't | Let code check the result |
| One early mistake spoils all that follows | Small steps, with a check in between |
| A web page gives it orders | Treat everything it reads as data. Chapter 17 |

The fourth one is simple arithmetic, and it surprises people:

```run
for right in (0.99, 0.95, 0.90):
    print(f"each step {right:.0%} right -> 10 steps {right ** 10:.0%}, 30 steps {right ** 30:.0%}")
```

A step that is 95% right sounds excellent. After thirty of them, only about one run in five is still clean. That is why short paths and checks matter more than a slightly better model.

::: remember
Model, tools, loop, diary, limits. Start with a workflow, and give up control only where you must.
:::

### A "stupid" question: can I let an agent simply do everything?
Let it *read* everything and *prepare* everything. For sending, paying and deleting, a person presses the button. It isn't bad. It's only very sure of itself, even when it's wrong.

## Check yourself
::: ask What makes something an agent and not a chatbot with a tool?
The loop and the choice. It decides after each result what to do next, and continues until the goal is reached or a limit stops it.
:::
::: ask Why should the limit be in the code and not in the prompt?
A prompt is a request that can be forgotten or talked around. Code can't be persuaded.
:::
::: try In the diary agent, change the limit from 7 to 3 and run it. What should a good agent say then?
It stops without an answer. A good one would say what it found, what is still missing, and that it reached the limit. Add an `else` to the `for` loop that prints this.
:::
