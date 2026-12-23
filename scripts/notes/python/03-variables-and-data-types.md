# Variables and Data Types
> Giving names to values, the basic types, changing one type to another, and working with text.
---
Shaadi ka ghar. Twenty boxes in the kitchen, none with a label. You want sugar, and open salt, flour, washing powder. One pen and twenty labels, and the kitchen works. A variable is such a label.

## A variable is a name for a value
You could write `1500` in ten places in your program. Next month the fee becomes 1800, and you must find all ten. Give the value a name instead:

```run
fee = 1500
months = 3

total = fee * months
print(total)
```

Read `fee = 1500` from right to left: take the value 1500, and stick the name `fee` on it. It doesn't mean "is equal to", like in maths. That's why this line makes sense:

```run
score = 10
score = score + 5
print(score)
```

Take the old score, add 5, and move the name to the new value.

### Rules for names
- Letters, digits and underscores only. The first character can't be a digit.
- Capital letters matter. `Fee` and `fee` are two different names.
- Words that Python already uses, such as `if`, `for` and `class`, are taken.

```run fails
2nd_student = "Ravi"
```

And one habit that all Python programmers share: small letters with underscores, such as `total_fee`. For a value that never changes, use capitals: `MAX_STUDENTS = 30`.

::: mistake
Names such as `a`, `x1` and `data2`. Next week even you won't know what they mean. `total_fee` costs you three more seconds today and saves ten minutes later.
:::

### Two small conveniences
```run
name, city, age = "Asha", "Indore", 20
print(name, city, age)

a = 5
b = 9
a, b = b, a
print(a, b)
```

Swapping two values in one line is something other languages need a third variable for.

## The basic types
Every value has a type. The type decides what you can do with it.

@art family
{"items":[["str","Text","A name, a phone number, a message","\"Asha\""],["int","Whole numbers","As large as you like","20, -7, 0"],["float","Numbers with a point","Prices, averages, heights","72.5"],["bool","True or False","Only two values. Note the capital letters","True, False"],["NoneType","Nothing here yet","Python's word for no value","None"]]}
These five carry you through most programs. `type(x)` tells you which one you have.
@end

```run
print(type("Asha"))
print(type(20))
print(type(72.5))
print(type(True))
print(type(None))
```

There is also `complex`, for numbers such as `3 + 4j`. Engineers use it. Most programs never do.

### A "stupid" question: why is 0.1 + 0.2 not 0.3?
Your computer counts in twos, and in twos one tenth never ends, just as one third never ends for us: 0.3333... So it rounds, and at the very end a tiny bit is left over. For money, count in paise, or take `Decimal`.

::: remember
A phone number is text, not a number. Will you ever add two phone numbers together? No. And as a number, `0731...` would lose its first zero.
:::

### Why 0.1 + 0.2 is not 0.3
```run
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3)
```

This isn't a Python bug. Computers store decimals in binary, and 0.1 can't be written exactly in binary, just as 1/3 can't be written exactly in decimals. For money, count in paise as whole numbers, or use `Decimal`:

```run
from decimal import Decimal

print(Decimal("0.1") + Decimal("0.2"))
print(round(0.1 + 0.2, 2))
```

## Changing one type to another
`input()` asks the person at the keyboard for something. It **always** gives back text, even if they type digits.

```run in=20
age = input("Your age: ")
print(type(age))
```

So this famous bug happens to everyone once:

```run in=20
age = input("Your age: ")
print(age * 2)
```

Text times two is the text twice. Change it to a number first:

```run in=20
age = int(input("Your age: "))
print(age * 2)
```

| Function | Example | Gives |
|---|---|---|
| `int()` | `int("20")` | `20` |
| `float()` | `float("72.5")` | `72.5` |
| `str()` | `str(20)` | `"20"` |
| `bool()` | `bool("")` | `False` |

`int()` cuts, it doesn't round, and it refuses what isn't a whole number in text:

```run
print(int(9.99))
print(round(9.99))
```

```run fails
int("twenty")
```

## Text in depth
A string is a row of characters, and each one has a position. Counting starts at **0**.

@art grids
{"items":[{"name":"city = \"INDORE\"","head":["0","1","2","3","4","5"],"rows":[["I","N","D","O","R","E"],["-6","-5","-4","-3","-2","-1"]],"on":[0]}],"arrows":[]}
From the left, start at 0. From the right, start at -1.
@end

```run
city = "INDORE"
print(city[0])
print(city[-1])
print(city[0:3])
print(city[3:])
print(len(city))
```

`city[0:3]` is a **slice**. It starts at 0 and stops **before** 3. So you get three letters, not four.

### Strings never change
```run fails
city = "INDORE"
city[0] = "U"
```

Strings are **immutable**: once made, they can't be edited. Every method gives you a **new** string and leaves the old one alone.

```run
name = "  asha sharma "
name.strip()
print(repr(name))

name = name.strip().title()
print(repr(name))
```

The first `strip()` made a clean copy and nobody kept it. You have to catch the result.

| Method | Example | Gives |
|---|---|---|
| `upper()`, `lower()` | `"Hi".upper()` | `"HI"` |
| `strip()` | `"  hi ".strip()` | `"hi"` |
| `replace()` | `"a-b".replace("-", " ")` | `"a b"` |
| `split()` | `"a,b,c".split(",")` | `["a", "b", "c"]` |
| `join()` | `"-".join(["a", "b"])` | `"a-b"` |
| `startswith()` | `"main.py".startswith("main")` | `True` |
| `isdigit()` | `"123".isdigit()` | `True` |
| `count()` | `"banana".count("a")` | `3` |

## f-strings: text with values inside
Put an `f` before the quotes, and anything in curly brackets is worked out and placed there.

```run
name = "Asha"
marks = 87.456

print(f"{name} scored {marks}")
print(f"{name} scored {marks:.1f}")
print(f"Next year she will be {20 + 1}")
```

After a colon you say how it should look:

```run
fee = 1250000
print(f"{fee:,}")
print(f"{0.875:.0%}")
print(f"{7:03}")
print(f"[{'Poha':<10}] [{'Chai':>10}]")
```

Commas, a percentage, zeros in front, and columns that line up. While hunting a bug, `=` shows the name and the value together:

```run
total = 45
print(f"{total=}")
```

## Practice
::: try Ask for a price and a quantity, and print the bill with two decimals.
```run in=49.5|3
price = float(input("Price: "))
quantity = int(input("Quantity: "))
print(f"Total: ₹{price * quantity:.2f}")
```
:::
::: try Print a word backwards.
A slice has a third part, the step. A step of -1 walks from the end.
```run
word = "python"
print(word[::-1])
```
:::
::: try Turn `"ravi.kumar@example.com"` into just the name before the @.
```run
email = "ravi.kumar@example.com"
print(email.split("@")[0])
```
:::
::: ask What does `print("5" + "5")` show, and why?
It shows 55. Both are text, so `+` joins them.
:::
