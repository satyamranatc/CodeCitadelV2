# Interview Questions and Practice
> The questions that really come up, the output puzzles, the coding problems, and how to talk while you solve them.
---
The night before the interview you know everything. In the chair opposite, your head is suddenly empty. It isn't because you don't know it. It's because you've never *said* it. So today we say it.

## Questions you should answer easily
Say each answer aloud before you open it. Knowing it in your head and saying it to a person are two different skills.

::: ask What is the difference between a list and a tuple?
A list can change, a tuple can't. So a tuple can be a dictionary key, and it's a little smaller. Use a list for a collection that grows, and a tuple for values that belong together, such as a date.
:::
::: ask What is the difference between `==` and `is`?
`==` compares values. `is` asks whether it's the same object in memory. Use `is` only for `None`.
:::
::: ask What are `*args` and `**kwargs`?
`*args` collects extra positional values into a tuple. `**kwargs` collects extra named values into a dictionary. They let a function accept any number of arguments, which is how decorators pass everything through.
:::
::: ask What is a decorator?
A function that takes a function and returns a new one with something added, such as logging or a permission check. `@name` above a function means `func = name(func)`.
:::
::: ask What is a generator, and why use one?
A function with `yield`. It gives one value at a time and remembers where it stopped. It saves memory, because the whole result is never held at once.
:::
::: ask What is the GIL?
A lock in CPython that lets one thread run Python code at a time. Threads still help when the program is waiting. For heavy calculation, use processes.
:::
::: ask What is the difference between a shallow and a deep copy?
A shallow copy makes a new outer container that points to the same inner objects. A deep copy copies every level.
:::
::: ask How is memory managed in Python?
By reference counting, plus a garbage collector that finds objects that only point to each other.
:::
::: ask What does `if __name__ == "__main__"` do?
The block under it runs only when the file is started directly, not when it's imported.
:::
::: ask What is the difference between append and extend?
`append` adds one item, even if that item is a list. `extend` adds every item from another list.
:::
::: ask Is Python pass by value or pass by reference?
Neither, exactly. It passes a reference to the object, often called "pass by object reference". A function can change a list you give it, but giving the parameter a new value doesn't affect the caller.
:::

## What does this print?
Decide first. Then look. These are asked because each one tests a real idea.

::: ask `print([1, 2, 3][::-1][0])`
```run
print([1, 2, 3][::-1][0])
```
The slice turns the list around, and then you take the first one.
:::
::: ask Three functions made in a loop. What does each return?
```run
funcs = [lambda: i for i in range(3)]
print([f() for f in funcs])
```
All of them look up `i` when they are **called**. By then the loop is over and `i` is 2. Write `lambda i=i: i` to keep each value.
:::
::: ask `print(bool([]), bool([0]), bool("0"))`
```run
print(bool([]), bool([0]), bool("0"))
```
Empty is False. A list with something in it is True, even if that something is 0.
:::
::: ask A name is read before it's set inside a function.
```run fails
x = 10
def show():
    print(x)
    x = 5
show()
```
Because the function sets `x` somewhere, Python treats `x` as local in the **whole** function. At the print, the local one has no value yet.
:::
::: ask `print(0.1 + 0.2 == 0.3)` and `print(round(2.5), round(3.5))`
```run
print(0.1 + 0.2 == 0.3)
print(round(2.5), round(3.5))
```
Decimals aren't stored exactly. And `round` sends a perfect half to the nearest **even** number. Banks like that, because the errors cancel out.
:::
::: ask What happens to `a`?
```run
a = (1, [2, 3])
a[1].append(4)
print(a)
```
The tuple can't change **which** objects it holds. But the list inside it can still change itself.
:::

## Coding questions, easy to medium
Say the plain idea first. Then make it better. That conversation is what they're really listening to.

