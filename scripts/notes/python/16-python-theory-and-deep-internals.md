# Inside Python
> Looking under the bonnet: bytecode, how a dictionary finds things so fast, and how to make slow code quicker.
---
## Reading bytecode
In chapter 1 you learned that Python turns your file into bytecode. You can look at it. The module is called `dis`, for "disassemble".

```run lone
import dis

def add(a, b):
    return a + b

print([step.opname for step in dis.get_instructions(add) if step.opname.startswith(("BINARY", "RETURN"))])
```

The names change a little from version to version. On the Python you have, `dis.dis(add)` prints the full list. The idea is always the same: Python uses a small pile of values, called a **stack**.

@art flow
{"items":[["Put a on the pile","a"],["Put b on the pile","a, b"],["Add","Take both off, put the sum on"],["Return","Hand over what is on top"]]}
Every Python expression becomes steps like these.
@end

::: class
A pile of plates. You put plates on top and take them from the top. To add, Python takes the two top plates and puts one new plate back.
:::

### Why this explains real things
`balance += 1` looks like one step. It's four: read, put 1, add, store. Another thread can step in between. That's exactly why chapter 12 needed a lock.

## Everything is an object
Numbers, functions, classes, modules: all of them are objects, with a type and attributes.

```run
def hello():
    """Says hi."""

print(hello.__name__, "|", hello.__doc__)
print((5).bit_length())
print(isinstance(len, object), isinstance(int, object))
```

Comfort has a price. In C a number takes 4 bytes. A Python number also carries its type and its counter:

```run
import sys
print(sys.getsizeof(5) > 20)
print(sys.getsizeof("") > 35)
```

### Small numbers are shared
CPython makes the numbers from -5 to 256 once, when it starts, and uses them again and again.

```run
a = int("256")
b = int("256")
print(a is b)

a = int("257")
b = int("257")
print(a is b)
```

It's a favourite interview trick, and the reason the rule is "compare with `==`".

## How a dictionary finds things at once
A list of a million names: to find one, Python may have to look at all of them. A dictionary needs about one step. How?

It works out a number from the key, its **hash**, and the hash says which drawer to open.

@art flow
{"items":[["Key","\"asha\""],["hash(key)","A big number worked out from the text"],["Which drawer","That number, fitted to the drawers there are"],["Open it","Check that the key is the same, and take the value"]]}
No searching. The key itself tells you where to look.
@end

Two keys may land in the same drawer. That's a **collision**, and Python then tries another place by a fixed rule. When the table is about two-thirds full, it makes a bigger one and moves everything over.

```run
print(hash(42), hash(42.0), 42 == 42.0)
print({42: "int", 42.0: "float"})
```

Equal things must have equal hashes. So `42` and `42.0` are one key, and the second value replaced the first.

| Job | list | dict or set |
|---|---|---|
| Is it in there? | Slower as it grows, O(n) | About the same always, O(1) |
| Add at the end | O(1) | O(1) |
| Get number 5 | O(1) | There are no positions |

## Where the memory goes
Asking the operating system for memory is slow. So CPython asks for large pieces and hands out small ones itself. This helper is called **pymalloc**, and it looks after everything up to 512 bytes.

That explains a thing people worry about: you delete a huge list, and the Task Manager shows that Python is still using a lot. It hasn't leaked. Python often keeps the space for the next objects.

### Smaller objects with __slots__
Every object normally carries a dictionary for its attributes. With millions of objects, that adds up. `__slots__` says exactly what there is:

```run
class Point:
    __slots__ = ("x", "y")
    def __init__(self, x, y):
        self.x, self.y = x, y

p = Point(1, 2)
print(hasattr(p, "__dict__"))
```

Use it for very many small objects. Otherwise don't bother.

## Making code faster
**Measure first.** Programmers are famously bad at guessing which part is slow.

```run
import timeit

numbers = list(range(5000))
as_set = set(numbers)

slow = timeit.timeit(lambda: 4999 in numbers, number=500)
fast = timeit.timeit(lambda: 4999 in as_set, number=500)
print("The set is at least 20 times faster:", slow > fast * 20)
```

For a whole program, `python3 -m cProfile -s cumtime main.py` lists where the time went.

The usual wins, best first:

1. **A better container.** Searching in a list inside a loop? Make it a set.
2. **Don't do the same work twice.** Move it out of the loop, or use `lru_cache`.
3. **Let C do it.** `sum()`, `sorted()` and `"".join()` are written in C. So is NumPy.
4. **Only then**, rewrite a small part in C, Cython or Rust.

```run
words = ["chai"] * 3

text = ""
for w in words:
    text += w + " "
print(text.strip())

print(" ".join(words))
```

Both give the same text. But strings can't change, so `+=` in a loop may copy everything again and again. For many pieces, use `join`.

::: mistake
Making code clever before it's slow. Unreadable code that saves two milliseconds is a bad trade.
:::

## Talking to C
Why is NumPy so fast when Python isn't? Its loops are written in C. Python is the steering wheel, and C is the engine. You can even call C yourself:

```python
import ctypes
libc = ctypes.CDLL(None)      # Mac and Linux
print(libc.abs(-5))           # 5
```

You may never write such code. But now you know why "Python is slow" and "Python runs most of AI" are both true.

## Practice
::: try This is slow for long lists. Make it fast: find the names that are in both.
```run
first = ["Asha", "Ravi", "Meera"]
second = ["Meera", "Kabir", "Asha"]

slow = [n for n in first if n in second]
in_second = set(second)
fast = [n for n in first if n in in_second]
print(slow == fast, fast)
```
With two lists of 10,000 names, the first does up to 100 million checks. The second does 10,000.
:::
::: ask Why can't a dictionary key be a list?
The hash is worked out from the value. If the list changed later, its hash would point to another drawer, and the entry could never be found. So Python refuses anything that can change.
:::

### A "stupid" question: do I have to know this to write programs?
No. You can drive for years without opening the bonnet. But the day it smokes, you'll be glad to know where the engine is. And interviewers love opening bonnets.

