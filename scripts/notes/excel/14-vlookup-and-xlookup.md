# VLOOKUP and XLOOKUP: Find It in Another List
part: Lists and lookups
> You know the name, and the price stands in another list. The functions that every job interview asks about.
---
## You do this every day
You go to a restaurant and want to know the price of the dosa. You open the menu, run your finger down the names, stop at dosa, and look to the right. ₹80.

That's a **lookup**. You have one piece of information, and you fetch another one that stands in the same row.

@art cellgrid
{"rows":[["Code","Item","Category","Price"],["A101","Atta","Grocery","240"],["A102","Rice","Grocery","65"],["A103","Dal","Grocery","140"],["B201","Tea","Drinks","120"]],"on":["D5"],"soft":["B2:B4"],"gold":["B5"]}
Down the names until Tea is found, then across to the price: 120.
@end

A shop keeps its prices in *one* list and looks them up everywhere else. When atta gets more expensive, you change one cell. Every bill, every offer and every report is right again.

## XLOOKUP: the new one
```excel Items
=XLOOKUP("Tea",B2:B9,D2:D9)
>> 120
```

Three things, in the order of your finger:

1. **What** am I looking for? `"Tea"`
2. **Where** do I run down? The names, `B2:B9`
3. **What do I bring back?** The prices, `D2:D9`

Normally the name stands in a cell, so you can type another one at any time.

@art shot
{"shot":"typing-xlookup","alt":"XLOOKUP is being typed. F2 has a blue border, the item names a red one and the prices a purple one.","marks":[[505,303,"What: the word in F2, here Tea."],[177,474,"Where: the column with the names."],[341,474,"Bring back: the column with the prices."]]}
The two columns must start and end in the same row. Otherwise you get the neighbour's price.
@end

@art shot
{"shot":"xlookup-done","alt":"G2 shows 120, the price of tea."}
Type Dal in F2, and the price changes to 140. You have built a small price machine.
@end

**Do you have it?** XLOOKUP is in Microsoft 365, in Excel 2021 and newer, and in the free Excel for the web. Excel 2016 and 2019 don't know it, and show `#NAME?`. Many offices still use those. So you need the old one too.

## VLOOKUP: the famous one
The V stands for vertical, because it runs down.

```excel Items
=VLOOKUP("Tea",B2:D9,3,FALSE)
>> 120
```

1. **What?** `"Tea"`
2. **In which block?** `B2:D9`. The names must be in the **first** column of the block.
3. **Which column of the block?** The `3`rd: Item is 1, Category is 2, Price is 3.
4. **Exactly?** `FALSE` means: only a perfect match.

@art shot
{"shot":"typing-vlookup","alt":"VLOOKUP is being typed. The whole block from B2 to D9 has a red border.","marks":[[177,474,"Column 1 of the block. VLOOKUP looks only here."],[341,474,"Column 3 of the block. The 3 in the formula means this one."],[862,354,"FALSE at the end. Never forget it."]]}
You count from the left edge of the red block, not from column A.
@end

::: mistake
Leaving out `FALSE`. Then VLOOKUP takes "close enough", and that works only in a list sorted from A to Z. In every other list it brings back a wrong price *without any warning*. That's worse than an error. Write FALSE, every time.
:::

## The two side by side
@art compare
{"left":{"title":"VLOOKUP","sub":"In every version","points":["Looks only in the first column","Can't look to the left","A new column in the middle breaks the 3","Forgets to be exact unless you say FALSE"]},"right":{"title":"XLOOKUP","sub":"Excel 2021, 365 and web","points":["You choose both columns freely","Left, right, all the same","New columns do no harm","Is exact by itself"]}}
If everybody who opens the file has a new Excel, use XLOOKUP. If you are not sure, use VLOOKUP.
@end

What's the code of Tea? It stands to the *left* of the name. VLOOKUP can't do that. XLOOKUP doesn't care:

```excel Items
=XLOOKUP("Tea",B2:B9,A2:A9)
>> B201
```

::: class
VLOOKUP is a train. It starts at the first station and only goes to the right. XLOOKUP is a taxi. You say where from and where to.
:::

## #N/A: not available
You ask for Chai. The list only knows Tea.

@art shot
{"shot":"lookup-na","alt":"F2 says Chai, and both lookup formulas show the error N/A.","marks":[[505,303,"This word is not in the list."],[640,277,"So both functions say: not available."]]}
It is not a broken formula. It is an honest answer.
@end

The usual reasons, in this order:

1. It really isn't there.
2. There's a space too much: `"Tea "`. Clean it with TRIM.
3. A number on one side, text on the other: 101 and "101" aren't the same.
4. The block moved when you pulled the formula down. Nail it: `$B$2:$D$9`.

XLOOKUP has a fourth place for a kind answer:

```excel Items
=XLOOKUP("Chai",B2:B9,D2:D9,"Not in the list")
>> Not in the list
```

With VLOOKUP, wrap `IFNA` around it:

```excel Items
=IFNA(VLOOKUP("Chai",B2:D9,3,FALSE),"Not in the list")
>> Not in the list
```

Use `IFNA` rather than `IFERROR` here. It catches only "not found". A real mistake in your formula still shows.

## Several columns at once
XLOOKUP can bring back a whole row. Give it three columns, and it fills three cells:

```excel Items live
=XLOOKUP("Tea",B2:B9,B2:D9)
>> Tea   Drinks   120
```

This is called a **spill**, because the answer flows over into the next cells. More about it in the next chapter.

## When "close enough" is right
There's one case where you don't want an exact match: steps. A delivery costs 60 up to 499, 30 from 500 and nothing from 1000. The amount 750 isn't in the list, and the right row is 500.

Write the steps in K2:L4, sorted from small to big: `0 | 60`, `500 | 30`, `1000 | 0`. Then:

- `=VLOOKUP(750,K2:L4,2,TRUE)` gives 30.
- `=XLOOKUP(750,K2:K4,L2:L4,,-1)` gives 30 too. The `-1` means "or the next smaller one".

It works for tax slabs, grades, commissions and courier prices.

## Practice
::: ask In =VLOOKUP(F2,A2:D9,4,FALSE), what does the 4 mean?
The fourth column of the block A2:D9, which is column D.
:::
::: ask The formula is right in row 2 and shows #N/A from row 5 on. What is the likely reason?
The block isn't nailed. In row 5 it has moved down to B5:D12, and the first items are no longer in it. Write `$B$2:$D$9`, or use a table.
:::
::: ask Interview: what are the limits of VLOOKUP?
It searches only the first column of the block and can't return anything to the left of it. The column number breaks when columns are inserted. Without FALSE it makes an approximate match. It returns only the first match.
:::
::: ask Interview: XLOOKUP or VLOOKUP, and why?
XLOOKUP is exact by default, looks in both directions, has its own "not found" text and survives new columns. VLOOKUP is needed for people with Excel 2019 or older.
:::
::: try On the sheet Items, find the category of Soap, once with each function.
`=XLOOKUP("Soap",B2:B9,C2:C9)` and `=VLOOKUP("Soap",B2:D9,2,FALSE)`. Both say Home.
:::

### A "stupid" question: VLOOKUP is old. Why does everybody ask about it?
Because it's in millions of files that were made before 2020, and somebody has to understand them. In the interview: explain VLOOKUP, then say why you'd take XLOOKUP. That's a very good answer.

::: remember
What, where, bring back. With VLOOKUP, always **FALSE** at the end. **#N/A** means "not in the list", so look for spaces first.
:::
