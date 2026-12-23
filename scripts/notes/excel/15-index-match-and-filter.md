# INDEX and MATCH, and the New Functions That Spill
part: Lists and lookups
> The lookup that works in every Excel, and FILTER, SORT and UNIQUE, which answer with a whole list.
---
## Two small helpers
VLOOKUP can't look to the left. XLOOKUP is missing in older versions. For thirty years, professionals have used a pair that can do everything, everywhere.

**MATCH** answers: *in which row is it?*

```excel Items
=MATCH("Dal",B2:B9,0)
>> 3
```

Dal is the third in the list. The `0` means exact, like FALSE in VLOOKUP.

**INDEX** answers: *what stands in row 3?*

```excel Items
=INDEX(A2:A9,3)
>> A103
```

@art flow
{"items":[["MATCH","Where is Dal? In row 3."],["INDEX","What is in row 3 of the codes? A103."]]}
One finds the place, the other fetches what is there.
@end

::: class
You ask at the hotel desk: which room is Mr Khan in? "303." Then you go to 303 and knock. MATCH is the desk, INDEX is the walk.
:::

## Together
Put MATCH in the place where INDEX wants the row number:

```excel Items
=INDEX(A2:A9,MATCH("Dal",B2:B9,0))
>> A103
```

@art shot
{"shot":"typing-index-match","alt":"INDEX and MATCH are being typed. The codes have a blue border, the names a purple one and F2 a red one.","marks":[[95,474,"Blue: what you want back, the codes."],[177,474,"Purple: where to look, the names."],[505,303,"Red: what you are looking for."]]}
Read it from the inside out: find F2 in the names, then take the same row from the codes.
@end

@art shot
{"shot":"index-match-done","alt":"G5 shows A103, the code of Dal."}
The code stands to the left of the name, and it works all the same.
@end

## In two directions
INDEX can also take a row *and* a column. Which mark does Divya have in Science?

```excel Marks
=INDEX(B2:D11,MATCH("Divya",A2:A11,0),MATCH("Science",B1:D1,0))
>> 92
```

The first MATCH finds the row, the second one finds the column. Where they cross stands the answer, as on a bus timetable.

## Functions that answer with a list
Until now, one formula gave one answer. In Microsoft 365, Excel 2021 and the free web version, a formula can fill many cells. The answer **spills** into the cells below and beside it.

@art shot
{"shot":"filter-spill","alt":"A FILTER formula in I10 has filled several rows with all sales of soap."}
One formula in one cell, and all sales of soap appear. The thin blue line shows how far the answer goes.
@end

```excel Sales live
=FILTER(Sales[[Area]:[Amount]],Sales[Item]="Soap")
>> 8 rows, one for each sale of soap
```

"Show me these columns, where the item is Soap." The difference to the filter from before: this one is a formula. A new sale of soap appears by itself, and the list itself stays untouched.

## The four you'll love
| Function | Gives you |
|---|---|
| `UNIQUE(range)` | each value once |
| `SORT(range)` | the values in order |
| `FILTER(range, condition)` | only the rows that fit |
| `SEQUENCE(10)` | 1, 2, 3 up to 10 |

```excel Sales live
=UNIQUE(Sales[Area])
>> Rajwada
>> Vijay Nagar
>> Palasia
```

They come in the order in which they first appear. Put SORT around it for A to Z:

```excel Sales live
=SORT(UNIQUE(Sales[Category]))
>> Drinks
>> Grocery
>> Home
```

How many different items did we sell?

```excel Sales
=COUNTA(UNIQUE(Sales[Item]))
>> 8
```

Now a complete small report from two formulas. In I2 stands `=SORT(UNIQUE(Sales[Area]))`, and in J2:

`=SUMIFS(Sales[Amount],Sales[Area],I2#)`

The `#` means "the whole answer that starts in I2". If a fourth branch opens tomorrow, a fourth row appears by itself.

## Two conditions in FILTER
Here you don't write AND. You multiply the conditions, each in its own brackets:

`=FILTER(Sales,(Sales[Area]="Palasia")*(Sales[Amount]>=500),"Nothing found")`

Why times? Yes counts as 1 and no counts as 0. Only 1 times 1 is 1. For OR you use plus.

## #SPILL!
The answer needs eight rows, and in the third row somebody has already written something. Excel won't write over your work. It says `#SPILL!`. Clear the cells below, and the answer flows.

::: mistake
Putting a spilling formula *inside* an Excel table. It isn't allowed there and gives #SPILL! at once. Write it next to the table or on another sheet.
:::

::: mistake
Sending a file with FILTER or UNIQUE to someone with Excel 2016 or 2019. They see the last results, but as soon as something is calculated again, errors come. Ask first which version they have. For everyone, use filters, Remove Duplicates and PivotTables instead.
:::

## Which one should I take?
@art flow
{"items":[["One value, everyone has a new Excel","XLOOKUP"],["One value, an old Excel is possible","INDEX and MATCH, or VLOOKUP"],["Many rows, a new Excel","FILTER"],["A sum or a count","SUMIFS or COUNTIFS"]],"plain":true}
A lookup fetches. SUMIFS adds. Decide first which of the two you want.
@end

## Practice
::: ask What does =MATCH("Soap",B2:B9,0) give, and what does the number mean?
6. Soap is the sixth item in the list B2 to B9. It isn't the row number of the sheet, which would be 7.
:::
::: ask FILTER shows #SPILL!. What do you do?
Look at the cells below and to the right of the formula. Something stands in the way. Clear it.
:::
::: ask Interview: why is INDEX MATCH often better than VLOOKUP?
It can look in any direction, it doesn't break when columns are inserted, it needs only the two columns that matter, and it can match a row and a column at the same time. It works in every version of Excel.
:::
::: ask Interview: what are dynamic arrays?
Formulas that return several values and spill into the neighbouring cells, such as FILTER, SORT, UNIQUE and SEQUENCE. They came with Microsoft 365 and Excel 2021. With # you refer to the whole spilled range.
:::
::: try Make a sorted list of all different items, and next to it how much money each one brought.
In L2 `=SORT(UNIQUE(Sales[Item]))`, in M2 `=SUMIFS(Sales[Amount],Sales[Item],L2#)`. Atta brings the most, 12,720.
:::

### A "stupid" question: do I still need INDEX and MATCH?
To write new things, seldom. To *read* others' files, yes. And if your office has an old version, these two will save your day.

::: remember
**MATCH** finds the place, **INDEX** fetches. New Excel can answer with a list, and **#** means all of it.
:::
