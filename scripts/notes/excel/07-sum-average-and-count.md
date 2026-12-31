# SUM, AVERAGE, COUNT and Friends
part: Formulas
> Five ready-made machines that do most of the daily work, and the small trap inside AVERAGE.
---
It's the last day of the month in a small shop. Two people are adding up the same column of forty bills, each with a calculator. One gets 18,460, the other 18,640. So they start again, both of them.

Forty numbers are too many for tired eyes. They're nothing for Excel. In this chapter you learn the five words that Excel understands best. Most people who say "I know Excel" use these five and little else, and they get a lot done with them.

## A function is a ready-made machine
To add five cells you could write `=B2+B3+B4+B5+B6`. For five it's fine. For five hundred it isn't.

So Excel has machines for the usual jobs. They're called **functions**. A function has a name, and in brackets you tell it what to work on.

@art flow
{"items":[["You put cells in","B2:B6"],["The machine works","SUM adds them all"],["One answer comes out","14999"]]}
Name, open bracket, what to work on, close bracket. Every function in Excel is built like this.
@end

The part in the brackets has a name too: the **arguments**. It sounds like a quarrel, but it only means "the things you hand over". `SUM` is happy with one argument, a range. Others want two or three, with commas between them. Whenever you see a new function, ask only this: *what does it want from me, and what does it give back?*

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

Why only a guess? AutoSum looks upwards and takes numbers until it meets an empty cell. If there's a gap in your column, it stops there, and the upper half is missing. So let your eyes run over the blue border once. It takes a second.

### A total that runs along
Here's something that looks like magic and is only a nail in the right place. You want to see after *each* expense how much has gone so far.

@art show
{"rows":[["Item","Amount","So far"],["Rent","8000",""],["Food","4500",""],["Travel","1200",""],["Phone","299",""]],"steps":[{"say":"The range begins and ends at the same cell. But only its beginning is nailed.","at":"C2","type":"=SUM(B$2:B2)","look":["B2"]},{"say":"Pull it down. The beginning stays, and the end walks along.","pull":["C2","C5"]},{"say":"In C3 the range covers two cells.","at":"C3","bar":"=SUM(B$2:B3)","look":["B2:B3"]},{"say":"In C5 it covers all four. Like a rubber band that is nailed at the top.","at":"C5","bar":"=SUM(B$2:B5)","look":["B2:B5"],"paint":{"C5":"good"}}]}
This is called a running total. Your bank does the same with your balance.
@end

You learned the `$` one chapter ago, and it's already working for you.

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

Read the next three formulas like questions, not like code. "What's the biggest number from B2 to B11?" You'll find that you understand them before I explain them.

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

Make that a habit with every list you get from somebody. Count the names, count the numbers. If they don't agree, find out why *before* you calculate anything. Many wrong reports in this world began with a gap that nobody noticed.

### Try it: three questions about a class
@sheet Marks A1:D11
{"q":"In B13: the best Hindi mark. In C13: how many Maths marks there are. In D13: the average in Science.","clear":"E1:F11","do":{"B13":"=MAX(B2:B11)","C13":"=COUNT(C2:C11)","D13":"=AVERAGE(D2:D11)"},"hints":{"B13":"MAX, and the range from B2 to B11.","C13":"COUNT looks only at numbers.","D13":"AVERAGE with D2:D11."}}
Then write a 0 for Farhan in C7 and look at C13. He suddenly counts.
@end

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

Watch what the zero does to the class:

@art show
{"rows":[["Name","Maths"],["Asha","91"],["Bilal","38"],["Divya","95"],["Farhan",""],["Average",""]],"steps":[{"say":"Four students, three marks. Farhan was ill.","tag":{"B5":"ill"}},{"say":"AVERAGE leaves the empty cell out: 224 divided by 3.","at":"B6","type":"=AVERAGE(B2:B5)","look":["B2:B5"],"keep":true},{"say":"Somebody finds the gap untidy and types a 0.","at":"B5","type":"0","paint":{"B5":"bad"}},{"say":"Now it is 224 divided by 4. The whole class looks worse, and nobody wrote a worse paper.","at":"B6","bar":"=AVERAGE(B2:B5)","paint":{"B6":"bad"}},{"say":"Empty it again, and the average is honest.","at":"B5","set":{"B5":""},"paint":{"B5":"","B6":"good"}}]}
One tidy little zero, and the average falls from about 75 to 56.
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

Read such a formula like a parcel. You open the outer box, and there's a smaller box inside. `ROUND( … ,1)` is the outer one. What lies in it is the average. If a long formula frightens you, find the innermost bracket and begin there.

And please round only at the *end*. If you round every step on the way, small errors pile up, like change that gets lost at every shop.

## The largest three
`MAX` gives the first. For the second and third, use `LARGE`. For the lowest, use `SMALL`.

What if two students share the first place, with 88 each? Then `LARGE(…,1)` is 88 and `LARGE(…,2)` is 88 too. Excel counts places, not different values. It's fair, if you think about it: there are two gold medals, and the next one gets bronze.

```excel Marks
=LARGE(B2:B11,2)
>> 82
```

## The free peek
Select some numbers and look at the bottom of the window. The status bar shows their average, count and sum, without any formula. It's perfect for a quick check: *does my total agree?*

On your phone the same line appears at the bottom, often with only one of the three. Tap on it, and you can choose which one you want to see.

### When SUM says 0
You type `=SUM(B2:B20)`, there are twenty numbers in the column, and the answer is **0**. No error, only 0. What's going on?

The numbers aren't numbers. They came from a website or an old program, and Excel holds them as text. SUM politely leaves out every word it meets, and here it met only words. Two signs give it away: they stand on the *left* side of the cell, and `COUNT` says 0 as well.

You'll learn the full cure in the chapter on cleaning. For a quick repair, select them, click the small warning sign beside them, and choose **Convert to Number**.

## Practice

::: quiz
? What does the colon in `B2:B6` mean?
- and
+ to
- divided by
- not
= From B2 *to* B6. The comma means "and".
? Which function counts the names in a list?
- COUNT
+ COUNTA
- SUM
- MAX
= COUNT sees only numbers. COUNTA counts everything that isn't empty.
? How many marks does `=COUNT(C2:C11)` find on the sheet Marks, where one student was ill?
# 9
! Marks =COUNT(C2:C11)
= Ten students, one empty cell.
? Three students have 60, 80 and an empty cell. What does AVERAGE say?
- 46.7
+ 70
- 80
- An error
= 140 divided by 2. The empty cell is left out.
? In C2 stands `=SUM(B$2:B2)`, and you pull it down to C6. What does C6 add up?
- Only B6
- B2 and B6
+ B2 to B6
- C2 to C5
= The beginning is nailed, the end walked along. That's a running total.
? Twenty amounts are in the column, and SUM gives 0. What's most likely?
- SUM is broken
- The sheet is protected
+ The amounts are stored as text
- The amounts are too big
= They stand on the left, and COUNT gives 0 too.
? What's the second best Hindi mark?
# 82
! Marks =LARGE(B2:B11,2)
= `LARGE` with a 2 at the end.
:::

@file tasks

Some more, the kind you'd get in an interview.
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

### Another one: must I write SUM in capital letters?
No. Type `=sum(b2:b6)`, and Excel makes capitals of it by itself. That's even a small test: if your function *stays* in small letters after Enter, Excel doesn't know it, and you've probably misspelled it.

::: remember
Colon means **to**, comma means **and**. Empty is not zero. When a total looks wrong, compare **COUNT** with **COUNTA**.
:::
