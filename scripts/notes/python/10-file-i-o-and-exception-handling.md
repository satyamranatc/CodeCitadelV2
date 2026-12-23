# Files and Errors
> Keeping data after the program ends, and dealing calmly with things that go wrong.
---
Load shedding. The computer goes dark in the middle of your work. What you saved is there tomorrow. What you hadn't isn't. That's the whole difference between a variable and a file.

## Why files
Variables live in memory. Close the program and they're gone. A **file** stays on the disk.

```run
with open("notes.txt", "w", encoding="utf-8") as file:
    file.write("Learn loops\n")
    file.write("Learn functions\n")

with open("notes.txt", encoding="utf-8") as file:
    print(file.read())
```

The second value is the **mode**. Choose it carefully:

| Mode | Meaning | If the file exists | If it doesn't |
|---|---|---|---|
| `"r"` | Read. The default | Opens it | Error |
| `"w"` | Write | **Empties it first** | Makes it |
| `"a"` | Append | Adds at the end | Makes it |
| `"x"` | Make a new one | Error | Makes it |

::: mistake
Opening an important file with `"w"` just to look at it. It's emptied the moment it opens, before you write a single letter.
:::

Always write `encoding="utf-8"`. Without it, Hindi text or ₹ may work on your Mac and break on someone's Windows computer.

### Reading line by line
`read()` brings the whole file into memory. For a large one, go line by line:

```run
with open("marks.txt", "w") as f:
    f.write("Asha 88\nRavi 64\nMeera 91\n")

with open("marks.txt") as f:
    for line in f:
        name, marks = line.strip().split()
        print(name, int(marks) + 5)
```

`strip()` removes the invisible `\n` at the end of each line.

## What with does
A file you open must be closed. If the program crashes before the closing line, it never happens. `with` closes it **whatever happens**, even after an error.

::: class
A door that closes by itself. You don't have to remember, and it closes even if you run out in a hurry.
:::

Anything with a beginning and an end can work like this: a database connection, a lock, a timer. These are called **context managers**, and you can write your own:

```run
from contextlib import contextmanager

@contextmanager
def section(title):
    print(f"--- {title}")
    yield
    print("--- end")

with section("Marks"):
    print("Asha 88")
```

Everything before `yield` happens at the start, and everything after it at the end.

## CSV and JSON
**CSV** is a table as text, the kind Excel can open. Let the module do the splitting. A value may have a comma inside it.

```run
import csv

rows = [{"name": "Asha", "city": "Indore, MP"}, {"name": "Ravi", "city": "Bhopal"}]
with open("people.csv", "w", newline="", encoding="utf-8") as f:
    writer = csv.DictWriter(f, fieldnames=["name", "city"])
    writer.writeheader()
    writer.writerows(rows)

with open("people.csv", encoding="utf-8") as f:
    for row in csv.DictReader(f):
        print(row["name"], "lives in", row["city"])
```

**JSON** is how programs send data to each other. It looks almost like Python.

```run
import json

student = {"name": "Asha", "marks": [88, 91], "active": True, "phone": None}
text = json.dumps(student)
print(text)

back = json.loads(text)
print(back["marks"][0])
```

`True` became `true` and `None` became `null`. `dumps` and `loads` work with text, and the **s** stands for string. `dump` and `load` work with a file.

::: mistake
Everything you read from a CSV is **text**. Add `row["marks"] + 5` and you get an error. Turn it into a number first.
:::

## When things go wrong
A user types "twenty" for their age. A file is missing. The internet is down. These aren't bugs in your code. They're life, and your program should survive them.

```run in=twenty
try:
    age = int(input("Age: "))
    print("Next year:", age + 1)
except ValueError:
    print("Please type a number, such as 20")
```

Python tries the lines under `try`. If one fails with a `ValueError`, it jumps to the `except`. Without it, the program would have stopped with red text.

### The full shape
```run
def divide(a, b):
    try:
        result = a / b
    except ZeroDivisionError:
        print("You can't divide by zero")
    except TypeError as error:
        print("Wrong kind of value:", error)
    else:
        print("Answer:", result)
    finally:
        print("Finished")

divide(10, 2)
divide(10, 0)
divide(10, "2")
```

@art flow
{"items":[["try","The risky work"],["except","Only if that error happened"],["else","Only if nothing went wrong"],["finally","Always. For cleaning up"]],"plain":true}
You need try and at least one of the others. Most code uses only try and except.
@end

::: mistake
A bare `except:` with `pass` under it. It swallows everything, even your own spelling mistakes, and the program fails in silence. Name the error you expect, and keep only the risky line inside `try`.
:::

### Errors you'll meet often
| Error | Usually means |
|---|---|
| `NameError` | A spelling mistake, or the name isn't made yet |
| `TypeError` | The wrong kind of value, such as text plus a number |
| `ValueError` | Right kind, impossible value, such as `int("hi")` |
| `IndexError` | That position isn't in the list |
| `KeyError` | That key isn't in the dictionary |
| `AttributeError` | That object has no such method. Often it is `None` |
| `FileNotFoundError` | Wrong name, or you're in another folder |

They form a family. `IndexError` and `KeyError` are both a `LookupError`, and nearly all of them are an `Exception`. Catching a parent catches its children.

### Reading a traceback
Read it from the **bottom**. The last line says what went wrong. The line above it says where. Everything higher up is how the program got there.

## Raising your own
If someone gives your function nonsense, say so at once. Don't return a strange value and hope.

```run
class NotEnoughMoney(Exception):
    """Raised when a withdrawal is larger than the balance."""

def withdraw(balance, amount):
    if amount <= 0:
        raise ValueError("The amount must be more than zero")
    if amount > balance:
        raise NotEnoughMoney(f"You have ₹{balance}, and asked for ₹{amount}")
    return balance - amount

try:
    withdraw(500, 800)
except NotEnoughMoney as error:
    print(error)
```

Your own error class gives the problem a name, so others can catch exactly that one.

## Practice
::: try Keep asking until the person types a whole number.
```run in=abc|4.5|7
while True:
    try:
        n = int(input("Number: "))
        break
    except ValueError:
        print("That isn't a whole number")
print("Thank you,", n)
```
:::
::: try Count the lines and words in a text file.
```run
with open("poem.txt", "w") as f:
    f.write("small steps\nevery single day\n")

with open("poem.txt") as f:
    lines = f.readlines()
print(len(lines), "lines", sum(len(l.split()) for l in lines), "words")
```
:::
::: try Save settings as JSON, and use defaults if the file isn't there.
```run
import json

def load_settings():
    try:
        with open("settings.json") as f:
            return json.load(f)
    except FileNotFoundError:
        return {"theme": "light"}

print(load_settings())
with open("settings.json", "w") as f:
    json.dump({"theme": "dark"}, f)
print(load_settings())
```
:::
::: ask What does `finally` do if there's a `return` inside `try`?
It still runs, just before the function really returns. If `finally` has its own `return`, that one wins, which is confusing. So don't return from `finally`.
:::

### A "stupid" question: if I catch every error, does my program never crash?
It never crashes, and it never tells you the truth either. An empty `except: pass` is like taking the battery out of the smoke alarm. Catch what you expect, and let the rest shout.

