# Modules and Packages
> Splitting a program into files, and using the hundreds of tools that come with Python.
---
## A module is a file
At 50 lines, one file is fine. At 2,000 lines, nobody can find anything. So you split it. Every `.py` file is a **module**, and another file can **import** it.

```python
# billing.py
GST = 0.05

def total(price, quantity):
    return price * quantity * (1 + GST)
```

```python
# main.py, in the same folder
import billing

print(billing.total(100, 2))
```

| You write | You use |
|---|---|
| `import math` | `math.sqrt(16)` |
| `from math import sqrt` | `sqrt(16)` |
| `import statistics as st` | `st.mean([1, 2, 3])` |
| `from math import *` | Please don't |

```run
import math
from statistics import mean

print(math.sqrt(16), math.pi)
print(mean([45, 67, 82]))
```

::: mistake
`from math import *` pours every name into your file. If two modules have the same name, the second one silently wins, and no reader can tell where `sqrt` came from.
:::

### Where Python looks
First in the built-in modules, then in the folder of the file you started, then in the installed packages. The first match wins. That's why your own file called `random.py` breaks `import random`.

## The line at the bottom of every file
You will see this everywhere:

```run
def total(price, quantity):
    return price * quantity

if __name__ == "__main__":
    print("Testing:", total(100, 2))
```

Importing a module **runs** it from top to bottom. You want the functions, but not the test lines. Python gives every file a name, `__name__`:

- If you **run** the file, its name is `"__main__"`.
- If someone **imports** it, its name is the file's name, such as `"billing"`.

So everything under that `if` happens only when you run the file yourself.

::: class
At home you sing loudly. At a friend's house you don't. `if __name__ == "__main__":` means "only if I'm at home".
:::

## The tools that come with Python
People say Python comes with the batteries included. You don't have to install any of these.

```run
import random
import datetime as dt

random.seed(7)
print(random.randint(1, 6) in range(1, 7))

start = dt.date(2026, 1, 1)
print(start + dt.timedelta(days=45))
print((dt.date(2026, 8, 15) - start).days, "days")
print(start.strftime("%d %B %Y, %A"))
```

| Module | For |
|---|---|
| `math`, `statistics` | Square roots, averages |
| `random` | Games, shuffling. For passwords use `secrets` |
| `datetime` | Dates and times |
| `pathlib`, `os` | Files and folders |
| `json`, `csv` | Reading and writing data |
| `re` | Finding patterns in text |
| `collections` | `Counter`, `defaultdict`, `deque` |
| `itertools` | Combinations and clever loops |

### Files and folders with pathlib
```run
from pathlib import Path

p = Path("reports") / "2026" / "marks.csv"
print(p.name, p.suffix, p.stem)
print(p.exists())
```

The `/` joins folders correctly on Windows, Mac and Linux.

### Patterns with re
"Find every phone number in this text." You can't search for a fixed word. You describe the **shape** instead:

```run
import re

text = "Call Asha on 9876543210 or Ravi on 9123456780."
print(re.findall(r"\d{10}", text))
print(re.sub(r"\d{6}(\d{4})", r"******\1", text))
```

`\d` means a digit and `{10}` means ten of them. Write patterns with `r"..."`, so Python leaves the backslashes alone.

| Piece | Means |
|---|---|
| `\d` `\w` `\s` | A digit, a letter or digit or underscore, a space |
| `+` `*` `?` | One or more, any number, perhaps one |
| `{3}` | Exactly three |
| `^` `$` | The start, the end |
| `[abc]` | One of these |

### Two helpers from collections
```run
from collections import defaultdict, deque

by_city = defaultdict(list)
for name, city in [("Asha", "Indore"), ("Ravi", "Bhopal"), ("Meera", "Indore")]:
    by_city[city].append(name)
print(dict(by_city))

line = deque(["first", "second"])
line.append("third")
print(line.popleft())
```

`defaultdict(list)` gives every new key an empty list, so you never check whether it's there. `deque` is fast at both ends, which makes it right for a queue.

## A package is a folder of modules
When there are many files, group them in folders.

```text
institute/
├── main.py
└── fees/
    ├── __init__.py
    ├── billing.py
    └── receipts.py
```

```python
# main.py
from fees.billing import total
```

`__init__.py` runs when the package is first imported. It's often empty. You can use it to offer a shorter way in:

```python
# fees/__init__.py
from .billing import total
```

Now others can write `from fees import total`. The dot means "from this same folder".

::: mistake
Two files that import each other. `a.py` starts, asks for `b.py`, which asks for `a.py`, which isn't finished. You see "cannot import name … (most likely due to a circular import)". Move what both need into a third file.
:::

## Packages from the internet
PyPI has packages made by other people. You installed one with pip in chapter 2. Before you depend on one, check three things on its page: when was it last updated, how many people use it, and does its licence allow your use?

## Practice
::: try How many days are left from 15 January 2026 to 26 January 2026?
```run
from datetime import date
print((date(2026, 1, 26) - date(2026, 1, 15)).days)
```
:::
::: try Take all the email addresses out of a text.
```run
import re
text = "Write to asha@example.com or help@primestep.in today"
print(re.findall(r"[\w.]+@[\w.]+\.\w+", text))
```
:::
::: try List every pair you can make from three names.
```run
from itertools import combinations
for a, b in combinations(["Asha", "Ravi", "Meera"], 2):
    print(a, "and", b)
```
:::
::: ask What is the difference between a module, a package and a library?
A module is one `.py` file. A package is a folder of modules. A library is a loose word for code made for others to use, usually one or more packages.
:::

### A "stupid" question: I called my file random.py, and now nothing works!
A classic. You write `import random`, and Python finds *your* file first. Rename it, and it's fine again. Everyone does this exactly once.

