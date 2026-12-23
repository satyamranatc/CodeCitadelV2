# Memory, Type Hints and Dataclasses
> How Python keeps and throws away objects, why changing one list changes another, and two tools that make bigger programs safer.
---
## Who cleans up?
In C, you ask for memory and you must give it back. Forget, and the program slowly eats the whole computer. Python cleans up for you.

Every object has a small counter: how many names or containers point to me? When it reaches zero, nobody can reach the object any more, so it's removed at once. This is **reference counting**.

```run
import sys

a = []
b = a
print(sys.getrefcount(a))
del b
print(sys.getrefcount(a))
```

The number is one more than you expect, because `getrefcount` itself holds the object while it looks. `del b` removes the **label**, not the list.

::: class
A library keeps a chair as long as someone is sitting on it. When the last person leaves, the chair is put away. `del` doesn't remove the chair. It makes one person stand up.
:::

### When two objects hold each other
```run
import gc

class Person:
    pass

a, b = Person(), Person()
a.friend, b.friend = b, a
del a, b

print(gc.collect() > 0)
```

Nobody outside can reach them, yet each still counts one from the other. The counter never gets to zero. So Python has a second helper, the **garbage collector**, which now and then looks for such circles and clears them.

## Can it change?
| Can't change (immutable) | Can change (mutable) |
|---|---|
| `int`, `float`, `bool`, `str`, `tuple` | `list`, `dict`, `set`, your own classes |

This one difference explains a whole family of bugs. What happens when you send a value to a function?

```run
def change(number, items):
    number = number + 1
    items.append("new")

n, things = 5, ["old"]
change(n, things)
print(n, things)
```

The function gets a label to the **same object** each time. `number + 1` makes a new number and moves the local label, so `n` stays. `append` changes the list itself, so everyone holding that list sees it.

### A "stupid" question: if Python ignores type hints, why write them?
For the readers. Your editor warns you before you run it, and in three months you'll know what goes in. A label on the jar doesn't stop anyone from filling in salt. But it helps.

::: remember
Changing an object is seen by everyone who holds it. Giving a name a new value is seen by nobody else.
:::

### A copy that isn't deep enough
```run
import copy

marks = [[80, 90], [60, 70]]
shallow = marks.copy()
deep = copy.deepcopy(marks)

marks[0][0] = 0
print(shallow)
print(deep)
```

A normal copy makes a new outer list, but the lists **inside** are still the same ones. `deepcopy` copies every level.

@art flow
{"items":[["marks","The outer list"],["shallow","A new outer list that points to the same inner lists"],["deep","A new outer list and new inner lists"]],"plain":true}
For a flat list of numbers, a shallow copy is enough.
@end

The same thing is behind this trap:

```run
grid = [[0] * 3] * 2
grid[0][0] = 9
print(grid)

grid = [[0] * 3 for _ in range(2)]
grid[0][0] = 9
print(grid)
```

`* 2` repeated the same inner list twice.

## Type hints
```run
def average(marks: list[float]) -> float:
    return sum(marks) / len(marks)

print(average([80, 90]))
```

The hints say: give me a list of numbers, and you'll get a number back. Python **doesn't check them** while running. So what's the use? Your editor reads them, completes your code, and warns you early. A tool called **mypy** checks the whole project:

```bash
python3 -m pip install mypy
mypy main.py
```

| Hint | Means |
|---|---|
| `str`, `int`, `bool` | Just that |
| `list[str]` | A list of text |
| `dict[str, int]` | Text keys, whole number values |
| `Optional[str]` | Text, or `None` |
| `Callable[[int], str]` | A function that takes an int and gives text |

You don't need hints in a ten-line script. In a project with three people, they're worth a lot.

## Dataclasses
A class that only holds data needs a lot of boring lines: `__init__`, `__repr__`, `__eq__`. Let Python write them:

```run
from dataclasses import dataclass, field

@dataclass
class Student:
    name: str
    marks: int = 0
    tags: list[str] = field(default_factory=list)

a = Student("Asha", 88)
print(a)
print(a == Student("Asha", 88))
```

`field(default_factory=list)` makes a fresh list for every student. You remember why from the chapter on functions.

Add `frozen=True` and the object can't be changed after it's made:

```run fails
from dataclasses import dataclass

@dataclass(frozen=True)
class Point:
    x: int
    y: int

Point(1, 2).x = 5
```

### Enum: a fixed set of choices
```run
from enum import Enum

class Status(Enum):
    PAID = "paid"
    PENDING = "pending"

s = Status("paid")
print(s, s is Status.PAID)
```

A typo such as `Status("payed")` fails at once, instead of hiding in your data for months.

## Metaclasses, in one minute
A class makes objects. What makes the class? Another class, called a **metaclass**. Normally it's `type`.

```run
class Student:
    pass

print(type(Student()))
print(type(Student))
```

You can write your own to change how classes are made. Frameworks such as Django do. You'll probably never need to. The man who wrote Python's sorting, Tim Peters, put it this way: if you wonder whether you need them, you don't.

## Practice
::: try Predict the output first, then run it.
Adding with `+` makes a new list. `+=` changes the same one.
```run
a = [1, 2]
b = a
a = a + [3]
print(a, b)

a = [1, 2]
b = a
a += [3]
print(a, b)
```
:::
::: try Make a frozen dataclass for a book, and use one as a dictionary key.
```run
from dataclasses import dataclass

@dataclass(frozen=True)
class Book:
    title: str
    author: str

stock = {Book("Godan", "Premchand"): 4}
print(stock[Book("Godan", "Premchand")])
```
:::
::: ask How does Python manage memory?
Mostly by reference counting: an object is removed as soon as nothing points to it. A garbage collector also runs from time to time and finds objects that only point to each other.
:::
