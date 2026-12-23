# Tables: One Click That Saves You Hours
part: Lists and lookups
> Turn a plain list into a real Excel table, and it grows, colours and names itself.
---
## A list that doesn't know it's a list
You see a table with sixty sales. Excel sees 427 cells that happen to be filled. That's why it forgets things. You add a new sale in row 62, and the total above doesn't include it. The colours don't go on. The chart doesn't know about it.

Tell Excel once, "this belongs together", and all of that is gone.

::: class
Sixty people on a platform are just people. Give them one ticket and one guide, and they're a travel group. When someone joins later, the guide counts them too. **Ctrl T** hires the guide.
:::

## Make one
Click into your list and press **Ctrl T** (Mac: **Cmd T**), or use **Table** on the Insert tab.

@art shot
{"shot":"create-table","alt":"The Create Table box. The range is A1 to G61, and My table has headers is ticked.","marks":[[815,374,"Excel has found the whole list by itself. Check that the last row is in it."],[600,414,"Keep the tick if your first row holds headings."],[710,448,"OK, and you are done."]]}
If Excel finds too little, there is an empty row or column in your list.
@end

@art shot
{"shot":"table-made","alt":"The list now has a coloured header row, striped rows and an arrow in every heading."}
Stripes, filters and a header that stands out. And that is the least of it.
@end

## Give it a name
A tab called **Table Design** has appeared. It's there as long as you stand inside the table. On its left you see the name, for now `Table1`.

@art shot
{"shot":"table-design","alt":"The Table Design tab with the name box, Resize Table, Refresh All and coloured styles.","marks":[[180,108,"The name. Click, type Sales and press Enter."],[798,108,"Other colours, if you don't like blue."]]}
Choose a short name without spaces. You will use it in formulas from now on.
@end

## What the table does for you
@art family
{"items":[["It grows","Type in the row below","The table takes it in","Ctrl T once"],["It fills","One formula in a column","All rows get it","=[@Qty]*[@Price]"],["It stays","Scroll down","The headings replace A, B, C","No freezing"],["It adds","Total row","Sum, average or count for each column","Ctrl Shift T"],["It names","Columns have names","Formulas you can read","Sales[Amount]"]]}
Five things you would otherwise do by hand, every single time.
@end

In desktop Excel, **Ctrl Shift T** switches the total row on. You can also tick **Total Row** on the Table Design tab. In each cell of that row, a small arrow lets you choose sum, average or count.

## Formulas you can read
The same question, asked in two ways:

```excel Sales
=SUM(G2:G61)
>> 33525
```

```excel Sales
=SUM(Sales[Amount])
>> 33525
```

The first one is an address, and you have to look up what lives there. The second one is a sentence: sum of the amounts in Sales. And when row 62 comes in, only the second one includes it by itself.

```excel Sales
=AVERAGE(Sales[Amount])
>> 558.75
```

```excel Sales
=ROWS(Sales)
>> 60
```

| You write | It means |
|---|---|
| `Sales` | all rows of the table, without the header |
| `Sales[Amount]` | the Amount column |
| `[@Price]` | the price **in this row** |
| `Sales[#Headers]` | the header row |

The `@` means "in my row". So `=[@Qty]*[@Price]` in the Amount column says: my quantity times my price.

You don't have to learn the spelling. Type `=SUM(Sal`, and Excel offers the table. Type `[`, and it offers the columns.

## One formula for the whole column
Write a formula in one cell of a table column and press Enter. All other rows get it. There's no pulling down, and nothing is forgotten. A new row brings the formula along.

::: mistake
Typing a number over the formula in one row, "just this once". From then on, that cell no longer follows the price. Excel puts a small green corner on it. Better make a new column, for example `Correction`.
:::

## A table is not a PivotTable
The names sound alike, and beginners mix them up.

@art compare
{"left":{"title":"Table","sub":"The list itself","points":["Every single sale","You type into it","Ctrl T"]},"right":{"title":"PivotTable","sub":"A summary of the list","points":["Sales per area, per month","You only look at it","Comes in its own chapter"]}}
First make the table, then build the PivotTable on it. They are friends, not rivals.
@end

## Back to a plain list
Table Design, **Convert to Range**. The colours stay, the rest goes. You'll rarely need it.

## Practice
::: ask You add a new sale directly below the table. What happens to =SUM(Sales[Amount])?
The table takes the new row in, and the sum includes it at once. With `G2:G61` it might not.
:::
::: ask What does [@Qty] mean?
The value in the column Qty in the same row as the formula.
:::
::: ask Interview: name four advantages of an Excel table over a normal range.
It grows by itself with new rows, formulas fill the whole column, you can use names such as Sales[Amount] instead of addresses, and it has filters, stripes and a total row built in. Charts and PivotTables built on it grow too.
:::
::: try Turn your expense list into a table called Expenses, switch on the total row and add one new expense.
Click into the list, Ctrl T, OK. Type the name on the Table Design tab. Add the new expense in the row under the last one *before* you switch on the total row, or press Tab in the last cell to get a new row.
:::

### A "stupid" question: my list is a table already, isn't it?
It *looks* like one. Until you press Ctrl and T, Excel only sees full cells. After that it knows: "These belong together." And a new row at the bottom belongs too, by itself.

::: remember
**Ctrl T** for every list, on the first day. Give it a name. Then your formulas read like sentences.
:::
