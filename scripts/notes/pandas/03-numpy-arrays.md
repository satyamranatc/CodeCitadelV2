# NumPy Arrays: Numbers in Bulk
part: NumPy
> Why a normal list is too slow and too shy for maths, and how an array does a million sums in one line.
---
## The trouble with lists
Every price goes up by 5 rupees. With a normal list you would try this:

```run fails
prices = [20, 40, 80, 15]
prices + 5
```

A list is a bag. You can put anything into it, so Python doesn't dare to calculate with it. An **array** is a tray of numbers, all of the same kind.

```run
prices = np.array([20, 40, 80, 15])
prices + 5
```

No loop. The `+ 5` goes to every number by itself.

::: class
A teacher can walk to forty students and tell each one "open page 12". Or she can say it once, loudly. The loop walks. NumPy says it once.
:::

## How much faster?
Add up one million numbers, first with a list and a loop, then with an array:

```python
import time
numbers = list(range(1_000_000))
array = np.arange(1_000_000)

t = time.perf_counter(); sum(n * 2 for n in numbers); print("loop ", time.perf_counter() - t)
t = time.perf_counter(); (array * 2).sum();           print("array", time.perf_counter() - t)
```

Try it on your computer. The array usually wins by ten times or more. Two reasons: the numbers lie side by side in memory, and the loop runs in fast C code instead of Python.

## Making arrays
```run
print(np.arange(0, 10, 2))       # from 0, before 10, in steps of 2
print(np.linspace(0, 1, 5))      # 5 numbers, evenly spread, both ends included
print(np.zeros(4))
print(np.ones(3, dtype=int))
```

`arange` knows the size of the step. `linspace` knows how many you want.

## Ask an array who it is
```run
week = np.array([[12, 15, 11, 18, 22, 35, 40],
                 [10, 14, 13, 17, 25, 38, 44]])
print("shape:", week.shape)
print("dimensions:", week.ndim)
print("how many:", week.size)
print("type:", week.dtype)
```

That's two weeks with seven days each: cups of chai sold per day. **Shape is always (rows, columns).** When an error confuses you, print the shape first. In nine cases of ten, that's where the trouble is.

@art grids
{"items":[{"name":"week, shape (2, 7)","head":["Mon","Tue","Wed","Thu","Fri","Sat","Sun"],"rows":[["12","15","11","18","22","35","40"],["10","14","13","17","25","38","44"]],"on":[0]}],"arrows":[]}
Rows go down, columns go across. Row first, column second, like a seat in a cinema.
@end

## Picking numbers out
Counting starts at 0, as in all of Python. Negative numbers count from the end.

```run more
print(week[0, 5])       # first week, Saturday
print(week[1])          # the whole second week
print(week[:, -1])      # every row, last column: both Sundays
print(week[:, 5:])      # both weekends
```

Read `[:, 5:]` as "all rows, columns from 5 on". A lone colon means "all of them".

## One type for everybody
```run
print(np.array([1, 2, 3.5]))
print(np.array([1, 2, "three"]))
```

One decimal number turns all into decimals. One word turns all into words, and then you can't calculate any more. If a column of numbers refuses to add up, look for the one word hiding in it.

## A slice is a window, not a copy
```run
cups = np.array([12, 15, 11, 18])
first_two = cups[:2]
first_two[0] = 99
cups
```

You changed `first_two`, and `cups` changed too. A slice only looks through a window at the same numbers. That saves memory, and now and then it surprises you.

::: mistake
Changing a slice and ruining the original without noticing. If you want your own numbers, say so: `cups[:2].copy()`.
:::

## Changing the shape
```run
np.arange(1, 13).reshape(3, 4)
```

Twelve numbers fit into 3 times 4. They don't fit into 5 times 3, and NumPy says so. If you're too lazy to calculate, write `-1` for one side, and NumPy works it out: `reshape(3, -1)`.

## Pocket card
| You want | You write |
|---|---|
| A list as an array | `np.array([1, 2, 3])` |
| Steps | `np.arange(0, 10, 2)` |
| Evenly spread | `np.linspace(0, 1, 5)` |
| Rows and columns | `a.shape` |
| Row 2, column 3 | `a[1, 2]` |
| A whole column | `a[:, 2]` |
| Another shape | `a.reshape(3, -1)` |
| My own copy | `a.copy()` |

### A "stupid" question: if a list can hold numbers, why another box?
A list is a shopping bag: a number, a word, a dog, everything fits, and so Python must look at each thing first. An array is an egg tray. Only eggs, all the same size, and you lift all thirty at once.

## Check yourself
::: ask What does np.arange(5) give?
`0 1 2 3 4`. Five numbers, starting at 0. The 5 itself isn't there.
:::
::: ask An array has the shape (30, 4). How many rows and columns?
30 rows, 4 columns. Perhaps 30 students with 4 marks each.
:::
::: ask Interview: why is NumPy faster than a Python list?
All values have one type and lie side by side in memory, and the loop runs in compiled C code. A list holds pointers to separate objects, and Python looks up the type of each one.
:::
::: ask Interview: view or copy?
A slice such as `a[1:3]` is a view: it shares memory with the original. `a.copy()`, and picking with a list or a condition, give a copy.
:::
::: try Make an array of the 12 months' rent, 8,000 each. From July it's 9,000.
`rent = np.full(12, 8000)`, then `rent[6:] = 9000`. July is place 6, because January is 0. What does the whole year cost? `rent.sum()`.
:::

::: remember
An array is one type, side by side, and you speak to all numbers at once. Lost? Print the shape.
:::
