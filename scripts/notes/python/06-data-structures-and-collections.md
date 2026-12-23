# Lists, Tuples, Dictionaries and Sets
> Keeping many values together, and choosing the right container for the job.
---
Look into your school bag. A list of things to do, in order. Your date of birth, which never changes. A phone book, where you look for the name and find the number. And the stamps you collected, each one only once. Four containers, and you've used them all.

## Four containers
One variable for one student is fine. For forty students you need a container. Python gives you four, and each has a different talent.

@art family
{"items":[["list","In order, can change","A queue at the ticket window","[10, 20, 30]"],["tuple","In order, fixed","A date of birth","(15, 8, 1947)"],["dict","Look up by a name","A phone's contacts","{\"asha\": 98765}"],["set","No repeats, no order","Who came today","{\"asha\", \"ravi\"}"]]}
Most of programming is choosing the right one of these.
@end

## Lists
A list keeps things in order, and you can change it whenever you like.

```run
students = ["Asha", "Ravi", "Meera"]
students.append("Kabir")
students[1] = "Ravi K"
print(students)
print(students[0], students[-1])
print(len(students))
```

Positions start at 0, just as they do in text. Slices work too:

```run
marks = [45, 67, 82, 90, 38]
print(marks[1:4])
print(marks[:2])
print(marks[::-1])
```

Ask for a position that isn't there, and Python stops:

```run fails
marks = [45, 67, 82]
print(marks[3])
```

Three items have the positions 0, 1 and 2. This is the most common list error in the world.

| Method | What it does |
|---|---|
| `append(x)` | Adds one item at the end |
| `extend([x, y])` | Adds every item of another list |
| `insert(0, x)` | Puts it at a position |
| `remove(x)` | Takes out the first one with that value |
| `pop()` | Takes out the last one and gives it to you |
| `sort()` | Sorts this list |
| `index(x)` | Finds its position |
| `count(x)` | Counts how many there are |

### sort and sorted
```run
marks = [45, 90, 38]
print(sorted(marks))
print(marks)
marks.sort(reverse=True)
print(marks)
```

`sorted()` gives you a new list. `.sort()` changes the list you have, and gives back `None`.

::: mistake
`marks = marks.sort()`. Now `marks` is `None` and your data is gone. Write only `marks.sort()`.
:::

### Two names, one list
```run
first = ["chai", "poha"]
second = first
second.append("samosa")
print(first)
```

You changed `second`, and `first` changed too. `second = first` doesn't copy the list. It puts a second label on the **same** list. When you want a copy, ask for one:

```run
first = ["chai", "poha"]
second = first.copy()
second.append("samosa")
print(first)
print(second)
```

::: class
You share a Google Doc with a friend. They delete a line, and it's gone for you as well. `second = first` shares the link. `first.copy()` makes a copy of the document.
:::

## Tuples
A tuple is a list that promises not to change. Use it for things that belong together.

```run
birthday = (15, 8, 1947)
day, month, year = birthday
print(year)
```

Taking it apart into names is called **unpacking**. A star collects the rest:

```run
first, *middle, last = [10, 20, 30, 40, 50]
print(first, middle, last)
```

```run fails
birthday = (15, 8, 1947)
birthday[0] = 16
```

Why have something that can't change? Because it's safe to share, and because it can be a key in a dictionary, which a list can't.

::: mistake
`(5)` is just the number 5 in brackets. A tuple with one item needs a comma: `(5,)`.
:::

## Dictionaries
In a list you find things by position. In a dictionary you find them by **name**. Each entry is a key and its value.

```run
student = {"name": "Asha", "city": "Indore", "marks": 88}
print(student["city"])

student["marks"] = 91
student["phone"] = "98765"
print(student)
```

Ask for a key that isn't there and you get an error. `get` is the gentle way:

```run
student = {"name": "Asha"}
print(student.get("email"))
print(student.get("email", "not given"))
```

