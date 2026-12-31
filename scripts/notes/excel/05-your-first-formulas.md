# Your First Formula
part: Formulas
> One small sign turns a cell into a calculator. Learn to read, write and repair formulas.
---
Ravi writes bills for his uncle's shop. He knows Excel, he says. He types the item, he types the price, he types how many. Then he takes his phone, multiplies 240 by 2, and types 480 into the sheet.

You see what's funny about it. He's sitting in front of a machine that can multiply a million numbers before he has unlocked his phone. He uses it as a typewriter.

This chapter is the moment when Excel stops being a typewriter.

## It starts with =
Type `5+3` in a cell and press Enter. You get... `5+3`. Excel thinks it's a word.

Now type `=5+3`. You get **8**.

The equals sign means: *don't write this down, work it out.* Every formula in Excel starts with it, the smallest and the biggest.

@art compare
{"left":{"title":"5+3","sub":"Without the sign","points":["Excel writes it down","The cell shows 5+3"]},"right":{"title":"=5+3","sub":"With the sign","points":["Excel works it out","The cell shows 8"]}}
One small sign makes the difference between a note and a calculation.
@end

Who works it out? The cell itself. That's the thought to get used to. The answer doesn't come from you and it isn't written by you. You leave an instruction in the cell, and the cell keeps following it, today, tomorrow and in five years.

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

@art show
{"rows":[["Item","Price","Qty","Total"],["Atta","240","2",""],["Rice","65","5",""]],"steps":[{"say":"Click on D2, where the answer should stand.","at":"D2"},{"say":"Type the equals sign, then click on the price. Excel writes B2 for you.","at":"D2","type":"=B2","look":["B2"]},{"say":"Now the star, and a click on the quantity.","at":"D2","type":"=B2*C2","look":["B2","C2"]},{"say":"Enter. The formula goes behind the cell, and the answer comes to the front.","at":"D2","bar":"=B2*C2","tag":{"D2":"240 × 2"}},{"say":"The price goes up to 250. You change only B2.","at":"B2","type":"250","paint":{"B2":"gold"}},{"say":"The total already knows. It says 500, because it never remembered 240. It remembered B2.","at":"D2","bar":"=B2*C2","paint":{"D2":"good"}}]}
Point, click, done. And the last two steps are the reason why we do it this way.
@end

```excel Bill
=B2*C2
>> 480
```

You could have typed `=240*2`. The answer is the same today. But tomorrow the price goes up to 250. With `=B2*C2` you change one cell, and the total follows. With `=240*2` you have to remember where all your 240s are hiding.

Now think of a real shop with 400 bills a month. The price of atta stands in one place, and four hundred formulas look at it. One change, and all of them are right. Or the price stands in four hundred places, typed by hand. Then you'll spend an evening searching, and you'll miss three.

That's why there's one rule that all good Excel people follow: **a number that may change one day gets its own cell, and nobody else writes it down again.**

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

### Try it: fill in the bill
@sheet Bill A1:D6
{"q":"Fill in the totals for atta, rice and dal. Then change a price and watch.","clear":"D2:D6","do":{"D2":"=B2*C2","D3":"=B3*C3","D4":"=B4*C4"},"hints":{"D2":"Price times quantity. The price is in B2, the quantity in C2.","D3":"The same idea, but rice stands in row 3.","D4":"Dal stands in row 4."}}
On this small sheet you can also point: type = and then click on the cell you mean.
@end

## Two faces of a cell
Click on D2 again and look up.

@art shot
{"shot":"fill-handle","alt":"Cell D2 shows 480. The formula bar above shows equals B2 times C2.","marks":[[400,177,"The formula bar shows the recipe: =B2*C2."],[337,300,"The cell shows the dish: 480."]]}
The cell shows the answer, and the bar shows how it was made. When a number looks strange, look at the bar first.
@end

To see all formulas of a sheet at once, press **Ctrl `** (the key left of the 1), or on the Formulas tab choose **Show Formulas**. Press again to go back.

Make it a reflex. A colleague sends you a file, and a number looks odd. Click on it, and look up. There are only three possibilities. A plain number stands in the bar, so somebody has typed it, and you may ask who. A formula stands there, and it uses the right cells. Or a formula stands there that uses the *wrong* cells. In ten seconds you know which of the three it is.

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

Let's do this one slowly, because it comes back in every shop, every salary and every tax in these notes.

- The whole price is 100%, and 100% is simply **1**.
- You give 10% away. So `1-10%` is left, and that's 0.9.
- The customer pays 0.9 of the price: `B2*(1-10%)`.

With tax it goes the other way. To the whole, 1, you add the tax: `B2*(1+5%)`. **Minus for a discount, plus for a tax.** You don't have to learn two formulas, only one idea.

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

Why divided by the *old* one? Because growth is seen from where you started. From 100 to 150 is half as much again, so 50%. Go back from 150 to 100, and you lose the same 50 rupees. But now they're 50 out of 150, only 33%. The same step, and another percentage, because you started somewhere else.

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

How do you find the mistake in a long formula? Don't stare at all of it. Take it apart. Write one piece in a free cell, `=B2*C2`, and look. Right? Then add the next piece. The piece after which it goes wrong is the one with the mistake. Then clean up your free cells. It feels slow and is the fastest way there is.

::: mistake
A formula that uses its own cell. If D2 says `=D2+10`, Excel would have to go round and round for ever. It warns you about a **circular reference**. Usually it happens when a total includes its own cell, such as `=SUM(B2:B7)` written *in* B7.
:::

## Practice

::: quiz
? What does the cell show if you type `5*4` without the equals sign?
- 20
+ 5*4
- An error
- 9
= Without = Excel only writes it down.
? What is `=20-10/5`?
- 2
+ 18
- 6
- 10
! Bill =20-10/5
= Dividing comes first: 10/5 is 2. Then 20 minus 2.
? A shirt costs 800 and is 25% off. Which formula gives the price?
- `=800-25%`
- `=800*25%`
+ `=800*(1-25%)`
- `=800/25%`
= 25% goes away, so 75% is left. The first one takes away only a quarter of a *rupee*.
? And what does the shirt cost then?
# 600
! Bill =800*(1-25%)
= Three quarters of 800.
? Sales were 50,000 last year and 60,000 this year. By how many percent did they grow?
# 20|20%|0.2
= 10,000 more, divided by the old 50,000, is 0.2, so 20%.
? A formula shows `#VALUE!`. What's the usual reason?
- The column is too narrow
+ There's a word where a number should be
- The cell was deleted
- It divides by zero
= Look for something like `240 rs` in the cells it uses.
? In B7 somebody has written `=SUM(B2:B7)`. What's wrong?
- SUM needs a comma
- The range is too short
+ The formula adds its own cell as well
- Nothing
= The total would be a part of itself, and Excel would go round for ever. It has to be `B2:B6`.
:::

@file tasks
::: ask What does =10+20/2 give, and why?
20. Divided by comes before plus: 20/2 is 10, and 10 + 10 is 20. For the other answer you'd write `=(10+20)/2`, which is 15.
:::
::: ask Why is `=B2*C2` better than `=240*2`?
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

### Another one: can I also start with + ?
In desktop Excel, yes. If you type `+B2*C2`, Excel puts the = in front for you. It's an old habit from people who used the number keys on the right side. Do as you like, but in these notes we write =.

::: remember
**=** means "work it out". Use addresses, not numbers. If the answer looks strange, read the formula bar.
:::
