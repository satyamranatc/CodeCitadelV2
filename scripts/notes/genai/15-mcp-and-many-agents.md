# MCP and Teams of Agents
> One common plug for tools, your own MCP server in fifteen lines, when several agents beat one, and how they work together.
---
Remember the drawer with twelve chargers? Each phone had its own. Then came one plug for all of them, and the drawer was empty. For AI tools somebody has had the same idea.

## The plug problem
You wrote a tool that finds fees. Now you want it in your chat app, in your code editor and in a colleague's agent. Each wants it in a different form. Three apps and four tools make twelve connections, and all of them break at different times.

@art wires
{"left":["Chat app","Code editor","Your agent"],"right":["Files","Calendar","Database","GitHub"]}
Everyone is wired to everyone: 3 × 4 = 12 connections.
@end

**MCP**, the Model Context Protocol, is a common plug. An app learns MCP once, a tool learns MCP once, and they fit. Anthropic published it in 2024, and many other companies have taken it up since.

@art wires
{"left":["Chat app","Code editor","Your agent"],"right":["Files","Calendar","Database","GitHub"],"middle":"MCP"}
One plug in the middle: 3 + 4 = 7.
@end

::: class
Remember when every phone had its own charger? You carried three cables, and the one you needed was at home. Then came USB-C. The phones are still all different. Only the plug is the same.
:::

## Who is who
@art graph
{"nodes":["Host: the app you use","Client for files","Client for fees","MCP server: files","MCP server: fees","Your disk","Your database"],"links":[[0,1,""],[0,2,""],[1,3,"MCP"],[2,4,"MCP"],[3,5,""],[4,6,""]]}
The host opens one client for each server. The server is the one that knows how to reach the real thing.
@end

A server can offer three things:

| It offers | What that is | Who decides to use it |
|---|---|---|
| **Tools** | Something to *do*: find a fee, book a seat | the model |
| **Resources** | Something to *read*: a file, a timetable | the app |
| **Prompts** | A ready-made request | the user |

They talk in one of two ways. **stdio**: the server runs as a small program on your own computer. **Streamable HTTP**: it runs somewhere on the internet.

## Build a server
```bash
pip install mcp
```

```python
from mcp.server import MCPServer

mcp = MCPServer("Prime Step")

@mcp.tool()
def get_fee(course: str) -> int:
    """The fee of a course, in rupees."""
    return {"python": 12000, "sql": 8000}.get(course.lower(), 0)

@mcp.resource("notes://timetable")
def timetable() -> str:
    """When each class meets."""
    return "Python: Monday and Thursday. SQL: Tuesday."

if __name__ == "__main__":
    mcp.run()
```

That is all of it. The types become the form, and the text in `"""` becomes the description.

This is version 2 of the library. In older tutorials the class is called `FastMCP` and is imported from another place, which no longer works.

Test it without any model:

```python
import asyncio
from mcp import Client
import server

async def main():
    async with Client(server.mcp) as client:
        print([t.name for t in (await client.list_tools()).tools])
        print((await client.call_tool("get_fee", {"course": "SQL"})).structured_content)

asyncio.run(main())
```

```text
['get_fee']
{'result': 8000}
```

### What they say to each other
@art talk
{"who":["App","Your server"],"says":[[0,1,"hello, which version do you speak?"],[1,0,"this one, and I have tools"],[0,1,"tools/list"],[1,0,"get_fee: needs a course"],[0,1,"tools/call get_fee(SQL)"],[1,1,"runs your function"],[1,0,"8000"]]}
Simplified. The messages are JSON, in a format called JSON-RPC.
@end

::: mistake
Installing any MCP server you find. It runs with *your* rights and can read what you can read. And its tool descriptions go straight into the model's prompt, so a bad one can give it orders. Take servers only from people you trust, and give them keys that can do little.
:::

## More than one agent
One agent with thirty tools and a giant diary gets lost. Then it can help to divide the work.

@art hub
{"middle":"Lead","items":[["Finder","searches the web"],["Reader","reads long files"],["Counter","does the sums"],["Writer","writes the text"],["Checker","looks for faults"]]}
The lead hands out jobs and puts the results together. The helpers never talk to each other.
@end

The biggest gain is often not the special role but the **clean desk**. A helper reads forty pages on its own desk and returns only five lines. The lead's desk stays tidy.

### Four patterns
Most systems are one of these, or a mix.

| Pattern | Good for | Example |
|---|---|---|
| **A. In a row** | Clear steps | Draft, then translate, then shorten |
| **B. Side by side** | Parts that don't need each other | Read ten reviews at the same time |
| **C. Writer and checker** | Quality you can describe | Write code, test it, improve it |
| **D. Lead and helpers** | Jobs you can't plan ahead | A research report |

@art graph
{"nodes":["Ten reviews to read","Agent 1 reads 3","Agent 2 reads 3","Agent 3 reads 4","One agent joins the results"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,4,""],[3,4,""]]}
Pattern B, side by side. Nobody has to wait for anybody.
@end

@art graph
{"nodes":["Task","Writer","Checker","Done"],"links":[[0,1,""],[1,2,"a draft"],[2,1,"what is wrong"],[2,3,"all good"]]}
Pattern C, writer and checker. Set a limit here too, or the two will argue all night.
@end

Side by side saves *time*, not money:

```run
jobs = {"read A": 20, "read B": 35, "read C": 25}
join = 10
print("one after another:", sum(jobs.values()) + join, "seconds")
print("side by side:     ", max(jobs.values()) + join, "seconds")
print("tokens used: about the same")
```

## What can go wrong in a team
- **The game of whispers.** Every handover loses something. Pass on facts and sources, not only a summary.
- **Two write the same file.** Let many read, but only one write.
- **Nobody is responsible.** One agent must own the final answer.
- **The bill.** Several agents can easily use many times the tokens of one.

@art talk
{"who":["Lead","Finder","Checker"],"says":[[0,1,"Find 3 sources on X. Max 5 lines"],[1,1,"reads 40 pages"],[1,0,"3 facts with links"],[0,2,"Do the links support them?"],[2,0,"2 yes, 1 no"],[0,0,"drops the third"]]}
A good order says what is wanted, how long it may be, and what “finished” looks like.
@end

There is also a common language between agents of different companies, **A2A**. MCP connects an agent with *tools*, A2A connects agents with *each other*. You will rarely need it in the beginning.

::: ask When is one agent better than five?
When the job fits on one desk, when the steps depend on each other, or when everybody would work on the same file. Start with one, and split it only when you can see why it fails.
:::

::: remember
MCP is a plug for tools. A team is worth it when the parts are independent or the desk gets too full. Otherwise one good agent is cheaper and easier to understand.
:::

### A "stupid" question: is a team of agents always cleverer than one?
No. They pass on misunderstandings, just like people, and it costs several times as much. One with good tools goes a long way. Take a second one when you want somebody to *check*.

## Check yourself
::: ask What is the difference between a tool and a resource in MCP?
A tool does something, and the model decides when. A resource is something to read, and the app decides when to load it.
:::
::: ask Six apps and ten tools: how many connections without and with MCP?
6 × 10 = 60 without, 6 + 10 = 16 with.
:::
::: try Add a tool `next_class(course)` to the server above, and test it with the client.
Give it a clear text in `"""`, and a helpful answer for a course that doesn't exist, such as “We have no course called Java. We have: Python, SQL.”
:::