```run fails
student = {"name": "Asha"}
print(student["email"])
```

Going through one:

```run
prices = {"chai": 15, "poha": 30, "samosa": 20}

for item, price in prices.items():
    print(f"{item:<8} ₹{price}")

print(sum(prices.values()))
print("poha" in prices)
```

`.keys()` gives the names, `.values()` the values, and `.items()` both. `in` looks at the **keys**.

### Counting, the job dictionaries love
```run
votes = ["Asha", "Ravi", "Asha", "Meera", "Asha", "Ravi"]

count = {}
for name in votes:
    count[name] = count.get(name, 0) + 1
print(count)
```

"Give me the count so far, or 0 if this is the first one, and add 1." Learn this line. It answers a surprising number of interview questions. Python also has it ready-made:

```run
from collections import Counter

votes = ["Asha", "Ravi", "Asha", "Meera", "Asha", "Ravi"]
print(Counter(votes).most_common(2))
```

### A "stupid" question: why do we count from 0? My first student isn't number zero!
Think of it as "how many steps from the start?" To the first one it's zero steps. Floors work like that too: the ground floor, and then the first.

::: remember
Looking something up in a dictionary takes about the same time whether it has ten keys or ten million. In a list, Python has to check the items one by one. When you search often, use a dictionary or a set.
:::

## Sets
A set keeps each thing only once, and is very quick at answering "is it in there?"

```run
visits = ["Asha", "Ravi", "Asha", "Asha", "Meera"]
print(len(visits), "visits by", len(set(visits)), "people")
```

Sets can be compared, the way you did with circles in school:

```run
python = {"Asha", "Ravi", "Meera"}
sql = {"Ravi", "Kabir", "Meera"}

print(sorted(python & sql))
print(sorted(python | sql))
print(sorted(python - sql))
print(sorted(python ^ sql))
```

@art venn
{"items":[["python & sql","inner","In both"],["python | sql","full","In either one"],["python - sql","leftonly","In the first, not the second"]]}
The fourth one, `^`, is everything except the middle.
@end

A set has no order, so we used `sorted()` to print it neatly. And `{}` makes an empty **dictionary**. An empty set is `set()`.

## Comprehensions: a list in one line
You often take a list, do something to each item, and collect the results:

```run
marks = [45, 67, 82, 90, 28]

passed = []
for m in marks:
    if m >= 33:
        passed.append(m + 5)
print(passed)
```

The same thing as one sentence:

```run
marks = [45, 67, 82, 90, 28]
print([m + 5 for m in marks if m >= 33])
```

Read it as: "m plus 5, for each m in marks, if m is at least 33." It works for dictionaries and sets too:

```run
names = ["Asha", "Ravi", "Meera"]
print({name: len(name) for name in names})
print(sorted({len(name) for name in names}))
```

::: mistake
Squeezing three loops and two conditions into one line because you can. If you can't read it aloud in one breath, write a normal loop.
:::

## Practice
::: try Find the second highest mark in `[45, 90, 82, 90, 67]`.
90 is there twice, so remove the repeats first.
```run
marks = [45, 90, 82, 90, 67]
print(sorted(set(marks))[-2])
```
:::
::: try Count how often each word appears in a sentence.
```run
text = "the cat and the dog and the bird"
count = {}
for word in text.split():
    count[word] = count.get(word, 0) + 1
print(count)
```
:::
::: try Print the students from highest to lowest marks.
`key` tells sorted what to look at. Here it looks at the second part of each pair.
```run
marks = {"Asha": 88, "Ravi": 64, "Meera": 91}
for name, mark in sorted(marks.items(), key=lambda pair: pair[1], reverse=True):
    print(name, mark)
```
:::
::: ask Why can't a list be a key in a dictionary?
A dictionary finds a key by a number worked out from its value, called a hash. If the key could change afterwards, the number would no longer match and the entry would be lost. So keys have to be immutable: text, numbers, and tuples of those.
:::
