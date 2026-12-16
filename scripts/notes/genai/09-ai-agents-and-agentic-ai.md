# AI Agents and Agentic AI
> Moving from chatbots to autonomous tool-using agents: ReAct reasoning loops, function calling, short-term and long-term memory, Multi-Agent Systems, Agentic RAG, LangGraph, MCP (Model Context Protocol), and safety guardrails.
---
## Chatbot vs AI Agent vs Agentic System
Think of a **Chatbot** like a **smart friend sitting in a locked room with no phone or computer** — they can answer questions from memory, but they cannot check today's weather, look up your order, or send an email. An **AI Agent** is that same smart friend **given a laptop, a calculator, a database login, and a goal**: they think, use tools, check what came back, and keep going until the job is actually done.

@art compare
{"left":{"title":"AI Chatbot","sub":"Talks only, one shot","points":["One prompt in -> one text reply out","Cannot check live databases or APIs","Cannot verify its own math or code","Stops immediately after one reply"]},"right":{"title":"AI Agent","sub":"Thinks, acts, verifies, repeats","points":["Breaks a goal into steps on its own","Calls real tools (SQL, web search, APIs, Python)","Reads tool results and fixes mistakes automatically","Loops until the goal is genuinely finished"]}}
The leap from a plain chatbot to an autonomous AI Agent.
@end

| Level | What it does | Example |
|---|---|---|
| **AI Chatbot** | Single prompt -> single reply (text only, no actions) | Answering "What is recursion?" |
| **AI Workflow** | Fixed developer-coded steps calling LLMs in a set order | Summarize PDF -> extract 5 bullets -> save to DB |
| **AI Agent** | LLM **decides dynamically** which tools to call, observes real results, and loops until the goal is solved | Checking an order DB, reading policy docs, issuing a refund ticket |
| **Multi-Agent System** | Multiple specialized agents (Researcher, Coder, Reviewer) collaborating with shared state or handoffs | Researching a topic, writing a report, and fact-checking every claim |

## Agent Architecture, Tool Calling & ReAct Loop
An AI Agent has four parts: the **LLM brain**, a registry of **Tools** (APIs, SQL, search, code execution), **Memory** (short-term conversation + long-term vector/DB store), and a **Control Loop**.

The **ReAct (Reason + Act)** pattern alternates thinking and acting in a clean loop:

@art agentloop
{}
The ReAct (Reason -> Act -> Observe) cycle that lets an AI Agent solve multi-step tasks.
@end

Let's run a complete, working **tool-calling agent loop** in pure Python so you can see how tool dispatch, observation, and max-steps safety work:

```run
TOOLS = {
    "lookup_order": lambda order_id: {"ORD-101": "Shipped (arriving tomorrow)", "ORD-102": "Delayed at hub"}.get(order_id, "Not found"),
    "calc_refund":  lambda amount, fee=0: round(amount - fee, 2),
}

def run_tool(name, kwargs):
    if name not in TOOLS:
        return f"Error: unknown tool '{name}'"
    return TOOLS[name](**kwargs)

# Simulated 2-step agent plan executing real tools
plan = [
    ("lookup_order", {"order_id": "ORD-102"}),
    ("calc_refund",  {"amount": 1499, "fee": 50}),
]
for step, (tool, args) in enumerate(plan, 1):
    obs = run_tool(tool, args)
    print(f"Step {step} | Call {tool}({args}) -> Observation: {obs}")
```

## Memory, Agentic RAG & Multi-Agent Collaboration
- **Short-term memory** — Current thread/session messages and intermediate tool results (held in state or Redis).
- **Long-term memory** — Persisted user preferences, past resolutions, or learned facts stored in a database or vector store across sessions.
- **Agentic RAG** — Instead of running one blind retrieval call, the agent decides *whether* retrieval is needed, rewrites queries if the first chunks are weak, and combines web search + internal docs + SQL.
- **Human-in-the-Loop (HITL)** — Pause the agent graph (e.g. via **LangGraph `interrupt()`**) and ask a human to approve before sending emails, mutating production records, or making payments.

## MCP (Model Context Protocol)
Previously, connecting 5 AI apps to 10 external tools (GitHub, Postgres, Slack, Notion, Google Drive) required writing `5 × 10 = 50` custom glue integrations.

**MCP (Model Context Protocol)** is an open standard — *"USB-C for AI agents"* — that separates:
- **MCP Host / Client** (your agent, IDE, or chat app)
- **MCP Server** (a lightweight server exposing **Tools**, **Resources**, and **Prompts** over JSON-RPC)

Any MCP-compatible agent can immediately discover and use any MCP server's tools without custom per-app glue code.

## Agent Safety & Guardrails
Autonomous agents can make mistakes quickly at scale. Every production agent needs:
1. **Strict `max_steps` and token budgets** — Prevents infinite tool loops.
2. **Schema validation & least privilege** — Validate every tool argument; give read-only DB credentials unless writes are strictly required.
3. **Human confirmation for side effects** — Never auto-delete data, transfer money, or email external customers without approval.
4. **Full trace logging** — Log every thought, tool call, argument, latency, and error so failures can be replayed and fixed.

::: mistake
Giving an agent a raw `run_sql(query)` tool connected to a production database with `DELETE` / `DROP` privileges. Always use a read-only database role or narrow, parameterized tools like `get_student_attendance(student_id)`.
:::

::: ask What problem does MCP (Model Context Protocol) solve?
MCP standardizes how AI agents discover and call external tools and data sources, replacing fragile one-off custom integrations with one shared client-server protocol.
:::

::: try Add a third tool `"apply_discount": lambda price, pct: round(price * (1 - pct / 100), 2)` to `TOOLS` and run it on `price = 2000, pct = 15`.
```run
TOOLS = {
    "apply_discount": lambda price, pct: round(price * (1 - pct / 100), 2),
}
print("Discounted price:", TOOLS["apply_discount"](price=2000, pct=15))
```
:::
