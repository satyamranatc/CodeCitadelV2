# What Machine Learning Is
> What it means for a machine to learn, how AI, machine learning and deep learning fit together, the three ways of learning, and the path these notes take.
part: Start here
---
## Rules, or examples?
You want a program that says whether a mango is sweet. With the Python you know, you would write rules:

```python
if colour == "yellow" and smell > 5 and not hard:
    print("sweet")
```

Then a green mango turns out to be sweet. You add a rule. Then a yellow one is sour, and you add another. After fifty rules the program is a mess, and it's still wrong every day.

Your grandmother never wrote a rule. She has tasted thousands of mangoes, and now she just knows. **Machine learning is that second way.** You don't give the computer rules. You give it examples with answers, and it works out the rules by itself.

@art compare
{"left":{"title":"Ordinary program","sub":"You write the rules","points":["In: data and rules","Out: answers","Good when the rules are clear: tax, marks, a bill"]},"right":{"title":"Machine learning","sub":"It finds the rules","points":["In: data and answers","Out: rules, called a model","Good when you can't write the rules down: sweet, spam, a face"]}}
Look at what goes in and what comes out. The two are swapped.
@end

::: remember
A **model** is the set of rules that came out of the examples. **Training** is the work of finding them.
:::

## Boxes inside boxes
People use AI, ML and deep learning as if they were the same word. They sit inside each other.

@art rings
{"items":[["Artificial intelligence","Any machine that does something which seems to need thinking. Even a chess program with fixed rules."],["Machine learning","It learns the rules from examples. This is the first half of these notes."],["Deep learning","Machine learning with many layers of tiny sums, called a neural network. The second half."],["Generative AI","Deep learning that makes new text and pictures. It has its own notes, called Gen AI."]]}
Everything inside a ring also belongs to the rings around it.
@end

**Data science** is a job more than a box. It means getting answers out of data. Sometimes the answer is one chart, and sometimes it's a trained model.

## Three ways to learn
A child learns in more than one way, and so does a machine.

@art family
{"items":[["Supervised","With answers","Like a worksheet with the answer key at the back. You show many examples and the right answer for each.","House prices, spam, will it rain"],["Unsupervised","Without answers","Like sorting a box of mixed buttons. Nobody tells you the groups, but you still see them.","Groups of customers, strange payments"],["Reinforcement","By trying","Like learning to ride a cycle. You try, you fall, you do a little better next time.","Games, robots"]]}
About nine out of ten projects at work are the first kind, so these notes spend the most time there.
@end

Supervised learning has two kinds of question, and you will hear their names every day:

| Name | The answer is | Example |
|---|---|---|
| **Regression** | a number | What will this flat cost? |
| **Classification** | one of a few labels | Is this mail spam or not? |

::: ask Is "how many cups of chai will we sell tomorrow?" regression or classification? And "will it be a busy day, yes or no?"
The first is regression, because the answer is a number. The second is classification, because it is one of two labels. The same data can often answer both.
:::

## The words everybody uses
Here is a tiny table of mangoes. Every ML table in the world looks like this one.

@art grids
{"items":[{"name":"Six mangoes","head":["softness","smell","sweet?"],"rows":[["8","9","yes"],["7","8","yes"],["9","7","yes"],["2","3","no"],["3","1","no"],["1","2","no"]],"tone":[0,0,0,1,1,1]}],"arrows":[]}
Each row is one mango. The first two columns are what we know, and the last is what we want to know.
@end

- A row is an **example**, or a **sample**.
- The columns we know are **features**. Together they are called `X`.
- The column we want is the **label**, or **target**. It's called `y`.
- Giving the model a new row and asking for the answer is called **prediction**.

You will see `X` and `y` in every piece of ML code. Big X because it's a whole table, small y because it's one column.

```run
import pandas as pd

mangoes = pd.DataFrame({
    "softness": [8, 7, 9, 2, 3, 1],
    "smell":    [9, 8, 7, 3, 1, 2],
    "sweet":    ["yes", "yes", "yes", "no", "no", "no"],
})
X = mangoes[["softness", "smell"]]
y = mangoes["sweet"]
print("X has", X.shape[0], "examples and", X.shape[1], "features")
print("y is", list(y))
```

## How a project really goes
Training the model is one line of code. The work is around it.

@art graph
{"nodes":["A clear question","Collect data","Look at it and clean it","Make good features","Train a model","Test it on new data","Put it to use","Watch it"],"links":[[0,1,""],[1,2,""],[2,3,""],[3,4,""],[4,5,""],[5,3,"not good enough"],[5,6,"good enough"],[6,7,""]]}
You go around the loop in the middle many times. That isn't failing. That is the job.
@end

## When you should not use it
ML isn't always the clever choice. Use a plain `if` when the rule is known, when you have only a handful of examples, or when a wrong answer can't be allowed even once.

::: mistake
"We have data, so let's use AI." Start from the question instead: what would somebody **do** differently if they had the answer? If nobody would do anything, even a perfect model is worth nothing.
:::

## The road ahead
You know Python and pandas, so you are ready. Nothing here needs maths beyond Class 10, and every symbol is explained when it arrives.

@art stairs
{"items":[["Basics","A first model, and an honest test"],["ML","Lines, trees, neighbours, groups"],["Deep","Neural networks, pictures, text"],["Real","Putting it online, and the interview"]],"up":"you are here","over":"you can build it"}
Every step uses the one before. If something feels hard later, the answer is usually one step down.
@end

Press "Run it yourself" under the examples and change the numbers. Reading about swimming doesn't make you wet.

### A "stupid" question: does the machine understand what a mango is?
No. It has never tasted one. It has seen numbers for softness and smell, and noticed which ones went with "sweet". That's clever counting, and it's surprising how far you get with it.

## Check yourself
::: ask What goes into training, and what comes out?
Examples with their answers go in. A model comes out, which is a set of rules the computer found.
:::
::: ask A shop wants to sort its customers into groups, but nobody knows which groups there are. Which way of learning is that?
Unsupervised. There is no answer column to learn from.
:::
::: ask In a table of flats with area, floor, distance to the station and price, what are the features and what is the label, if you want to guess the price?
Area, floor and distance are the features, so they are X. Price is the label, so it's y.
:::
::: try Take one thing you decide every day, such as what to wear or which road to take. Write down four features, the label, and ask: is it regression or classification?
Example: which road to take. Features are the time, the weekday, rain and roadworks. The label is the road, so it's classification. If you wanted the minutes instead, it would be regression.
:::
