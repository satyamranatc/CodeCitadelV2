# Operators and Expressions
> Doing sums, comparing things, joining conditions, and the difference between "equal" and "the same".
---
The bill comes: 1,340 rupees, six friends. How much each? What's left over? Is it more than the 200 in your pocket? You've just divided, taken a remainder and compared. You already know this chapter. You only don't know the signs yet.

## Arithmetic
```run
print(17 + 5)
print(17 - 5)
print(17 * 5)
print(17 / 5)
print(17 // 5)
print(17 % 5)
print(17 ** 2)
```

The first four are from school, with one surprise: `/` always gives a float, even for `10 / 2`. The other three are worth learning properly.

| Operator | Name | Meaning |
|---|---|---|
| `//` | Floor division | How many whole times does it fit? |
| `%` | Modulo | What is left over? |
| `**` | Power | 17 to the power of 2 |

::: class
You have 17 samosas and 5 friends. `17 // 5` is 3: each friend gets three. `17 % 5` is 2: two are left on the plate.
:::

`%` looks useless until you see what it's for. Even or odd, every tenth row, turning 135 minutes into hours:

```run
print(10 % 2 == 0)

minutes = 135
print(f"{minutes // 60} h {minutes % 60} min")
```

### Shortcuts for changing a variable
```run
balance = 500
balance += 200
balance -= 50
print(balance)
```

`balance += 200` means `balance = balance + 200`. There's one for each operator: `*=`, `/=`, `//=`, `%=` and `**=`. Python has no `++`.

### Who goes first
Power first, then multiply and divide, then add and subtract. When you aren't sure, use brackets. They cost nothing and help the next reader.

```run
print(2 + 3 * 4)
print((2 + 3) * 4)
print(-3 ** 2)
```

The last one surprises people. The power happens first, and the minus is put on afterwards.

## Comparing
A comparison asks a question. The answer is `True` or `False`.

```run
marks = 45
print(marks > 33)
print(marks == 45)
print(marks != 45)
print(0 <= marks <= 100)
```

The last line is a chain, exactly as you'd write it in maths. Most languages can't do that.

::: mistake
One `=` gives a name to a value. Two `==` ask whether two things are equal. `if marks = 45:` is a SyntaxError, and that's Python protecting you.
:::

Text is compared letter by letter, as in a dictionary, and all capitals come before all small letters:

```run
print("apple" < "banana")
print("Zebra" < "apple")
print("10" < "9")
```

The third one is True because these are text. The character `1` comes before `9`. If you're sorting numbers and get 1, 10, 2, you have text.

## Joining conditions
`and` needs both. `or` needs at least one. `not` turns it around.

```run
marks = 72
attendance = 60

print(marks >= 33 and attendance >= 75)
print(marks >= 33 or attendance >= 75)
print(not marks >= 33)
```

### Python stops as soon as it knows
With `and`, if the first part is False, the answer can't become True, so Python never looks at the second part. That's called **short-circuiting**, and it keeps you safe:

```run
students = 0
total = 0
print(students > 0 and total / students > 50)
```

Dividing by zero never happened. Turn the two parts around and it crashes.

### Truthy and falsy
Any value can stand where True or False is expected. These count as False: `0`, `0.0`, `""`, `[]`, `{}`, `None`. Nearly everything else counts as True.

```run
name = ""
print(name or "Guest")
print(bool("False"))
```

`or` gives back the first truthy value, which makes a handy default. And the text `"False"` isn't empty, so it's True.

::: mistake
`if city == "Indore" or "Bhopal":` is **always** true. Python reads it as `(city == "Indore") or ("Bhopal")`, and text that isn't empty is truthy. Write `if city in ("Indore", "Bhopal"):`.
:::

## Equal, or the very same thing
`==` asks: do they have the same value? `is` asks: are they one and the same object?

```run
a = [1, 2, 3]
b = [1, 2, 3]
c = a

print(a == b)
print(a is b)
print(a is c)
```

::: class
Two ₹100 notes are equal. You can buy the same things with either. But they aren't the same note: they have different numbers printed on them. `==` compares what they're worth. `is` compares the printed number.
:::

### A "stupid" question: who needs the remainder, that % thing?
You, more often than you think. Is the number even? What time is it 50 hours from now? Every third row a different colour? Everything that goes round in circles is a remainder.

::: remember
Use `is` for `None`: `if result is None:`. For everything else, use `==`.
:::

You may see `is` work on small numbers and short text. CPython keeps one copy of some common values to save memory. It's a private habit of Python, not a promise, so never depend on it.

## Is it in there?
`in` looks inside a string, a list, or anything you can loop over.

```run
print("ind" in "indore")
print(5 in [1, 2, 3])
print("admin" not in ["asha", "ravi"])
```

## Bits, briefly
`&`, `|`, `^`, `~`, `<<` and `>>` work on the single zeros and ones inside a number. You'll meet them in permissions, networking and interview puzzles. You can skip this on a first reading.

```run
print(bin(6), bin(3))
print(6 & 3)
print(6 | 3)
print(5 << 1)
```

`&` keeps a 1 only where both have one. `|` keeps it where either has one. Moving every bit one place to the left doubles the number.

## Practice
::: try Ask for a number and say whether it is even, without using if.
```run in=14
n = int(input("Number: "))
print("Even:", n % 2 == 0)
```
:::
::: try Split 367 seconds into minutes and seconds.
```run
seconds = 367
print(seconds // 60, "min", seconds % 60, "sec")
```
:::
::: ask What does `-7 // 2` give?
-4. Floor division goes **down** to the next whole number, and below -3.5 that's -4. It doesn't simply cut off the decimals. `int(-7 / 2)` cuts, and gives -3.
:::
::: ask What does `True + True` give?
2. `True` and `False` are a special kind of integer, worth 1 and 0. That's why `sum([True, False, True])` counts how many are true.
:::
