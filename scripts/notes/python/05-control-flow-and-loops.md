# Decisions and Loops
> Making a program choose with if, repeat with for and while, and stop at the right moment.
---
Mummy says: "If it's raining, take the umbrella. Otherwise bring milk. And keep ringing the bell until somebody opens." An `if`, an `else` and a `while`. You've been following programs since you were four.

## if, elif, else
So far every line ran, every time. Real programs choose. Pass or fail. Open or closed.

```run
marks = 72

if marks >= 75:
    print("Distinction")
elif marks >= 60:
    print("First division")
elif marks >= 33:
    print("Pass")
else:
    print("Please try again")
```

Python checks from the top and takes the **first** one that's true. Everything after it is skipped. That's why 72 isn't also a "Pass".

### Spaces are part of the language
Other languages use `{ }` to show what belongs inside. Python uses the spaces at the start of the line. Four spaces is the rule everyone follows.

```run fails
if 5 > 3:
print("Five is bigger")
```

@art nest
{"layers":[["if marks >= 33:","checked first"],["    print(\"Pass\")","inside, because of the 4 spaces. Runs only if it is true"]]}
The colon opens a block. The spaces say what is in it.
@end

::: mistake
Checking in the wrong order. If `marks >= 33` is written first, a student with 95 gets "Pass", and "Distinction" is never reached. Put the strictest test first.
:::

For something short there is a one-line form:

```run
age = 17
print("Can vote" if age >= 18 else "Not yet")
```

## match: choosing between fixed options
When you compare one value with many possibilities, `match` reads better than a long row of `elif`. It needs Python 3.10 or newer.

```run
command = "save"

match command:
    case "open" | "load":
        print("Opening")
    case "save":
        print("Saving")
    case _:
        print("I don't know that one")
```

`_` means "anything else". `match` can also look at the shape of the data and take it apart:

```run
def describe(point):
    match point:
        case (0, 0):
            return "the centre"
        case (x, 0):
            return f"on the x line, at {x}"
        case (x, y):
            return f"at {x}, {y}"

print(describe((0, 0)))
print(describe((4, 0)))
print(describe((2, 5)))
```

## for: once for each thing
You have a list of students and want to greet each one. Don't write `print` forty times.

```run
for name in ["Asha", "Ravi", "Meera"]:
    print("Good morning,", name)
```

Read it as: "for each name in this list, do this". The name `name` is yours to choose.

@art flow
{"items":[["Take the next item","Is there one?"],["Yes: run the block","name is now that item"],["No: the loop is over","Go on with the line after it"]],"back":"After the block, go back to the top"}
The loop ends by itself when the items run out.
@end

### range: counting
```run
for i in range(5):
    print(i, end=" ")
print()
for i in range(1, 6):
    print(i, end=" ")
print()
for i in range(10, 0, -3):
    print(i, end=" ")
```

`range(5)` gives five numbers, from 0 to 4. `range(1, 6)` starts at 1 and stops **before** 6. The third number is the step. `end=" "` makes print stay on the same line.

### When you need the position too
```run
students = ["Asha", "Ravi", "Meera"]
marks = [88, 64, 91]

for number, name in enumerate(students, start=1):
    print(number, name)

for name, mark in zip(students, marks):
    print(f"{name}: {mark}")
```

`enumerate` numbers the items for you. `zip` walks through two lists side by side, and stops when the shorter one ends.

::: mistake
`for i in range(len(students)): print(students[i])`. It works, but it's a habit from other languages. If you want the items, loop over the items.
:::

## while: until something changes
Use `for` when you know what to go through. Use `while` when you only know when to **stop**.

```run
balance = 1000
years = 0

while balance < 2000:
    balance = balance * 1.10
    years += 1

print(f"Money doubles in {years} years")
```

Asking again and again until the answer is good is the most common use:

```run in=abc|150|45
while True:
    text = input("Marks, 0 to 100: ")
    if text.isdigit() and 0 <= int(text) <= 100:
        break
    print("Try again")
print("Saved", text)
```

::: mistake
A loop that never ends, because nothing inside it changes the condition. If your program seems stuck, press **Ctrl and C** to stop it. Then look for the line that should bring the end closer.
:::

## break, continue and pass
| Word | What it does |
|---|---|
| `break` | Leaves the loop at once |
| `continue` | Skips the rest of this round and goes to the next |
| `pass` | Does nothing. It fills a place where Python needs a line |

```run
for number in range(1, 10):
    if number % 2 == 0:
        continue
    if number > 7:
        break
    print(number, end=" ")
```

::: class
You are checking answer sheets. A blank sheet: put it aside and take the next one. That's `continue`. The bell rings: stop checking completely. That's `break`.
:::

### else on a loop
A loop can have an `else`. It runs only if the loop was **not** ended by `break`. It's useful when you are searching:

```run
for name in ["Asha", "Ravi", "Meera"]:
    if name == "Kabir":
        print("Found")
        break
else:
    print("Nobody by that name")
```

## Loops inside loops
For each row, do every column. The inner loop finishes completely before the outer one moves on.

```run
for row in range(1, 5):
    for star in range(row):
        print("*", end="")
    print()
```

Row 1 prints one star, row 2 prints two. The empty `print()` at the end of each row starts a new line. All pattern questions are this idea: the outer loop is the rows, the inner one is what's in a row.

### A "stupid" question: how does a while loop know when to stop?
It doesn't. It asks the same question before every round, and *you* have to change something inside so that the answer becomes no one day. If you forget, it runs until you press Ctrl and C. It happens to everybody.

::: remember
A loop of 1,000 inside another loop of 1,000 runs a million times. When a program is slow, look for a loop inside a loop first.
:::

## Practice
::: try Print the multiplication table of 7.
```run
for i in range(1, 11):
    print(f"7 x {i} = {7 * i}")
```
:::
::: try FizzBuzz: count to 15. Say Fizz for multiples of 3, Buzz for 5, and FizzBuzz for both.
The test for both must come first. Otherwise 15 stops at Fizz.
```run
for n in range(1, 16):
    if n % 15 == 0:
        print("FizzBuzz", end=" ")
    elif n % 3 == 0:
        print("Fizz", end=" ")
    elif n % 5 == 0:
        print("Buzz", end=" ")
    else:
        print(n, end=" ")
```
:::
::: try Add up the digits of 4721.
```run
number = 4721
total = 0
while number > 0:
    total += number % 10
    number //= 10
print(total)
```
:::
::: try Say whether a number is prime.
You only need to try numbers up to its square root. If 29 had a factor above that, it would also have a partner below it.
```run in=29
n = int(input("Number: "))
for i in range(2, int(n ** 0.5) + 1):
    if n % i == 0:
        print("Not prime, because", i, "divides it")
        break
else:
    print("Prime" if n > 1 else "Not prime")
```
:::
