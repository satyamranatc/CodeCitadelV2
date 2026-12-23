# NumPy: Shapes, Axes and Broadcasting
part: NumPy
> Why axis=0 confuses everyone, how arrays of different sizes calculate together, and joining and splitting them.
---
## The register
A class register is a table. Rows are students, columns are subjects. The headmaster asks two questions: "How is *each student* doing?" and "How is *each subject* going?" The same numbers. Only once you run your finger along the row, and once down the column.

That's the whole of `axis`. And yet everybody stumbles over it. We'll go slowly.

```run
marks = np.array([
    [78, 92, 60],     # Asha
    [35, 48, 52],     # Kabir
    [91, 88, 95],     # Diya
    [66, 70, 58],     # Rohan
])
print(marks.shape)
print("one number:  ", marks.mean())
print("axis=0:      ", marks.mean(axis=0))
print("axis=1:      ", marks.mean(axis=1))
```

The shape is `(4, 3)`: 4 students, 3 subjects. Now read this sentence aloud: **"axis=0 makes the 0th number disappear."**

- `(4, 3)`, axis 0 gone: 3 numbers are left. One for each subject.
- `(4, 3)`, axis 1 gone: 4 numbers are left. One for each student.

Don't learn "0 is rows". Learn "which number do I want to be rid of?". With that you're right in three dimensions too.

## Reshape: the same peas, another tray
```run
peas = np.arange(12)
print(peas.reshape(3, 4))
print(peas.reshape(2, -1).shape)
print(peas.reshape(3, 4).T.shape)
```

Not one pea is lost, not one is added. `-1` means: "Work that out yourself." `.T` tips the tray: rows become columns.

## Broadcasting: how can this work?
```run
marks = np.array([[78, 92, 60], [35, 48, 52], [91, 88, 95], [66, 70, 58]])
print(marks + 5)
print(marks - marks.mean(axis=0))
```

In the first line you add *one* number to twelve. In the second, *three* to twelve. Nobody wrote a loop. NumPy stretches the small one until it fits, without really copying it. That's called **broadcasting**.

When does it work? Write the shapes one below the other, on the *right*:

@art lines
{"title":"(4, 3) together with (3,)","rows":[["4, 3","The marks"],["   3","The mean for each subject"],["3 and 3","The same: fits"],["4 and nothing","Missing: is repeated"]]}
From the right, each pair must be the same, or one of them 1, or missing.
@end

Now one for each student, so four numbers:

```run fails
marks = np.array([[78, 92, 60], [35, 48, 52], [91, 88, 95], [66, 70, 58]])
marks - marks.mean(axis=1)
```

`(4, 3)` and `(4,)`: on the right, 3 meets 4. It doesn't fit. You need a *column* with four rows, so `(4, 1)`:

```run
marks = np.array([[78, 92, 60], [35, 48, 52], [91, 88, 95], [66, 70, 58]])
each = marks.mean(axis=1, keepdims=True)
print(each.shape)
print((marks - each).round(1))
```

`keepdims=True` keeps the place free. Remember it for the day when you see *operands could not be broadcast together*. That day will come.

## The same thing in real life
A shop has 3 products and 4 weeks. Prices are a row, and the pieces sold are a table:

```run
sold = np.array([[10, 4, 2], [12, 3, 5], [8, 6, 1], [15, 5, 4]])
price = np.array([20, 80, 150])

print("Money per week:   ", (sold * price).sum(axis=1))
print("Money per product:", (sold * price).sum(axis=0))
print("In one step:      ", sold @ price)
```

`@` is matrix multiplication: "multiply each, and add up the row". Every neural network does this, billions of times. Now you know what it means.

## Joining and cutting
```run
a = np.array([[1, 2], [3, 4]])
b = np.array([[5, 6]])
print(np.concatenate([a, b], axis=0))
print(np.hstack([a, a * 10]))
print(np.split(np.arange(9), 3))
```

`vstack` puts one *below* the other, `hstack` *beside* it. Again the question: which number in the shape is growing?

::: class
If you ask a crowd "How old are you, on average?", you get one number. If you say "Each family for itself", you get one for each family. The people are the same. You've only said what should be summed up *with* what.
:::

::: mistake
Guessing at `axis` until the number looks nice. Print `.shape` before and after. If one of the numbers was meant to vanish and the other one did, you'll see it at once.
:::

### A "stupid" question: why does this matter when I have pandas?
pandas has the same `axis`, and the same broadcasting under the bonnet. And everything in machine learning is NumPy shapes. If you're at home here, half of the error messages there won't frighten you.

## Check yourself
::: ask An array has the shape (12, 5). What's the shape of .sum(axis=0)?
`(5,)`. The 0th number disappears.
:::
::: ask Do (6, 4) and (6,) go together?
No. On the right, 4 meets 6. With `(6, 1)` it works.
:::
::: ask What does -1 mean in reshape?
NumPy works out this number from the others.
:::
::: ask Interview: what is broadcasting?
NumPy calculates with arrays of different shapes by stretching the smaller one in thought. Compared from the right, each dimension must be equal, or 1, or missing.
:::
::: try Bring every subject of the marks to a mean of 0 and a spread of 1: minus the mean, divided by the standard deviation.
One line. It's called *standardising*, and you'll need it again for machine learning.
:::

::: remember
Which number should disappear? That's `axis`. Shapes are compared from the right. And `keepdims` keeps the place free.
:::