::: try Reverse the words in a sentence.
```run
text = "learn python every day"
print(" ".join(text.split()[::-1]))
```
:::
::: try Are two words anagrams?
Sorting works. Counting is faster for long words.
```run
from collections import Counter
print(Counter("listen") == Counter("silent"))
```
:::
::: try Find the first letter that appears only once.
```run
from collections import Counter

def first_unique(word):
    count = Counter(word)
    for letter in word:
        if count[letter] == 1:
            return letter

print(first_unique("swiss"))
```
:::
::: try Two Sum: which two positions add up to the target?
The plain way checks every pair, and that's slow. Better: for each number, ask "have I already seen the number I need?" A dictionary answers at once.
```run
def two_sum(numbers, target):
    seen = {}
    for i, n in enumerate(numbers):
        if target - n in seen:
            return seen[target - n], i
        seen[n] = i

print(two_sum([2, 7, 11, 15], 9))
```
:::
::: try Are the brackets balanced?
Every closing bracket must match the **last** one opened. Last in, first out: that's a stack, and a list works as one.
```run
def balanced(text):
    pairs, stack = {")": "(", "]": "[", "}": "{"}, []
    for c in text:
        if c in "([{":
            stack.append(c)
        elif c in pairs:
            if not stack or stack.pop() != pairs[c]:
                return False
    return not stack

print(balanced("{[()]}"), balanced("{[(])}"), balanced("(("))
```
:::
::: try Binary search in a sorted list.
Look in the middle, and throw away half each time. A million items need about 20 looks.
```run
def search(items, target):
    low, high = 0, len(items) - 1
    while low <= high:
        mid = (low + high) // 2
        if items[mid] == target:
            return mid
        if items[mid] < target:
            low = mid + 1
        else:
            high = mid - 1
    return -1

print(search([3, 8, 15, 23, 42], 23), search([3, 8, 15], 4))
```
:::
::: try The longest piece of a word without a repeated letter.
Slide a window along the word. When a letter repeats, move the left edge past the old one.
```run
def longest(word):
    last, start, best = {}, 0, 0
    for i, letter in enumerate(word):
        if last.get(letter, -1) >= start:
            start = last[letter] + 1
        last[letter] = i
        best = max(best, i - start + 1)
    return best

print(longest("abcabcbb"), longest("bbbb"))
```
:::
::: try Flatten a list that has lists inside lists.
```run
def flatten(items):
    for item in items:
        if isinstance(item, list):
            yield from flatten(item)
        else:
            yield item

print(list(flatten([1, [2, [3, 4]], 5])))
```
:::

## Build something small
A finished small project says more than ten certificates. Here's a complete one, an expense tracker, that uses nearly everything from these notes:

```run
from collections import defaultdict
from dataclasses import dataclass

@dataclass(frozen=True)
class Expense:
    what: str
    amount: int
    kind: str

class Tracker:
    def __init__(self):
        self._items = []

    def add(self, what, amount, kind="other"):
        if amount <= 0:
            raise ValueError("The amount must be more than zero")
        self._items.append(Expense(what, amount, kind))

    def by_kind(self):
        totals = defaultdict(int)
        for e in self._items:
            totals[e.kind] += e.amount
        return dict(sorted(totals.items(), key=lambda pair: -pair[1]))

    def __len__(self):
        return len(self._items)

t = Tracker()
t.add("Bus pass", 600, "travel")
t.add("Chai", 45, "food")
t.add("Thali", 120, "food")

print(len(t), "expenses")
for kind, total in t.by_kind().items():
    print(f"{kind:<8} ₹{total:>5}")
```

Now make it yours, one step at a time:

1. Save to a JSON file, so it remembers. (Chapter 10)
2. Write five tests for it. (Chapter 15)
3. Move the data to SQLite. (Chapter 13)
4. Put a FastAPI door on it, and open `/docs`. (Chapter 14)
5. Push it to GitHub with a README that says what it does and how to run it.

## Writing code others like to read
**PEP 8** is Python's style guide. The parts that matter most:

| Thing | Style |
|---|---|
| Variables and functions | `total_fee`, `send_mail()` |
| Classes | `StudentReport` |
| Constants | `MAX_MARKS` |
| Indent | 4 spaces, never tabs |
| Imports | At the top: built-in first, then installed, then your own |

And beyond style: a function should do one thing. If you need the word "and" to say what it does, it's two functions.

## In the interview room
1. **Repeat the question** in your own words. Half of all wrong answers are answers to another question.
2. **Ask about the edges.** Can the list be empty? Can there be repeats?
3. **Say the simple way first**, even if it's slow. Then improve it.
4. **Talk while you write.** Silence tells them nothing.
5. **Try one example by hand** before you say "done".
6. **Say how fast it is.** "One pass over the list, so O(n)."

When you don't know something, say so, and then say how you'd find out. "I haven't used asyncio in a project. I know it's for programs that wait a lot, and I'd start with the official docs." That's a much better answer than a confident guess.

### About your projects
Be ready for these four, for every project on your resume:

- What problem does it solve, and for whom?
- Why did you choose this tool and not another?
- What was the hardest bug, and how did you find it?
- What would you do differently today?

### A "stupid" question: do they really want me to reverse a string by hand?
They want to hear how you think. Say `s[::-1]`, smile, and then do it with a loop when they ask. Knowing both ways is the answer.

::: remember
Only put on your resume what you can explain for five minutes. One project you know deeply is worth more than six you followed from a video.
:::
