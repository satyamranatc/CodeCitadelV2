# Prompt Engineering
> How to ask so that you get a useful answer: clear instructions, examples, step by step, fixed formats, long conversations, and how to improve a prompt by testing it.
---
## A prompt is a brief, not a spell
There are no magic words. A prompt works when it contains what a clever person would need who has never met you, can't ask back, and begins right now.

@art compare
{"left":{"title":"Before","sub":"What most people write","points":["“Write about Python.”","For whom? How long? Why?","The model has to guess everything","You get the average of the internet"]},"right":{"title":"After","sub":"What you had in your head","points":["“Explain Python lists to a 15-year-old in 80 words.”","“Use a school bag as the example.”","“End with one question.”","Little left to guess"]}}
You knew all of this. You just didn't write it down.
@end

::: class
You tell a new tailor, “Make me a shirt.” A week later it's yellow, with a huge collar. Whose fault is it? Good tailors ask questions. A model usually doesn't. It just cuts the cloth.
:::

## The parts of a good prompt
You don't need all of them every time. For a small question, the task alone is enough.

@art budget
{"name":"One prompt, opened up","parts":[["Role",12,"“You teach beginners.” It sets the tone"],["Task",20,"one clear verb: explain, list, compare"],["Material",33,"the text, data or facts to use"],["Rules",20,"length, language, what to leave out"],["Format",15,"a table, three bullets, JSON"]]}
If the result is bad, look for the part that is missing.
@end

```run
def brief(role, task, material, rules, shape):
    return "\n\n".join([role, f"Task: {task}", f"<material>\n{material}\n</material>",
                        "Rules:\n" + "\n".join(f"- {r}" for r in rules), f"Format: {shape}"])

print(brief("You write for parents who are not technical.",
            "Summarise the notice.",
            "Classes are closed on 26 January. The SQL test moves to 28 January.",
            ["At most two sentences", "Mention both dates"],
            "plain text"))
```

Notice the `<material>` marks. They show where your words end and the pasted text begins. That helps the model, and later it also helps with safety.

### Say what to do, not only what not to do
“Don't be boring” gives no direction. “Open with a question and use short sentences” does. And if you give a rule, give the reason: “Keep it under 100 words, because it's read on a phone.” With the reason, the model can handle cases you didn't think of.

## Show, don't tell: examples
Some things are hard to describe and easy to show. An example in the prompt is called a **shot**.

@art compare
{"left":{"title":"Zero-shot","sub":"Only the instruction","points":["“Sort this review: good, bad or mixed.”","Fine for common tasks","The answer may come as a whole paragraph"]},"right":{"title":"Few-shot","sub":"With two to five examples","points":["“Loved it” → good","“Great teacher, hot room” → mixed","“Waste of time” → bad","Now it knows the labels and the format"]}}
The examples teach the edges. The middle one, “mixed”, is the most valuable because it is the hard case.
@end

Choose different examples, and include a tricky one. If all five examples are “good”, you have taught it to say “good”.

## Give it room to think
Ask for a hard answer straight away, and the model must put the first word of the answer down before it has worked anything out. Remember the loop from chapter 4: it can only use what is already written.

So let it write the steps first. This is **chain of thought**.

@art graph
{"nodes":["5 pens cost ₹60. What do 8 cost?","Answer at once","First the steps","A guess: ₹90","One pen: 60 / 5 = 12","8 × 12 = ₹96"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,4,""],[4,5,""]]}
Written steps are the model's rough paper.
@end

Reasoning models do this on their own. With them, don't write “think step by step”. Give a clear goal and let them work. With smaller and quicker models it still helps.

## System and user messages
In an app there are two voices. The **system message** comes from you, the developer: who the assistant is, what the rules are. The **user message** comes from the person using it.

@art turns
{"sends":[{"name":"What the model receives","says":[["system","You help students of one institute. Answer in simple English. If you don't know, say so."],["you","When is the SQL test?"],["model","I don't have the timetable. Please ask at the front desk."]]}]}
The system message is the job description. The user message is the customer.
@end

Models give the system message more weight, but it is not a lock. Never put a password or a secret in it. Assume that a patient user can get it to tell them everything that's written there.

## Answers your code can use
For a program, “Sure! Here is your data:” is a disaster. Ask for **JSON** with fixed fields. Many APIs can even *force* the shape, which is called structured output. Chapter 8 shows it.

Still check what arrives. The shape can be right and the content wrong.

```run
import json

answer = '{"name": "Asha", "marks": 480}'
data = json.loads(answer)
problems = []
if not isinstance(data.get("name"), str): problems.append("name is missing")
if not 0 <= data.get("marks", -1) <= 100: problems.append(f"marks can't be {data.get('marks')}")
print(problems or "all good")
```

## Long talks go stale
Every message is sent again each time, so a long chat gets slow and dear, and old confusion stays on the desk. Three habits help:

1. **New topic, new chat.** Old text only distracts.
2. **Summarise.** “Sum up what we decided in five lines.” Take these lines into a new chat.
3. **Put the question last.** Long material first, then what you want from it.

The wider skill is called **context engineering**: deciding what the model should see right now, and what it shouldn't.

## Improve it like code
Don't change five things and hope. Keep some test questions, change one thing, and look again.

@art graph
{"nodes":["Write the simplest prompt","Run it on 10 test cases","Look at the failures","Fix one cause","Good enough: save it with a version"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,1,"run all 10 again"],[2,4,"none left"]]}
All 10 again, every time. A fix for one case often breaks another.
@end

| What goes wrong | Try this first |
|---|---|
| Too long | Give a number: “at most three sentences” |
| Too general | Say who reads it and what they already know |
| Invents facts | Give the text, and allow “it isn't in the text” |
| Ignores a rule | Fewer rules, and the important one at the end |
| Format jumps around | One full example of the output |
| Agrees with everything | Ask for the best argument *against* your idea |

::: mistake
Typing “VERY IMPORTANT!!! NEVER EVER” in capitals. If everything shouts, nothing stands out, and some models then overdo that rule. One calm sentence with a reason works better.
:::

::: remember
Who is it for, what exactly, with which material, in which form. If a friend would have to ask you something, the model needs it too.
:::

### A "stupid" question: do I have to say please?
You don't have to. What helps isn't politeness, it's clearness: for whom, how long, what it should look like. But *please* costs nothing, and it keeps you in practice for people.

## Check yourself
::: ask Improve this prompt: “Give feedback on my code.”
For example: “I'm learning Python. Read the function below. First say whether it gives the right result for an empty list. Then name the one change that would help most, and show it. Don't rewrite everything.” It now has a reader, a task, an order and a limit.
:::
::: ask When are examples better than a description?
When the style or format is easier to see than to explain, or when there are edge cases, such as a review that is both good and bad.
:::
::: try Take a prompt you used this week. Mark role, task, material, rules and format in it. Add the missing part that matters most, and compare the two answers.
Usually it's the reader or the format that is missing.
:::
