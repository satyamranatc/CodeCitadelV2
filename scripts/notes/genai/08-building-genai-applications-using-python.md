# Calling a Model from Python
> Keys, your first request, conversations, streaming, answers as data, tools, errors and cost, with code that was run against a real model.
---
## What an API call is
Your program doesn't contain the model. It sends a message over the internet to a computer that does, and waits for the reply.

@art talk
{"who":["User","Your app","Model API"],"says":[[0,1,"types a question"],[1,1,"adds rules and history"],[1,2,"request with your key"],[2,2,"works out the tokens"],[2,1,"answer and token count"],[1,0,"shows it"]]}
Your app stands in the middle. The user should never talk to the model API directly, because then your key would be in their browser.
@end

The examples use the `openai` library with **Groq**, which runs open models and has a free plan. The same library works with many other companies. Only the address, the key and the model name change.

```bash
pip install openai
```

## The key is a secret
An **API key** is like the PIN of a bank card. Whoever has it can spend your money.

@art compare
{"left":{"title":"Never","sub":"Bots search GitHub for keys","points":["In the code","In a commit, even for a minute","In the browser or a phone app","In a screenshot or a chat"]},"right":{"title":"Always","sub":"Outside the code","points":["In an environment variable","In a .env file listed in .gitignore","In your host's secret settings","With a spending limit, if there is one"]}}
If a key has leaked, deleting the commit is not enough. Make a new key and switch off the old one.
@end

```bash
export GROQ_API_KEY="your key here"
```

## Your first call
```python
import os
from openai import OpenAI

client = OpenAI(api_key=os.environ["GROQ_API_KEY"], base_url="https://api.groq.com/openai/v1")
MODEL = "openai/gpt-oss-20b"

reply = client.chat.completions.create(
    model=MODEL,
    messages=[
        {"role": "system", "content": "You are a kind teacher. Answer in one sentence."},
        {"role": "user", "content": "What is a variable in Python?"},
    ],
)
print(reply.choices[0].message.content)
print(reply.choices[0].finish_reason, reply.usage.prompt_tokens, reply.usage.completion_tokens)
```

When we ran it, this came back:

```text
In Python, a variable is a friendly label you give to a value, letting the program
keep and use that data wherever you need it.
stop 92 98
```

Yours will be worded differently. Look at the last line: 92 tokens in and 98 out for one sentence. This model thinks a little before it answers, and those hidden tokens count too.

## It has no memory
Ask “My name is Ravi”, and then “What is my name?” in a second call. It doesn't know. Each call starts with an empty desk.

A chat only *seems* to remember, because your app sends the whole talk again every time.

@art turns
{"sends":[{"name":"First request","says":[["system","Be helpful."],["you","I'm Ravi."]]},{"name":"Second request","says":[["system","Be helpful."],["you","I'm Ravi."],["model","Hello Ravi!"],["you","What's my name?"]]},{"name":"Third request","says":[["system","Be helpful."],["you","I'm Ravi."],["model","Hello Ravi!"],["you","What's my name?"],["model","Ravi."],["you","Thanks!"]]}]}
Every request is longer than the one before. You pay for the old messages again each time.
@end

So you need a plan for long talks. The simplest one keeps the rules and the last few messages:

```run
def trim(messages, keep=4):
    rules = [m for m in messages if m["role"] == "system"]
    talk = [m for m in messages if m["role"] != "system"]
    talk = talk[-keep:]
    while talk and talk[0]["role"] != "user":   # never begin in the middle of an answer
        talk.pop(0)
    return rules + talk

chat = [{"role": "system", "content": "Be brief."}]
for i in range(1, 6):
    chat += [{"role": "user", "content": f"question {i}"}, {"role": "assistant", "content": f"answer {i}"}]
print(len(chat), "messages before")
for m in trim(chat):
    print(m["role"], "->", m["content"])
```

Better apps also keep a short summary of what was cut off.

## Streaming: show it while it grows
Ten seconds of an empty screen feels broken. Ten seconds of words appearing feels quick. The total time is the same.

@art talk
{"who":["Screen","Your app","Model API"],"says":[[0,1,"question"],[1,2,"stream = True"],[2,1,"“Py”"],[1,0,"Py"],[2,1,"“thon is”"],[1,0,"Python is"],[2,1,"done"]]}
Pieces are passed on as soon as they exist.
@end

```python
for part in client.chat.completions.create(model=MODEL, stream=True,
        messages=[{"role": "user", "content": "Count from 1 to 5."}]):
    print(part.choices[0].delta.content or "", end="", flush=True)
```

