# Copying Formulas, and the Dollar Sign
part: Formulas
> Write a formula once and use it a thousand times. And the $ that keeps one cell from running away.
---
## Write once, pull down
The bill has five items. You wrote the total for the first one. Must you write four more? No. Click on D2 and find the small square in its corner, the **fill handle**.

@art shot
{"shot":"fill-handle","alt":"Cell D2 with 480 is selected. A small green square sits in its bottom right corner.","marks":[[398,298,"The fill handle. The mouse turns into a thin plus here. Pull it down to D6, or double-click it."]]}
A double click fills down as far as the column beside it has data. With 5,000 rows, that is the way to go.
@end

@art shot
{"shot":"filled-down","alt":"Column D now shows 480, 325, 280, 120 and 140."}
Five answers from one formula. Each row did its own sum.
@end

## Why did it not write 480 five times?
Because Excel doesn't remember `B2*C2` as fixed addresses. It remembers directions: *"take the cell two to the left, and multiply it by the cell one to the left."*

@art cellgrid
{"bar":"D2: =B2*C2      D3: =B3*C3      D4: =B4*C4","rows":[["Item","Price","Qty","Total"],["Atta","240","2","480"],["Rice","65","5","325"],["Dal","140","2","280"]],"on":["D3"],"soft":["B3:C3"]}
In row 3, two to the left is B3 and one to the left is C3. The directions are the same, so the addresses changed.
@end

This is called a **relative reference**. Relative means: seen from where I stand.

::: class
"The boy sitting to my left" is a different boy for everyone in the class. "Rahul Sharma" is the same boy for everyone. The first is a relative reference. The second is the one we need next.
:::

## When moving goes wrong
Now add the tax. The rate, 5%, stands in one single cell: H1. In E2 you write `=D2*H1`. It's right. You pull it down, and the other rows show 0.

What happened? The directions moved on. Row 3 now asks for H2, row 4 for H3, and those cells are empty.

@art grids
{"items":[{"name":"Without $","head":["Cell","It asks for","Result"],"rows":[["E2","D2 × H1","24"],["E3","D3 × H2, empty","0"],["E4","D4 × H3, empty","0"]],"off":[1,2]},{"name":"With $","head":["Cell","It asks for","Result"],"rows":[["E2","D2 × $H$1","24"],["E3","D3 × $H$1","16.25"],["E4","D4 × $H$1","14"]],"on":[0,1,2]}],"arrows":["nail H1 down"]}
Everyone should look at the same rate. So this one address may not move.
@end

## The $ is a nail
Write the address as `$H$1`. The first `$` nails the column, the second one nails the row. Now you can copy the formula anywhere, and it always looks at H1.

@art shot
{"shot":"locked-rate","alt":"In E2 the formula equals D2 times dollar H dollar 1 is being typed. D2 and H1 have coloured borders.","marks":[[485,270,"D2 is free. It moves down with every row."],[655,222,"$H$1 is nailed. All rows use this one cell."]]}
You don't have to type the signs. Put the cursor on H1 in the formula and press F4. On a Mac it is Cmd T, in some versions Fn F4.
@end

```excel Bill
=B3*C3*$H$1
>> 16.25
```

It has nothing to do with dollars, by the way. The sign was simply still free on the keyboard.

And why is the rate in its own cell and not in the formula? Because the government may change it. Then you type one number in H1, and the whole bill is right again.

## The four kinds
Each press of F4 goes one step further:

| You write | Column | Row | Say it like this |
|---|---|---|---|
| `H1` | moves | moves | "from where I stand" |
| `$H$1` | nailed | nailed | "always this one cell" |
| `H$1` | moves | nailed | "always row 1" |
| `$H1` | nailed | moves | "always column H" |

The last two are **mixed references**. They look like something for experts, but there's one table where they shine.

## One formula for a whole table
Prices down the side, discounts across the top. What does each price cost after each discount? That's twelve cells, but only one formula.

@art cellgrid
{"bar":"=$A2*(1-B$1)","rows":[["Price","5%","10%","20%"],["100","95","90","80"],["250","237.5","225","200"],["400","380","360","320"],["1000","950","900","800"]],"on":["C3"],"gold":["A3","C1"]}
C3 takes its price from column A and its discount from row 1. So column A is nailed, and row 1 is nailed.
@end

```excel Discounts
=$A3*(1-C$1)
>> 225
```

How do you find out where the nail goes? Ask two questions. *Where are my prices?* Always in column **A**, so `$A2`. *Where are my discounts?* Always in row **1**, so `B$1`. Write it in B2, pull it to the right, then pull it down.

::: mistake
Putting `$` everywhere "to be safe". If you write `=$B$2*$C$2` and pull it down, you get 480 in every row, because all of them look at the first line. Nail only what should stay.
:::

## Another sheet, another file
A formula can also look at another page. Write the name of the sheet and an exclamation mark: `=Expenses!B2`. The easiest way is again to point: type `=`, click on the other sheet, click the cell, press Enter.

If the name has a space in it, Excel puts it in single quotes: `='January 2026'!B2`.

## Practice
::: ask In E2 stands =D2*$H$1. You copy it to E10. What stands there?
`=D10*$H$1`. D2 moved along, H1 stayed.
:::
::: ask What does A$5 do when you copy it two columns to the right and three rows down?
It becomes `C$5`. The column is free and moves to C. The row is nailed and stays 5.
:::
::: ask Interview: explain relative, absolute and mixed references.
A relative reference such as A1 changes when the formula is copied. An absolute one, $A$1, never changes. A mixed one fixes only the column ($A1) or only the row (A$1), which is useful for tables that have inputs on two sides.
:::
::: try Make the times table from 1 to 10 with one single formula.
Write 1 to 10 in A2:A11 and in B1:K1. In B2 write `=$A2*B$1`, pull it to the right, then down. In the corner, 10 times 10 gives 100.
:::

### A "stupid" question: do I have to type the dollars?
No. Click into the address and press F4 (on a Mac, Cmd and T). Again, and it changes. Four times, and you're back at the beginning. *Taala lagao, taala kholo.*

::: remember
Without **$** an address moves along. With **$** it stays. **F4** sets the nails for you.
:::
