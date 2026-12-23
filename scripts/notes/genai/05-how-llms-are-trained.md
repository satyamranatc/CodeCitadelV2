# How a Model Is Trained
> From random numbers to a helpful assistant: reading the internet, learning from mistakes, following instructions, human feedback and reasoning.
---
## Three stages of growing up
A new model is a file full of random numbers. Ask it anything, and it answers with noise. It becomes useful in three stages.

@art stairs
{"items":[["Read","Pre-training: guess the next token, trillions of times."],["Follow","Instruction tuning: see good examples of answering."],["Please","Preference training: learn which answers people like."],["Think","Reasoning training: practise on problems that can be checked."]],"up":"most computing","over":"most polish"}
The first step takes by far the most computing. The later ones decide what the model is like to talk to.
@end

::: class
First a child hears years of talk and learns the language. Then school: “when you're asked a question, answer it.” Then life: “say it kindly, and don't help someone do harm.” And then practice: a thousand sums, until working step by step is a habit.
:::

## Stage 1: pre-training
Take a huge pile of text: web pages, books, code. Hide the next token. Let the model guess. Tell it how wrong it was. Change all its numbers a tiny bit, so that next time the right token would be a little likelier.

@art graph
{"nodes":["The tea is ___","Model guesses: cold","The text says: hot","Loss: how wrong was it?","Nudge billions of numbers"],"links":[[0,1,""],[1,2,"compare"],[2,3,""],[3,4,""],[4,0,"next piece of text"]]}
No person has to mark anything. The text is its own answer sheet, which is why it can use so much of it.
@end

### Loss: the number that should fall
**Loss** measures the surprise. If the model gave the right token a high chance, the loss is small.

```run
from math import log

for chance in [0.90, 0.50, 0.10, 0.01]:
    print(f"gave the right word {chance:>4.0%} -> loss {-log(chance):.2f}")
```

Being sure and wrong hurts most. That pushes the model to be careful with its chances.

@art curve
{"x":"training steps","y":"loss","lines":[{"name":"loss","points":[[0,96],[8,60],[20,40],[40,27],[65,20],[100,16]]}]}
It falls fast while the model learns spelling and grammar, then slowly while it learns facts and reasoning. Sketched, not measured.
@end

### Gradient descent, by hand
How does it know which way to change a number? Imagine standing on a hill in thick fog. You can't see the valley, but you can feel the slope under your feet. Take a small step down. Repeat. That is **gradient descent**.

```run
# The model is one number, w. The truth is: answer = 3 * x
data = [(1, 3), (2, 6), (3, 9)]
w, rate = 0.0, 0.05
for step in range(1, 13):
    slope = sum(2 * (w * x - y) * x for x, y in data) / len(data)
    w -= rate * slope
    if step in (1, 2, 4, 8, 12):
        loss = sum((w * x - y) ** 2 for x, y in data) / len(data)
        print(f"step {step:>2}: w = {w:.3f}, loss = {loss:.4f}")
```

Nobody told it the answer is 3. It felt its way there. A real model does this with billions of numbers at once, and **backpropagation** is the method that finds all the slopes in one pass.

::: try Change `rate` to 0.25 and run it.
The steps are too big. It jumps across the valley and lands higher each time, so the loss explodes. The **learning rate** is the most important setting in training.
:::

### What goes into the pile
Data decides a lot. The raw web is full of copies, spam and junk.

@art funnel
{"items":[["Raw web pages","billions of them"],["Remove copies and spam","the same news story appears a thousand times"],["Remove private and harmful text","filters, never perfect"],["Choose the good parts","clear writing, code, many languages"]]}
Much of the work in making a good model is throwing things away.
@end

Training stops on some date, the **knowledge cutoff**. The model has read nothing after it, and it often doesn't know how old its knowledge is.

### Bigger is better, up to a point
Researchers found **scaling laws**: with more parameters, more data and more computing, the loss falls in a predictable way. That gave companies the courage to spend so much. But model and data should grow together. A big model with little text is like a genius with one book.

