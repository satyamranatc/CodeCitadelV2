# Copying Formulas, and the Dollar Sign
part: Formulas
> Write a formula once and use it a thousand times. And the $ that keeps one cell from running away.
---
Meera has a list with 800 products, and next to each price she needs the total. She has written the first formula, and it's right. Now she looks at the 799 empty cells below, and her shoulders sink.

She has already done the work. She just doesn't know it yet. In this chapter one formula becomes eight hundred, with one pull of the hand. And then you'll see why that sometimes goes wrong, and how a small `$` puts it right. If you understand this one sign, you're ahead of half the people who use Excel every day. Really.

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

@art show
{"rows":[["Item","Price","Qty","Total"],["Atta","240","2",""],["Rice","65","5",""],["Dal","140","2",""],["Tea","120","1",""]],"steps":[{"say":"You write the formula once, for the first item.","at":"D2","type":"=B2*C2","look":["B2","C2"]},{"say":"Now pull the small square down. Each cell gets its own answer.","pull":["D2","D5"]},{"say":"Click on D4 and look up. Nobody typed B4 and C4. Excel changed the addresses while you pulled.","at":"D4","bar":"=B4*C4","look":["B4","C4"]}]}
One formula, written once. The addresses walked down together with it.
@end

Did you click on D4 in your own sheet too? Please do. Seeing `=B4*C4` in a cell you never typed in is the moment when this chapter begins to make sense.

## Why did it not write 480 five times?
Because Excel doesn't remember `B2*C2` as fixed addresses. It remembers directions: *"take the cell two to the left, and multiply it by the cell one to the left."*

@art cellgrid
{"bar":"D2: =B2*C2      D3: =B3*C3      D4: =B4*C4","rows":[["Item","Price","Qty","Total"],["Atta","240","2","480"],["Rice","65","5","325"],["Dal","140","2","280"]],"on":["D3"],"soft":["B3:C3"]}
In row 3, two to the left is B3 and one to the left is C3. The directions are the same, so the addresses changed.
@end

This is called a **relative reference**. Relative means: seen from where I stand.

Try to picture it with your own body. You stand in D2 and point: two to the left, one to the left. Now you walk one step down to D3 and point in *exactly the same way*. Your finger lands on other cells, although your arm did nothing new. That's all that happens when you pull a formula.

It works sideways as well. Pull `=B2*C2` one column to the right, and it becomes `=C2*D2`. Down changes the numbers, sideways changes the letters.

::: class
"The boy sitting to my left" is a different boy for everyone in the class. "Rahul Sharma" is the same boy for everyone. The first is a relative reference. The second is the one we need next.
:::

## When moving goes wrong
Now add the tax. The rate, 5%, stands in one single cell: H1. In E2 you write `=D2*H1`. It's right. You pull it down, and the other rows show 0.

What happened? The directions moved on. Row 3 now asks for H2, row 4 for H3, and those cells are empty.

Look at it slowly, because everybody meets this problem in their first month:

- E2 says: *my left neighbour times H1.* H1 holds 5%. Good.
- E3 says: *my left neighbour times H2.* There's nothing in H2, and nothing counts as 0.
- E4 says: *my left neighbour times H3.* The same story.

Excel made no mistake. It did what it always does: everything moves along. But the rate shouldn't move. There's only one rate, and it lives in H1.

@art grids
{"items":[{"name":"Without $","head":["Cell","It asks for","Result"],"rows":[["E2","D2 × H1","24"],["E3","D3 × H2, empty","0"],["E4","D4 × H3, empty","0"]],"off":[1,2]},{"name":"With $","head":["Cell","It asks for","Result"],"rows":[["E2","D2 × $H$1","24"],["E3","D3 × $H$1","16.25"],["E4","D4 × $H$1","14"]],"on":[0,1,2]}],"arrows":["nail H1 down"]}
Everyone should look at the same rate. So this one address may not move.
@end

Here's the whole story as a short film. It has no sound, so you can watch it anywhere.

@art film
{"film":"dollar"}
First without the nail, then with it.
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

### Try it: nail the rate down
@sheet Bill A1:H6
{"q":"Write the tax for atta in E2, then for rice and dal below it. H1 holds the rate, and it has to stay where it is.","set":{"E1":"Tax"},"do":{"E2":"=D2*$H$1","E3":"=D3*$H$1","E4":"=D4*$H$1"},"hints":{"E2":"The total is in D2, the rate in H1. Put a $ before the H and one before the 1.","E3":"Only the row of the total changes: D3. The rate stays $H$1.","E4":"D4 times $H$1."}}
Afterwards change H1 to 12%. One cell, and the tax on every line is new.
@end

## The four kinds
Each press of F4 goes one step further:

| You write | Column | Row | Say it like this |
|---|---|---|---|
| `H1` | moves | moves | "from where I stand" |
| `$H$1` | nailed | nailed | "always this one cell" |
| `H$1` | moves | nailed | "always row 1" |
| `$H1` | nailed | moves | "always column H" |

The last two are **mixed references**. They look like something for experts, but there's one table where they shine.

How do you remember which is which? Look at what stands *directly behind* the `$`. That's the part that can't move. In `$H1` the H is nailed. In `H$1` the 1 is nailed. The dollar holds the hand of its neighbour on the right.

## One formula for a whole table
Prices down the side, discounts across the top. What does each price cost after each discount? That's twelve cells, but only one formula.

