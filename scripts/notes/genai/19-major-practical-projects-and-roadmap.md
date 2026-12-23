# Projects and Interview Questions
> Six projects from a weekend to a month, what each must be able to do, a twelve-week plan, and the questions interviewers really ask.
---
## Build, don't collect certificates
You now know the parts. You only understand them when something breaks in your hands. One finished small project is worth more than five big ones that were started.

@art stairs
{"items":[["Chat","A tutor in the terminal"],["Data","Bills into a table"],["RAG","Ask your notes"],["Agent","A study planner"]],"up":"a weekend","over":"two weeks"}
Each step uses what the last one taught you.
@end

## Project 1: a tutor in the terminal
**One weekend. Chapters 7 and 8.** It explains a topic, asks a question back, and says whether your answer was right.

- Keeps the history and streams
- Never gives the solution at once, only a hint
- Survives a lost connection without crashing

*What you learn:* that the system prompt is the product here.

## Project 2: bills into a table
**One week. Chapters 8 and 9.** A photo of a bill goes in: shop, date, items and total come out.

@art graph
{"nodes":["Photo","Model that sees","Data in a fixed form","Do the items add up?","Into the table","A person looks at it"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,"yes"],[3,5,"no"]]}
The check in the middle turns a toy into something a shop could use.
@end

Test it with 20 real bills, and write down the percentage. That number belongs in your resume.

## Project 3: ask your notes
**Two weeks. Chapters 10 to 12.** Upload PDFs, ask, and get an answer with the page.

@art graph
{"nodes":["PDF","Question","Pieces with file and page","Question as numbers","Closest 5 pieces","Answer with page numbers"],"links":[[0,2,""],[1,3,""],[2,4,""],[3,4,""],[4,5,""]]}
The classic. Everybody has one, so yours needs the part that others leave out: proof that it works.
@end

It's done when it says “not in the documents” for a question that isn't in there, and when you can show recall@5 for 30 questions, before and after adding word search.

## Project 4: a study planner that acts
**Two weeks. Chapters 14 and 15.** “My SQL test is on Friday, I have two hours a day.” It looks at your calendar, finds gaps, suggests a plan, and *after your yes* puts it in.

Write the calendar as an MCP server, so that you can use it in other apps too. Set a limit of ten steps, and show the diary.

## Project 5: a voice partner
**Two weeks. Chapter 9.** Speak, be understood, hear an answer. The challenge is speed: under two seconds until the first sound. Measure each stop separately.

## Project 6: a small specialist
**Two to four weeks. Chapters 16 and 17.** Tune a small open model for one narrow job, for example sorting complaints into eight groups. Then compare it honestly with a large model that has a good prompt.

It's a success even if the large one wins, as long as you can show why.

## How to show a project
@art flow
{"items":[["The problem, in one sentence","“Students couldn't find rules in a 60-page PDF.”"],["A picture of the parts","Like the ones in these notes"],["One number","“Right page found in 27 of 30 questions, 19 before.”"],["One failure and what you did","This is what interviewers remember"],["A link that works","Or a one-minute video"]]}
A README with these five things beats a hundred lines about which libraries you used.
@end

## Twelve weeks
@art years
{"items":[["1 to 2","Python, and how models work","Chapters 1 to 5. Run every example"],["3 to 4","Prompts and API calls","Chapters 6 to 8. Project 1"],["5","Pictures and sound","Chapter 9. Project 2"],["6 to 8","Search and RAG","Chapters 10 to 12. Project 3"],["9 to 10","Agents and MCP","Chapters 13 to 15. Project 4"],["11","Tuning and testing","Chapters 16 and 17"],["12","Going live","Chapter 18. Put one project online"]]}
With about an hour a day. If a week takes two, let it.
@end

## Interview: the basics
Say the answer aloud before you open it. An idea, an example, a limit: that's enough for most questions.

::: ask What is an LLM, in two sentences?
A very large neural network that has learned from huge amounts of text to predict the next token. By doing that again and again it writes answers, code or translations.
:::
::: ask Why do LLMs hallucinate, and what can you do?
They produce what is likely, not what is checked as true, and they must always produce something. Give them the facts with RAG, allow “I don't know”, ask for sources, use tools for sums and lookups, and check the output.
:::
::: ask Explain attention without a formula.
Every word looks at all the others and decides how much each one matters for it, then takes over that much of their meaning. In “The trophy didn't fit because it was too big”, that's how “it” finds the trophy.
:::
::: ask What do temperature and top-p do?
Both steer the choice of the next token. Temperature makes the chances sharper or flatter. Top-p keeps only the most likely tokens up to a total share. Neither makes the model know more.
:::
::: ask What is the difference between a token and an embedding?
A token is a piece of text with a number as its name. An embedding is a list of numbers that says what something means, so that similar things lie close together.
:::

## Interview: building
::: ask RAG or fine-tuning?
RAG for facts, especially private or changing ones, because it can show a source and is easily updated. Fine-tuning for habits, format and tone, or to make a small model good at one job. They can be combined.
:::
::: ask How do you choose the size of chunks?
Cut at natural borders, begin with about 200 to 500 tokens and a little overlap, and measure recall with real questions. Tables and code need special care.
:::
::: ask Your RAG gives wrong answers. How do you look for the cause?
First look at the chunks that were found. If the right one isn't there, the fault is in loading, cutting or searching. If it's there and was ignored, it's the prompt, the order, or the model.
:::
::: ask Why hybrid search?
Embeddings find the same meaning in other words, but are weak on codes, names and rare words. Word search such as BM25 is strong exactly there. The two rankings are joined, for example with RRF.
:::
::: ask How does tool calling work?
You send the model descriptions of functions. It answers with a name and values. Your code checks and runs it and sends back the result, and the model goes on. The model itself runs nothing.
:::
::: ask When would you not build an agent?
When the steps are known. Then a workflow is cheaper, quicker and easier to test. An agent is worth it when the path only shows itself on the way.
:::

## Interview: going live
::: ask How do you lower the cost of an LLM app?
First measure where the tokens go. Then shorter prompts, a fixed start for prompt caching, a cache of your own, short answers, and a small model for the easy questions.
:::
::: ask What is prompt injection, and how do you defend against it?
Strange text contains orders, and the model may follow them. It can't be fully prevented, so limit the damage: few rights, checks in code, a person's approval for important steps, and never private data, strange text and a way out all together.
:::
::: ask How do you test something that answers differently each time?
With a fixed set of real questions. Code checks what must always hold, and a judge model or people rate the rest by clear rules. Compare averages before and after each change, and read what got worse.
:::

### When you don't know the answer
Say it, and then think aloud: “I haven't used that yet. From the name I'd guess that... I would check it by...” Interviewers want to see how you think. An invented answer is a hallucination, and you now know how bad those look.

::: class
In an interview you are the model, the question is the prompt, and nobody has given you any documents. So do what we ask of every good system: say what you know, say how sure you are, and never invent a source.
:::

### A "stupid" question: will AI take my job before I've even got one?
Some tasks, yes. But somebody has to know what to build, notice when it's nonsense, and answer for it. You've practised exactly that in these chapters. Show it with something finished.

::: remember
One small project, finished, measured and online. Then the next.
:::

## Where you stand now
You can explain what happens between pressing Enter and the first word. You can find the right page among thousands, give a model hands and also limits, and prove that something works.

The names of the models will change many times. Tokens, attention, chances, search, tools and tests will stay. Build something small this week.
