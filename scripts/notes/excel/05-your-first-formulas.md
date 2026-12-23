# Your First Formula
part: Formulas
> One small sign turns a cell into a calculator. Learn to read, write and repair formulas.
---
## It starts with =
Type `5+3` in a cell and press Enter. You get... `5+3`. Excel thinks it's a word.

Now type `=5+3`. You get **8**.

The equals sign means: *don't write this down, work it out.* Every formula in Excel starts with it, the smallest and the biggest.

@art compare
{"left":{"title":"5+3","sub":"Without the sign","points":["Excel writes it down","The cell shows 5+3"]},"right":{"title":"=5+3","sub":"With the sign","points":["Excel works it out","The cell shows 8"]}}
One small sign makes the difference between a note and a calculation.
@end

## The five signs
| Sign | Means | Example | Gives |
|---|---|---|---|
| `+` | plus | `=8+2` | 10 |
| `-` | minus | `=8-2` | 6 |
| `*` | times | `=8*2` | 16 |
| `/` | divided by | `=8/2` | 4 |
| `^` | to the power of | `=8^2` | 64 |

There's no × and no ÷ on the keyboard, so the star and the slash do their work.

## Use the address, not the number
Here's the step that makes Excel Excel. A shop bill: 2 packets of atta at ₹240.

@art cellgrid
{"bar":"=B2*C2","rows":[["Item","Price","Qty","Total"],["Atta","240","2","480"],["Rice","65","5",""]],"on":["D2"],"soft":["B2:C2"]}
The formula doesn't say 240 times 2. It says: take what is in B2 and what is in C2, and multiply.
@end

```excel Bill
=B2*C2
>> 480
```

You could have typed `=240*2`. The answer is the same today. But tomorrow the price goes up to 250. With `=B2*C2` you change one cell, and the total follows. With `=240*2` you have to remember where all your 240s are hiding.

::: class
"Give the parcel to Ravi" breaks when Ravi moves out. "Give the parcel to flat B2" always works, whoever lives there. A formula knows flats, not people.
:::

## Type less: point and click
You don't have to type the addresses. Do it like this:

1. Click on D2 and type `=`.
2. Click on B2. Excel writes `B2` for you.
3. Type `*`.
4. Click on C2.
5. Press **Enter**.

Fewer typing mistakes, and you see what you take, because Excel draws a coloured border around each cell.

## Two faces of a cell
Click on D2 again and look up.

@art shot
{"shot":"fill-handle","alt":"Cell D2 shows 480. The formula bar above shows equals B2 times C2.","marks":[[400,177,"The formula bar shows the recipe: =B2*C2."],[337,300,"The cell shows the dish: 480."]]}
The cell shows the answer, and the bar shows how it was made. When a number looks strange, look at the bar first.
@end

To see all formulas of a sheet at once, press **Ctrl `** (the key left of the 1), or on the Formulas tab choose **Show Formulas**. Press again to go back.

## What comes first?
What is `=2+3*4`? Not 20. It's **14**, because times comes before plus, as in school.

@art flow
{"items":[["1. Brackets","(2+3) first, if they are there"],["2. Power","^"],["3. Times and divided by","* and /"],["4. Plus and minus","+ and -"]]}
If you are not sure, set brackets. They cost nothing, and the next reader will thank you.
@end

A real case: the price is 240, and the customer gets 10% off.

```excel Bill
=B2*(1-10%)
>> 216
```

Read it aloud: "price times what is left". If 10% goes away, 90% is left. Without the brackets, Excel would take 240 times 1 and then subtract 0.1. That's 239.9, and nobody would notice until the customer complains.

## Everyday money formulas
All of these use the first line of the bill, 480 rupees.

| Question | Formula | Answer |
|---|---|---|
| 5% tax on it | `=480*5%` | 24 |
| Price with 5% tax | `=480*(1+5%)` | 504 |
| Price after 10% off | `=480*(1-10%)` | 432 |
| What part of 1345 is 480? | `=480/1345` | 0.357, so about 36% |
| From 400 to 480, how much more? | `=(480-400)/400` | 0.2, so 20% |

The last one is worth learning by heart: **new minus old, divided by old**. It answers "by how much did it grow?" in every report of your life.

## When it goes wrong
Excel doesn't shout. It writes a short code in the cell.

| It says | It means | Usual reason |
|---|---|---|
| `#DIV/0!` | I should divide by nothing | The cell below the line is empty or 0 |
| `#VALUE!` | I can't count with a word | There's text such as `240 rs` in a cell |
| `#NAME?` | I don't know this name | A spelling mistake, such as `=SUMM(B2:B6)` |
| `#REF!` | The cell is gone | Somebody deleted a row or column you were using |
| `#####` | The column is too narrow | Not a mistake at all |

```excel Bill
=B2/E9
>> #DIV/0!
```

E9 is empty, and an empty cell counts as zero.

::: mistake
A formula that uses its own cell. If D2 says `=D2+10`, Excel would have to go round and round for ever. It warns you about a **circular reference**. Usually it happens when a total includes its own cell, such as `=SUM(B2:B7)` written *in* B7.
:::

## Practice
::: ask What does =10+20/2 give, and why?
20. Divided by comes before plus: 20/2 is 10, and 10 + 10 is 20. For the other answer you'd write `=(10+20)/2`, which is 15.
:::
::: ask Why is =B2*C2 better than =240*2?
Because it follows the cells. When the price or the quantity changes, the answer changes by itself, and everyone can see where the numbers come from.
:::
::: ask Interview: what does #REF! mean?
The formula points to a cell that no longer exists, usually because a row, column or sheet was deleted. Undo the deletion, or point the formula to the right cell.
:::
::: try The bill has rice at 65, five packets. Find the total, then the total with 5% tax.
`=B3*C3` gives 325. With tax: `=B3*C3*(1+5%)` gives 341.25.
:::

### A "stupid" question: why the equals sign at the front? In school it's at the end!
It's a tap on the shoulder: "Excel, this is for *you*, calculate." Without it, Excel thinks you're only writing something down.

::: remember
**=** means "work it out". Use addresses, not numbers. If the answer looks strange, read the formula bar.
:::