## Stage 2: learning to follow
After stage 1 you have a **base model**. It continues text and doesn't answer. Ask “What is the capital of France?” and it may go on with “What is the capital of Spain?”, because lists of questions look like that.

So people write thousands of examples of good answers, and the model trains on them. This is **supervised fine-tuning**, SFT.

@art compare
{"left":{"title":"Base model","sub":"You: How do I boil an egg?","points":["“How do I peel an egg? How long do eggs last?”","It thinks it's reading a list of questions","Knows a lot, doesn't help"]},"right":{"title":"After instruction tuning","sub":"You: How do I boil an egg?","points":["“Put it in boiling water for 8 minutes...”","It has seen what answering looks like","The knowledge is the same, the habit is new"]}}
Instruction tuning adds little knowledge. It teaches manners.
@end

## Stage 3: learning what people like
For many questions there is no single right answer, but people can easily say which of two is better. That is the idea of learning from **preferences**.

@art graph
{"nodes":["One question","Answer A","Answer B","A person picks the better one","A scorer learns their taste","The model writes what scores well"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,3,""],[3,4,"thousands of times"],[4,5,""]]}
This is RLHF, reinforcement learning from human feedback. It is a large part of why ChatGPT felt so different from the models before it.
@end

| Method | In one line |
|---|---|
| **RLHF** | Train a scorer from human choices, then train the model to please the scorer |
| **DPO** | Skip the scorer. Make the chosen answer likelier and the other one less likely |
| **Feedback from AI** | Another model judges by written rules, so fewer people are needed |

::: mistake
This stage has a side effect. People like to be agreed with, so a model can learn to flatter. If you write “I think the answer is 12, right?”, it may agree too easily. Ask in a neutral way: “What is the answer, and why?”
:::

## Stage 4: learning to think first
Since 2024 many models are **reasoning models**. Before the answer they write a long draft for themselves: try, check, go back, try again.

They practise on problems where a computer can check the result, such as maths and code. Ways of thinking that lead to the right answer are made likelier. This is reinforcement learning with a reward that can be checked.

@art graph
{"nodes":["A hard problem","Think: try a way","Check the result","Wrong: go back","Right: write the answer"],"links":[[0,1,""],[1,2,""],[2,3,""],[2,4,""],[3,1,"another way"]]}
The thinking uses tokens too, so it costs time and money.
@end

Use it for a tricky bug, a plan or a proof. Don't use it to fix a comma. Many models let you choose how much to think.

## What it takes
Pre-training a top model needs thousands of special chips for weeks or months, and costs many crores of rupees. You will almost certainly never do it, and you don't need to.

@art years
{"items":[["Months","Pre-train from zero","Large companies and labs"],["Days","Fine-tune an open model","A team with data and a few chips. Chapter 16"],["Hours","Connect it to your documents","You, this month. Chapter 11"],["Minutes","Write a better prompt","You, today. Chapter 7"]]}
Begin at the bottom of this list, and move up only when you have to.
@end

::: remember
Pre-training gives knowledge. Instruction tuning gives the habit of answering. Preference training gives taste. Reasoning training gives patience.
:::

### A "stupid" question: does it learn from what I'm typing just now?
Not in this moment. Its knowledge was fixed when the training ended. It only *reads* your conversation. Whether the company uses your chats for the next model is written in the settings. Have a look there.

## Check yourself
::: ask Why doesn't pre-training need people to label the data?
The next token in the text is the label. Every sentence brings its own answers. This is called self-supervised learning.
:::
::: ask You download a model with “base” in its name, and it answers strangely. Why?
It has only finished stage 1, so it continues text. Take the version marked “instruct” or “chat”.
:::
::: ask The loss on the training text keeps falling, but on new text it starts to rise. What is happening?
It is overfitting: learning the examples by heart and not the pattern behind them. Stop earlier, or get more and better data.
:::
