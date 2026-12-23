# SUM, AVERAGE, COUNT and Friends
part: Formulas
> Five ready-made machines that do most of the daily work, and the small trap inside AVERAGE.
---
## A function is a ready-made machine
To add five cells you could write `=B2+B3+B4+B5+B6`. For five it's fine. For five hundred it isn't.

So Excel has machines for the usual jobs. They're called **functions**. A function has a name, and in brackets you tell it what to work on.

@art flow
{"items":[["You put cells in","B2:B6"],["The machine works","SUM adds them all"],["One answer comes out","14999"]]}
Name, open bracket, what to work on, close bracket. Every function in Excel is built like this.
@end

::: class
You don't build a mixer to make lassi. You put curd in, press a button, and lassi comes out. You have to know which machine to take, and what to put in. Nobody asks you what's inside the motor.
:::

## Adding: SUM
Click below your numbers and type `=SUM(`. Then pull the mouse over the numbers. Excel writes the range for you.

@art shot
{"shot":"typing-sum","alt":"In B7 the formula equals SUM of B2 to B6 is being typed. A small help box shows what SUM wants.","marks":[[290,398,"The formula in the cell. Close the bracket and press Enter."],[440,440,"The help line tells you what the function wants next."]]}
The colon means "to". B2:B6 is every cell from B2 to B6.
@end

@art shot
{"shot":"sum-done","alt":"B7 shows 14999, the sum of the five amounts."}
Done. Change the rent, and the total follows.
@end

```excel Expenses
=SUM(B2:B6)
>> 14999
```

Even faster: click the empty cell under the numbers and press **Alt =**. This is **AutoSum**. It guesses the range and writes the whole formula. On a Mac it's **Cmd Shift T**. Look at the range before you press Enter, because it's only a guess.

## The five you use every day
| Function | Question it answers |
|---|---|
| `SUM` | How much altogether? |
| `AVERAGE` | How much for each, if all were equal? |
| `MIN` | What is the smallest? |
| `MAX` | What is the biggest? |
| `COUNT` | How many numbers are there? |

Now the marks of ten students. Column B is Hindi, C is Maths, D is Science.

@art cellgrid
{"rows":[["Name","Hindi","Maths","Science"],["Asha","78","91","84"],["Bilal","45","38","52"],["Chetan","66","72","59"],["Divya","88","95","92"],["Esha","31","47","40"],["Farhan","73","","68"]],"gold":["C7"]}
The first six of the ten. Farhan was ill on the day of the Maths test, so the yellow cell is empty.
@end

```excel Marks
=MAX(B2:B11)
>> 88
```

```excel Marks
=MIN(D2:D11)
>> 35
```

```excel Marks
=AVERAGE(B2:B11)
>> 60.4
```

## COUNT or COUNTA?
They're brothers, and they look at different things.

- `COUNT` counts only **numbers**.
- `COUNTA` counts everything that is **not empty**, words too.
- `COUNTBLANK` counts the empty cells.

```excel Marks
=COUNT(C2:C11)
>> 9
```

```excel Marks
=COUNTA(A2:A11)
>> 10
```

Ten names, but only nine Maths marks. So one is missing. Two small formulas have just checked your data for you.

## The trap in AVERAGE
What's the average in Maths? Is it over ten students, or over nine?

```excel Marks
=AVERAGE(C2:C11)
>> 64.11
```

Excel leaves the empty cell out. It adds nine marks and divides by nine. Is that right? *It depends on what the empty cell means.*

@art compare
{"left":{"title":"Empty","sub":"Farhan was ill","points":["He has no mark","577 ÷ 9 = 64.1"]},"right":{"title":"Zero","sub":"Farhan came and wrote nothing","points":["His mark is 0","577 ÷ 10 = 57.7"]}}
Empty and zero are not the same thing. Excel can't know which one you mean. You have to.
@end

::: mistake
Filling all empty cells with 0 because it looks tidier. Every average goes down, and nobody sees why. Leave a missing value empty, and write 0 only if it really was zero.
:::

## Several places in one formula
A comma separates the pieces: `=SUM(B2:B6, B10, D2:D6)` adds two ranges and a single cell. In some countries the separator is a semicolon. If Excel complains about your commas, try `;`.

```excel Marks
=SUM(B2:D2)
>> 253
```

That's across, not down: Asha's three marks. Pull it down, and you have the total for every student.

## Rounding
```excel Marks
=ROUND(AVERAGE(C2:C11),1)
>> 64.1
```

`ROUND(number, digits)` really changes the number, not only its look. Use 0 for whole numbers. `ROUNDUP` always goes up, `ROUNDDOWN` always down.

Did you see it? One function stands inside the other. Excel works from the inside out: first the average, then the rounding.

## The largest three
`MAX` gives the first. For the second and third, use `LARGE`. For the lowest, use `SMALL`.

```excel Marks
=LARGE(B2:B11,2)
>> 82
```

## The free peek
Select some numbers and look at the bottom of the window. The status bar shows their average, count and sum, without any formula. It's perfect for a quick check: *does my total agree?*

## Practice
::: ask COUNT gives 58 and COUNTA gives 60 for the same column of amounts. What does it tell you?
Two cells are filled, but not with numbers. Probably somebody typed text there, such as `500 rs`. Find and fix them, because SUM leaves them out too.
:::
::: ask What is the difference between =SUM(B2,B6) and =SUM(B2:B6)?
With a comma, Excel adds only the two cells B2 and B6. With a colon, it adds everything from B2 to B6.
:::
::: ask Interview: does AVERAGE include empty cells and zeros?
It leaves out empty cells and text, but it includes zeros. So an empty cell and a zero give different averages.
:::
::: try On the sheet Expenses, find the total, the average, the highest and the lowest amount.
`=SUM(B2:B6)` is 14999, `=AVERAGE(B2:B6)` is 2999.8, `=MAX(B2:B6)` is 8000 and `=MIN(B2:B6)` is 299.
:::

### A "stupid" question: the average is too low, although all the numbers are right!
Look for zeros. A child who was ill didn't get 0 marks, but *none*. An empty cell is left out, and a 0 is counted. That's a big difference.

::: remember
Colon means **to**, comma means **and**. Empty is not zero. When a total looks wrong, compare **COUNT** with **COUNTA**.
:::
