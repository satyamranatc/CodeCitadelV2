# Functions
> Writing a piece of work once and using it anywhere: parameters, scope, lambdas, decorators and generators.
---
## Why functions exist
You calculate a bill in three places in your program. The tax changes. You fix two of them and forget the third. A **function** keeps the work in one place, with a name.

```run
def bill(price, quantity):
    total = price * quantity
    return total * 1.05

print(bill(100, 2))
print(bill(40, 5))
```

`def` describes the work. Nothing happens yet. It runs when you **call** it, with brackets.

::: class
A mixer grinder is a function. You put things in (the parameters), it does its work, and something comes out (the return value). Tomorrow you put in different things. You don't build a new mixer.
:::

### return is not print
This confuses nearly everyone at first. `print` shows something to a **person**. `return` gives something back to the **program**.

```run
def add_print(a, b):
    print(a + b)

def add_return(a, b):
    return a + b

x = add_print(2, 3)
y = add_return(2, 3)
print(x, y)
```

`x` is `None`, because `add_print` gave nothing back. You can't do any more work with it. Also, `return` ends the function at once. Lines after it don't run.

## Parameters
```run
def greet(name, city="Indore", polite=False):
    start = "Namaste" if polite else "Hi"
    return f"{start} {name} from {city}"

print(greet("Asha"))
print(greet("Ravi", "Bhopal"))
print(greet("Meera", polite=True))
```

- By **position**: the first value goes to the first name.
- By **name**: `polite=True`. The order doesn't matter, and the reader knows what it is.
- With a **default**: you may leave it out.

### Any number of values
One star collects the extra positions into a tuple. Two stars collect the extra names into a dictionary.

```run
def total(*numbers):
    return sum(numbers)

def profile(**details):
    for key, value in details.items():
        print(f"{key}: {value}")

print(total(10, 20, 30))
profile(name="Asha", city="Indore")
```

You'll see them written as `*args` and `**kwargs`. The stars do the work. The names are only a habit.

::: mistake
Using a list as a default value. It's made **once**, when Python reads the `def`, and then shared by every call:
```run
def add(item, basket=[]):
    basket.append(item)
    return basket

print(add("chai"))
print(add("poha"))
```
The second basket already had chai in it. Use `None`, and make a new list inside:
```run
def add(item, basket=None):
    if basket is None:
        basket = []
    basket.append(item)
    return basket

print(add("chai"))
print(add("poha"))
```
This is one of the most popular Python interview questions.
:::

## Where a name can be seen
A name made inside a function lives only there.

```run fails
def work():
    secret = 42

work()
print(secret)
```

When you use a name, Python looks in four places, in this order. The first letters spell **LEGB**.

@art nest
{"layers":[["Built-in","print, len, range"],["Global","names at the top of your file"],["Enclosing","names in the function around this one"],["Local","names in this function. Looked at first"]]}
Python starts in the innermost box and works its way out.
@end

```run
city = "Indore"

def show():
    city = "Bhopal"
    print("inside:", city)

show()
print("outside:", city)
```

The `city` inside is a new name that happens to look the same. To change the outer one you would write `global city`. Try not to. A function that takes values in and returns a result is much easier to understand than one that quietly changes things outside.

## Functions are values too
You can give a function to another function. `sorted` uses this all the time.

```run
students = [("Asha", 88), ("Ravi", 64), ("Meera", 91)]

def marks_of(student):
    return student[1]

print(sorted(students, key=marks_of))
```

For something this small there is `lambda`: a function without a name, in one line.

```run
students = [("Asha", 88), ("Ravi", 64), ("Meera", 91)]
print(sorted(students, key=lambda s: s[1], reverse=True))
```

### map, filter and reduce
```run
from functools import reduce

marks = [45, 28, 90]
print(list(map(lambda m: m + 5, marks)))
print(list(filter(lambda m: m >= 33, marks)))
print(reduce(lambda a, b: a + b, marks))
```

`map` changes each one, `filter` keeps some, and `reduce` boils them all down to one. In everyday Python, a comprehension usually reads better than `map` or `filter`. You should still recognise them.

## Decorators: wrapping a function
You want to know how often each function is called, without touching the functions themselves. A **decorator** takes a function and gives back a new one with something added around it.

```run
from functools import wraps

def shout(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        print(f"Calling {func.__name__}")
        result = func(*args, **kwargs)
        print("Done")
        return result
    return wrapper

@shout
def add(a, b):
    return a + b

print(add(2, 3))
```

`@shout` above `add` is a short way of writing `add = shout(add)`.

@art nest
{"layers":[["wrapper","print(\"Calling add\")"],["your function","return a + b"]]}
Gift wrapping. The gift inside is the same. `wraps` keeps the name tag on it.
@end

You'll meet decorators everywhere: `@app.get("/")` in FastAPI, `@property` in classes, and `@lru_cache`, which remembers answers:

```run
from functools import lru_cache

@lru_cache
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)

print(fib(80))
```

Without the cache, this one would take longer than your lifetime.

## Generators: one at a time
A function with `yield` doesn't give everything at once. It gives one value, pauses, and continues when you ask for the next.

```run
def countdown(n):
    while n > 0:
        yield n
        n -= 1

for number in countdown(3):
    print(number)
```

Why is that useful? Memory. A list of a million numbers holds all million. A generator holds one.

```run
import sys

print(sys.getsizeof([n * n for n in range(1_000_000)]) > 8_000_000)
print(sys.getsizeof(n * n for n in range(1_000_000)) < 1_000)
print(sum(n * n for n in range(1_000_000)))
```

::: class
A list is a full bucket of water. You carry it all. A generator is a tap. You open it when you need some.
:::

::: mistake
Using a generator twice. Once it's finished, it's empty:
```run
squares = (n * n for n in range(4))
print(list(squares))
print(list(squares))
```
:::

## Recursion: a function that calls itself
```run
def factorial(n):
    if n <= 1:
        return 1
    return n * factorial(n - 1)

print(factorial(5))
```

Every recursion needs two things: a case where it **stops**, and a step that gets closer to it. Without the first, Python gives up after about a thousand calls with a `RecursionError`.

## Practice
::: try Write a function that says whether a word reads the same backwards.
```run
def is_palindrome(word):
    word = word.lower()
    return word == word[::-1]

print(is_palindrome("Nitin"))
print(is_palindrome("Python"))
```
:::
::: try Write a function that returns both the smallest and the largest of any numbers given to it.
```run
def ends(*numbers):
    return min(numbers), max(numbers)

low, high = ends(45, 12, 90, 33)
print(low, high)
```
:::
::: try Write a generator for even numbers up to a limit.
```run
def evens(limit):
    for n in range(0, limit + 1, 2):
        yield n

print(list(evens(10)))
```
:::
::: ask What is the difference between a parameter and an argument?
A parameter is the name in the `def`. An argument is the real value you send when calling. In `def bill(price)`, `price` is the parameter. In `bill(100)`, 100 is the argument.
:::

### A "stupid" question: what's the difference between print and return? My function shows the right number!
`print` shouts the number into the room. `return` puts it into your hand. Only what's in your hand can be calculated with. If you see `None` somewhere, somebody shouted.