## Answers as data
Describe the form with Pydantic, and the API fills it in:

```python
from pydantic import BaseModel

class Review(BaseModel):
    mood: str
    topic: str
    stars: int

schema = {**Review.model_json_schema(), "additionalProperties": False}
reply = client.chat.completions.create(
    model=MODEL,
    messages=[{"role": "system", "content": "Read the review and fill the form."},
              {"role": "user", "content": "The SQL class was great but the room was too hot. 4 out of 5."}],
    response_format={"type": "json_schema",
                     "json_schema": {"name": "review", "strict": True, "schema": schema}},
)
print(Review.model_validate_json(reply.choices[0].message.content))
```

```text
mood='mixed' topic='SQL class' stars=4
```

From a loose sentence to three clean fields. This one trick replaces a lot of old, fragile code.

## Tools: let it ask your code
A model can't look into your database. But it can *ask you to*. You describe a function. If the model needs it, it answers with the name and the values. **Your code runs it**, and you send the result back.

@art talk
{"who":["User","Your app","Model"],"says":[[0,1,"Python and SQL together?"],[1,2,"question + list of tools"],[2,1,"call get_fee(Python)"],[2,1,"call get_fee(SQL)"],[1,1,"runs both"],[1,2,"12000 and 8000"],[2,1,"Together ₹20,000"],[1,0,"shows it"]]}
The model never runs anything. It only writes down what it would like to have run.
@end

```python
import json

def get_fee(course):
    return {"python": 12000, "sql": 8000}.get(course.lower(), 0)

tools = [{"type": "function", "function": {
    "name": "get_fee", "description": "The fee of a course in rupees.",
    "parameters": {"type": "object", "properties": {"course": {"type": "string"}}, "required": ["course"]}}}]

messages = [{"role": "user", "content": "How much do Python and SQL cost together?"}]
for step in range(5):                      # never an endless loop
    m = client.chat.completions.create(model=MODEL, messages=messages, tools=tools).choices[0].message
    messages.append(m)
    if not m.tool_calls:
        print(m.content)
        break
    for call in m.tool_calls:
        result = get_fee(**json.loads(call.function.arguments))
        messages.append({"role": "tool", "tool_call_id": call.id, "content": str(result)})
```

This loop is the heart of every agent. Chapter 14 builds on it.

## When it goes wrong
It will. The network drops, the service is full, your key is wrong.

| Code | Meaning | What to do |
|---|---|---|
| 400 | Your request is broken | Fix it. Trying again won't help |
| 401 | Wrong key | Check the environment variable |
| 429 | Too many requests | Wait, then try again |
| 500, 503 | Trouble on their side | Wait, then try again |

Wait a little longer each time, plus a random bit, so a thousand users don't all come back in the same second. This is **exponential backoff with jitter**.

```run
import random

random.seed(3)
for attempt in range(5):
    wait = min(30, 2 ** attempt) + random.random()
    print(f"try {attempt + 1} failed, wait {wait:.1f} s")
```

The `openai` library already repeats a failed call twice on its own. Set a `timeout` as well, and have a plan for when all of it fails: another model, or an honest “please try again in a minute”.

## What does it cost?
Prices are given for a million tokens, with separate prices for input and output. Output is usually several times dearer.

```run
IN, OUT = 10, 40          # rupees for a million tokens, invented
users, chats, tokens_in, tokens_out = 500, 10, 1500, 300

day = users * chats * (tokens_in * IN + tokens_out * OUT) / 1_000_000
print(f"one answer: ₹{(tokens_in * IN + tokens_out * OUT) / 1_000_000:.3f}")
print(f"a day: ₹{day:,.0f}   a month: ₹{day * 30:,.0f}")
```

Do this sum *before* you build. One answer costs almost nothing, but many users multiply it.

::: remember
Keep the key on the server, send the history yourself, stream long answers, check every result, and always have a plan for when the model is down.
:::

### A "stupid" question: why does it forget what I said a minute ago?
Because it's never remembered anything. A chat app sends the *whole* conversation along each time. If you call it yourself, you have to do that. Memory is your job.

## Check yourself
::: ask Why must the API key never be in frontend code?
Everything in the browser can be read by the visitor. They could copy the key and use it on your bill. So the browser asks your server, and your server asks the model.
:::
::: ask Who runs the function in tool calling?
Your own code. The model only names the function and the values. That is also why you can refuse, check or log every call.
:::
::: try Build a chat in the terminal: a `while` loop, `input()`, a list of messages, and streaming. Then ask it for your name in the third message.
If it knows your name, you are sending the history correctly.
:::
