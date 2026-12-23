# SUMIFS and COUNTIFS: Questions With Conditions
part: Lists and lookups
> How much did Palasia sell? How many tea sales were there? The functions that answer half of all office questions.
---
## "How much, but only for..."
SUM adds everything: 33,525. Your boss rarely asks for everything. They ask: how much did *Palasia* sell? How many times did we sell *tea*? What was the average sale in *Rajwada*?

By hand, you'd make a pile of paper slips for each branch and add up each pile.

@art piles
{"items":[["Palasia","6,320",["960","360","240","…"]],["Rajwada","10,585",["380","190","600","…"]],["Vijay Nagar","16,620",["285","1,680","1,260","…"]]]}
Every sale goes onto one pile, and each pile gets its own sum. SUMIFS does it without the paper.
@end

## SUMIFS
```excel Sales
=SUMIFS(Sales[Amount],Sales[Area],"Palasia")
>> 6320
```

Read it like this: "Add the **Amount**, where the **Area** is **Palasia**."

1. What should be added? `Sales[Amount]`
2. Where should I look? `Sales[Area]`
3. What should be there? `"Palasia"`

Better still, write the three branches into cells and point at them. Then one formula, pulled down, answers for all.

@art shot
{"shot":"typing-sumifs","alt":"SUMIFS is being typed next to a small list of the three branches. The Area column has a red border and the Amount column a blue one.","marks":[[672,221,"Blue: the column that is added."],[224,221,"Red: the column where Excel looks for the name."],[784,242,"I2 holds the name. Pulled down, it becomes I3 and I4."]]}
The colours in the formula match the borders in the sheet. Use them to check what you have chosen.
@end

@art shot
{"shot":"sumifs-done","alt":"The small report beside the sales list. J2 shows 6320 for Palasia."}
6,320 for Palasia. The other two come from pulling it down: 10,585 and 16,620.
@end

Do the three add up to 33,525? They do. **Always check that the parts make the whole.** If they don't, there's a branch you forgot, or a name with a spelling mistake.

## More than one condition
Tea, but only in Vijay Nagar? Add another pair.

```excel Sales
=SUMIFS(Sales[Amount],Sales[Area],"Vijay Nagar",Sales[Item],"Tea")
>> 1920
```

All conditions must be true. You can go on like this up to 127 pairs. Nobody ever has.

::: class
"Bring me the red book." The helper brings five. "Bring me the red book, about chemistry, for class 9." Now it's one. Every condition makes the pile smaller.
:::

## Bigger, smaller, not
Put the sign and the number together in quotes.

```excel Sales
=SUMIFS(Sales[Amount],Sales[Amount],">=1000")
>> 12480
```

| You want | You write |
|---|---|
| 1000 or more | `">=1000"` |
| Everything but Tea | `"<>Tea"` |
| More than the number in K1 | `">"&K1` |
| Starts with T | `"T*"` |
| Ends with t | `"*t"` |

The star means "anything". `"T*"` finds both Tea and Toothpaste:

```excel Sales
=COUNTIFS(Sales[Item],"T*")
>> 17
```

::: mistake
Writing `">K1"`. Everything in quotes is taken as it stands, so Excel looks for the word K1. The sign goes in quotes, the cell outside, and `&` glues them: `">"&K1`.
:::

## Between two dates
How much did we sell in February? From the first of February up to, but not including, the first of March.

```excel Sales
=SUMIFS(Sales[Amount],Sales[Date],">="&DATE(2026,2,1),Sales[Date],"<"&DATE(2026,3,1))
>> 3705
```

Why not `"<=28-02-2026"`? Because of leap years and because of times. A sale on the 28th at 5 in the evening is already later than the 28th at midnight. "Smaller than the first of the next month" is always right.

## COUNTIFS: how many?
The same idea, without the column to add.

```excel Sales
=COUNTIFS(Sales[Area],"Palasia")
>> 11
```

```excel Sales
=COUNTIFS(Sales[Amount],">=1000")
>> 8
```

Eight big sales out of sixty, and together they bring 12,480 of 33,525 rupees. That's more than a third of the money from every seventh sale. Do you see it? You've just made your first real analysis.

## AVERAGEIFS, MAXIFS, MINIFS
```excel Sales
=ROUND(AVERAGEIFS(Sales[Amount],Sales[Area],"Vijay Nagar"),0)
>> 573
```

```excel Sales
=MAXIFS(Sales[Amount],Sales[Area],"Rajwada")
>> 1620
```

`MAXIFS` and `MINIFS` need Excel 2019 or newer. The free web version has them.

And now an honest look at the averages: Vijay Nagar 573, Palasia 575, Rajwada 529. The branch with the most money doesn't have bigger sales. It simply has *more* of them, 29 instead of 11.

## The older brothers
You'll meet `SUMIF` and `COUNTIF`, without the S. They take only one condition. And SUMIF has another order: first where to look, then what for, and what to add comes last.

@art compare
{"left":{"title":"SUMIF","sub":"One condition","points":["=SUMIF(where, what, add)","What to add comes last"]},"right":{"title":"SUMIFS","sub":"One or many","points":["=SUMIFS(add, where, what, …)","What to add comes first"]}}
Learn SUMIFS and use it always, also for a single condition. Then you never mix up the order.
@end

## A small report
Branches down the side, categories across the top, one formula with the right nails. That's the chapter on the dollar sign, at work:

| | Grocery | Drinks | Home |
|---|---|---|---|
| Palasia | 4,080 | 1,680 | 560 |
| Rajwada | 3,375 | 4,560 | 2,650 |
| Vijay Nagar | 11,490 | 2,820 | 2,310 |

`=SUMIFS(Sales[Amount],Sales[Area],$I2,Sales[Category],J$1)`

::: mistake
Copying a formula with `Sales[Area]` to the right by pulling. In a table, the column names move too: Area becomes Item. Copy it with **Ctrl C** and **Ctrl V** instead, then the names stay.
:::

## Practice
::: ask =COUNTIFS(Sales[Item],"tea") finds as many as with "Tea". Why?
These functions make no difference between capital and small letters. Spaces, however, do matter.
:::
::: ask The three branches add up to 33,000, but the total is 33,525. What do you check?
Whether some rows have another spelling, a space at the end, or an empty Area. COUNTIFS for each branch against the number of rows shows how many are missing.
:::
::: ask Interview: what is the difference between SUMIF and SUMIFS?
SUMIF takes one condition, and the range to add comes last. SUMIFS takes many conditions, all of which must be true, and the range to add comes first.
:::
::: ask Interview: how do you add amounts between two dates?
With SUMIFS and the date column twice: one condition ">=" and the start date, the other "<" and the day after the end date, joined with &.
:::
::: try How much money came from Drinks in Rajwada, and in how many sales?
`=SUMIFS(Sales[Amount],Sales[Area],"Rajwada",Sales[Category],"Drinks")` gives 4,560. Put COUNTIFS in front and take out the first part for the number of sales.
:::

### A "stupid" question: why "S" at the end? There's SUMIF too.
SUMIF is the old one and can do only one condition, and the order inside is different. Learn only SUM*IFS*. It can do one condition as well, and you needn't remember two.

::: remember
**SUMIFS(what to add, where to look, what for).** The sign in quotes, the cell outside. The parts must make the whole.
:::