@art cellgrid
{"bar":"=$A2*(1-B$1)","rows":[["Price","5%","10%","20%"],["100","95","90","80"],["250","237.5","225","200"],["400","380","360","320"],["1000","950","900","800"]],"on":["C3"],"gold":["A3","C1"]}
C3 takes its price from column A and its discount from row 1. So column A is nailed, and row 1 is nailed.
@end

Let's go through it cell by cell, because reading it once isn't enough for anybody.

@art show
{"rows":[["Price","5%","10%","20%"],["100","","",""],["250","","",""],["400","","",""]],"steps":[{"say":"In B2: the price from A2, minus the discount from B1.","at":"B2","type":"=$A2*(1-B$1)","look":["A2","B1"]},{"say":"Pull it to the right. The price stays in column A, and the discount moves to C1 and D1.","pull":["B2","D2"],"look":["A2"]},{"say":"D2 now asks for A2 and D1. The $ before the A has done its work.","at":"D2","bar":"=$A2*(1-D$1)","look":["A2","D1"]},{"say":"Now the first column down. The price moves to A3 and A4, and the discount stays in row 1.","at":"B2","pull":["B2","B4"],"look":["B1"]},{"say":"And the others in the same way.","pull":["C2","C4"]},{"say":"The last ones, and the table is full.","pull":["D2","D4"]},{"say":"D4 at the far corner: price from A4, discount from D1. Both nails were needed.","at":"D4","bar":"=$A4*(1-D$1)","look":["A4","D1"],"paint":{"D4":"good"}}]}
In real Excel you pull twice: once to the right, and then the whole row down.
@end

```excel Discounts
=$A3*(1-C$1)
>> 225
```

How do you find out where the nail goes? Ask two questions. *Where are my prices?* Always in column **A**, so `$A2`. *Where are my discounts?* Always in row **1**, so `B$1`. Write it in B2, pull it to the right, then pull it down.

Still unsure? Then do what the professionals do too: write it without any nail, pull it, and look at one of the wrong cells. Click on it and read the address. *Which part ran away?* That's the part that needs the `$`. You don't have to be clever. You only have to look.

::: mistake
Putting `$` everywhere "to be safe". If you write `=$B$2*$C$2` and pull it down, you get 480 in every row, because all of them look at the first line. Nail only what should stay.
:::

### Copying the formula, or moving the cell?
There's one difference that surprises people. If you **copy** a formula (Ctrl C, Ctrl V), its addresses move along, as you've just seen. If you **cut** it (Ctrl X, Ctrl V), or grab the edge of the cell and carry it somewhere else, the addresses stay exactly as they were. Excel thinks: "the same formula, only a new home".

And if you move the cell that a formula *looks at*? Then the formula follows it, even with a `$`. The nail holds against copying, not against moving house.

## Another sheet, another file
A formula can also look at another page. Write the name of the sheet and an exclamation mark: `=Expenses!B2`. The easiest way is again to point: type `=`, click on the other sheet, click the cell, press Enter.

If the name has a space in it, Excel puts it in single quotes: `='January 2026'!B2`.

And another file? The same idea, with the name of the file in square brackets in front. You never type that by hand. Open both files, type `=`, click across, press Enter. But be careful with it: if somebody renames or moves the other file, the link breaks. If you can, keep things that belong together in *one* file, on different sheets.

### Three signs that a nail is missing
You'll meet these in other people's files, and now and then in your own:

1. The first row is right, and all the others show **0**. They're looking at empty cells.
2. The first row is right, and the others show **#VALUE!**. They've moved onto a cell with a word in it.
3. The numbers are there, but they get stranger and stranger further down. They're each using a different rate.

In all three cases, click on the second or third row and read the formula bar. The culprit is the address that shouldn't have moved.

## Practice

::: quiz
? In D2 stands `=B2*C2`. You pull it down to D6. What does D6 say?
- `=B2*C2`
+ `=B6*C6`
- `=B6*C2`
- `=F2*G2`
= Nothing is nailed, so both rows move along.
? In E2 stands `=D2*$H$1`. What stands in E5 after pulling?
- `=D5*$H$5`
- `=D2*$H$1`
+ `=D5*$H$1`
- `=D5*H4`
= D2 is free and moves to D5. $H$1 has two nails.
? The first row shows the right tax, and all rows below show 0. Why?
- The totals are text
+ The address of the rate has moved to empty cells
- Excel can't calculate tax
- The column is too narrow
= H1 became H2, H3 and so on. Write `$H$1`.
? You copy `=$A2` three columns to the right. What does it say there?
+ `=$A2`
- `=$D2`
- `=D2`
- `=$A5`
= The column is nailed. You went only sideways, so the row stays 2 as well.
? Which address do you need for "always row 1, but the column may move"?
- `$B1`
- `$B$1`
+ `B$1`
- `B1`
= The $ holds what stands directly behind it. Here that's the 1.
? What does 400 cost with 20% off? Work it out as the table does.
# 320
! Discounts =A4*(1-D1)
= 400 times 80%.
:::

@file tasks

And now some to answer out loud.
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

### Another one: why not nail everything, always?
Because then every row does the same sum, and you'd get 480 five times. The moving is not the enemy. It's the reason why one formula is enough for eight hundred rows. Nail down the one thing that is the same for all, and let the rest run.

::: remember
Without **$** an address moves along. With **$** it stays. **F4** sets the nails for you.
:::
