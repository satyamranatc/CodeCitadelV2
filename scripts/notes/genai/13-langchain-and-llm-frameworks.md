# LangChain and Other Frameworks
> What a framework does for you and what it hides: chains, text splitters, agents and graphs, the same task with and without it, and how to decide.
---
## What is in the box?
By now you have written calls, history, chunks, search and a tool loop by hand. Every LLM app needs these. A **framework** brings them ready-made.

@art hub
{"middle":"Your app","items":[["Models","one way to call all"],["Prompts","with gaps to fill"],["Loaders","PDF, web, CSV"],["Splitters","text to chunks"],["Stores","vector databases"],["Agents","the tool loop"]]}
LangChain's parts. You can use one of them and leave the rest.
@end

::: class
Flat-pack furniture. You could saw every board yourself. With the kit you have a cupboard in an hour. But if a door hangs crooked, you need to know how a hinge works. The people who built one by hand first are the ones who can repair it.
:::

That is why this chapter comes after you did it by hand, and not before.

| Framework | Strong at |
|---|---|
| **LangChain** | Many parts and connections, agents quickly |
| **LangGraph** | Agents with clear steps, loops, pauses and memory |
| **LlamaIndex** | Documents and RAG |
| **Pydantic AI** | Small, typed, close to normal Python |
| **The makers' own kits** | Agents for one company's models |

## A chain: output becomes input
LangChain's main idea is the pipe. The output of one part goes into the next.

@art graph
{"nodes":["age = 12, topic = ...","Prompt with gaps filled","Model","Parser: only the text","A plain string"],"links":[[0,1,""],[1,2,"messages"],[2,3,"a message object"],[3,4,""]]}
Every box takes something in and gives something out, like pipes in a kitchen.
@end

```bash
pip install langchain langchain-groq
```

```python
from langchain_groq import ChatGroq
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import StrOutputParser

model = ChatGroq(model="openai/gpt-oss-20b")
prompt = ChatPromptTemplate.from_messages([
    ("system", "Explain to a {age} year old in one sentence."),
    ("human", "{topic}"),
])
chain = prompt | model | StrOutputParser()
print(chain.invoke({"age": 12, "topic": "What is a database?"}))
```

```text
A database is like a super-organized digital filing cabinet where a computer keeps
lots of information in neat "tables" so it can find, add, or change any piece of
data really fast.
```

The line with `|` looks like magic. It isn't. Python lets a class decide what `|` means:

```run
class Step:
    def __init__(self, work): self.work = work
    def __or__(self, after): return Step(lambda x: after.work(self.work(x)))
    def invoke(self, x): return self.work(x)

fill  = Step(lambda d: f"Explain {d['topic']} to a {d['age']} year old.")
model = Step(lambda text: {"content": f"(answer to: {text})"})
parse = Step(lambda message: message["content"])

chain = fill | model | parse
print(chain.invoke({"topic": "loops", "age": 12}))
```

Ten lines, and you have the heart of it. A chain also gives you `.stream()` to show the answer piece by piece, and `.batch()` for many inputs at once.

## Useful parts on their own
You don't have to take the whole box. The text splitter is good by itself. `rules` is a short page about fees:

```python
from langchain_text_splitters import RecursiveCharacterTextSplitter

splitter = RecursiveCharacterTextSplitter(chunk_size=120, chunk_overlap=30)
for piece in splitter.split_text(rules):
    print(repr(piece))
```

```text
'Fees are due on the 10th.\n\nA late fee of 200 rupees is added after that. Scholarship students pay half.'
'Refunds are possible in the first week only. Ask at the front desk for the form.'
```

It tries to cut between paragraphs first, then at lines, then at words. `chunk_size` counts **letters** here, not tokens. Many people miss that. And look: there is no overlap in this result. The cut fell between two paragraphs, so none was needed.

## An agent in a few lines
The tool loop from chapter 8, ready-made:

```python
from langchain.agents import create_agent
from langchain_core.tools import tool

@tool
def get_fee(course: str) -> int:
    """The fee of a course in rupees."""
    return {"python": 12000, "sql": 8000}.get(course.lower(), 0)

agent = create_agent(model, tools=[get_fee], system_prompt="You answer questions about courses.")
result = agent.invoke({"messages": [{"role": "user", "content": "Which is cheaper, Python or SQL?"}]})
print(result["messages"][-1].content)
```

The text in `"""` is not decoration. The model reads it to decide *when* to use the tool.

Now something honest. When we ran exactly this, the agent asked only for the Python fee. Then it wrote: “I don't have the fee listed for the SQL course.” It could have called the tool a second time, and it didn't.

::: mistake
Thinking a framework makes the model reliable. The code was right, and the answer was poor. A clearer instruction helps (“Look up every course that is mentioned”), and only tests will show you how often it works.
:::

## LangGraph: when the order matters
A chain runs straight. Real work goes back, branches and waits for a person. **LangGraph** lets you draw that as a graph. Boxes are functions, arrows say what comes next, and one **state** travels through all of them.

@art graph
{"nodes":["Start","Write a draft","Check it","Ask a person","End"],"links":[[0,1,""],[1,2,""],[2,1,"not good yet"],[2,3,"good"],[3,4,"approved"]]}
You decide the roads. The model only works inside the boxes.
@end

```python
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    draft: str
    tries: int

def write(state):
    return {"draft": f"draft {state['tries'] + 1}", "tries": state["tries"] + 1}

def check(state):
    return "write" if state["tries"] < 3 else END

graph = StateGraph(State)
graph.add_node("write", write)
graph.add_edge(START, "write")
graph.add_conditional_edges("write", check)
print(graph.compile().invoke({"draft": "", "tries": 0}))
```

```text
{'draft': 'draft 3', 'tries': 3}
```

The big gain is that the state can be **saved** after each box. Then a run can wait two days for a person's approval, or go on after a crash where it stopped.

## Do you need one?
@art graph
{"nodes":["What are you building?","One call, or a simple chat","RAG over a few files","Steps that branch, wait or resume","Just the API library","By hand, or single parts","LangGraph or similar"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,5,""],[3,6,""]]}
Take the framework when you can name the problem it solves for you.
@end

| A framework gives | And takes |
|---|---|
| A fast start | One more thing to learn |
| Easy change of model or database | Long error messages from deep inside |
| Tested parts | Updates that break your code |
| Tools to see each step | Prompts you may not know about |

That last point deserves care. Print the *real* messages that go to the model, at least once. Half of the strange results explain themselves.

These libraries change fast. Write the versions into `requirements.txt`, and be careful with older tutorials: the way agents were made two years ago no longer works.

::: remember
Learn it by hand, then let the framework save you the typing. It saves work. It doesn't save thinking.
:::

### A "stupid" question: do I need LangChain?
Not to begin with. If you've built it once by hand, you'll see what a framework takes off your hands, and what it hides from you. Then decide. *Pehle haath se, phir machine se.*

## Check yourself
::: ask What does `prompt | model | parser` do?
It builds one chain in which each part's output is the next part's input. With `invoke` the input runs through all three.
:::
::: ask When is LangGraph a better choice than a chain?
When there are loops, branches, waiting for a person, or work that must be saved and continued later.
:::
::: try Add a step `shout` to the little `Step` example that turns the result into capitals.
`shout = Step(str.upper)` and then `fill | model | parse | shout`. No other line has to change. That is what people like about chains.
:::
