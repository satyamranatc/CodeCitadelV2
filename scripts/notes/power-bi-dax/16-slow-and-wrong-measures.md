# Slow Measures and Wrong Numbers
> A calm way to find mistakes, what makes a report slow, and ten habits that keep it quick.
---
## First: is it really wrong?
Most "wrong" numbers answer another question correctly. Before you change the formula, go through this list:

@art flow
{"items":[["1. Make it small","One table, one product, one month. No chart"],["2. Work it out by hand","Three or four rows, on paper"],["3. Name the filters","Row, column, slicer, filters pane, other visuals"],["4. Look at the steps","Return one variable after the other"],["5. Look at the model","Is the line there, and the right way round?"]]}
The formula comes last. Surprisingly often, the mistake is in the model.
@end

## The usual suspects
| What you see | Likely reason | Chapter |
|---|---|---|
| The same number in every row | no line between the tables, or ALL removed too much | 2, 8 |
| The total isn't the sum | it's calculated anew. If you want the sum: SUMX over VALUES | 10 |
| 4,000 in each row of a column | a column without CALCULATE | 10 |
| The slicer has no effect | it's a calculated column, or a filter was replaced | 3, 7 |
| All ranks are 1 | ALL is missing | 14 |
| Time functions are blank | no proper date table | 12 |
| A row called (Blank) | a value is missing in the dimension | 2 |
| Text instead of a number | FORMAT | 11 |

## Error messages in plain words
| Power BI says | It means |
|---|---|
| *A single value for column ... cannot be determined* | You named a column in a measure. Which row? Add it up, or use SELECTEDVALUE |
| *A table of multiple values was supplied where a single value was expected* | A list stands where one value belongs |
| *A circular dependency was detected* | Two columns or tables need each other. Often it's CALCULATE in two calculated columns of one table |
| *The syntax for ... is incorrect* | A comma or a bracket is missing, usually just before the marked place |

## What happens when you click?
@art graph
{"nodes":["You click a slicer","Each visual asks its DAX query","Formula engine: thinks, one step at a time","Storage engine: reads columns, very quick","The visual is drawn"],"links":[[0,1,""],[1,2,""],[2,3,"asks for data"],[3,4,""]]}
Good DAX lets the storage engine do the work. Bad DAX makes the formula engine go row by row.
@end

::: class
A cook and ten helpers. "Cut all the onions!" Ten people cut at the same time. But "Cut one, come back and ask me whether you may cut the next", and nine stand around. The order is bad, not the helpers.
:::

## Measure before you repair
**Performance analyzer**, *Start recording*, *Refresh visuals*. For each visual you see:

- **DAX query:** the formula takes long. Look at your measures.
- **Visual display:** drawing takes long. Too many points, or too many rows.
- **Other:** it had to wait for the others. There are too many visuals on the page.

Click *Copy query* and run it in DAX query view. Real professionals use **DAX Studio**, a free tool that also shows how much work each engine had.

## Ten habits for quick reports
1. **A star schema.** It helps more than all the others together.
2. **Throw away columns that nobody uses.** Order IDs and exact times take the most room, because every value is different.
3. **Split date and time** into two columns.
4. **Filter columns, not tables:** `Sales[Amount] >= 400` instead of `FILTER ( Sales, ... )`.
5. **Variables** for everything that's needed twice.
6. **No measure inside SUMX over a fact table.**
7. **Measures instead of calculated columns**, where possible.
8. **Keep "Both" out of the model.**
9. **About eight visuals on a page**, not thirty.
10. **`DIVIDE`** for divisions that can hit zero, not `IFERROR` around everything. IFERROR hides real mistakes as well.

### An example
```dax-measure
Slow =
SUMX (
    FILTER ( Sales, RELATED ( Products[Category] ) = "Drinks" ),
    Sales[Qty] * RELATED ( Products[Price] )
)
```

```dax-measure
Quick = CALCULATE ( [Total Sales], Products[Category] = "Drinks" )
```

@art compare
{"left":{"title":"Slow","sub":"Goes through all the orders","points":["Looks up the category for each order","Then the price, again for each order","The work grows with every order"]},"right":{"title":"Quick","sub":"Filters the small table first","points":["Two of four products stay","Their orders are found at once","Adds up one column"]}}
Both give 2,400. With 12 rows it doesn't matter, with 12 million it does.
@end

## A clean measure, from top to bottom
```dax-measure
Growth % =
// Compared with the same days last year. Blank if there is no last year.
VAR Now    = [Total Sales]
VAR Before = [Sales LY]
RETURN
    IF ( NOT ISBLANK ( Before ), DIVIDE ( Now - Before, Before ) )
```

A clear name, a comment with the *why*, variables, safe division. The website **daxformatter.com** puts any formula into this shape, free of charge.

::: mistake
Copying a formula of forty lines from the internet, or from an AI, and being happy because a number appears. Test it with a case you've worked out by hand. An AI doesn't know your model, and a wrong number looks just as convincing as a right one.
:::

### A "stupid" question: the number's wrong! Who's to blame, me or Power BI?
Usually neither. The number answers another question than you thought. Put the measure into a simple table with one row per thing, and look *where* it starts to be different.

## Check yourself
::: ask Performance analyzer shows 5 seconds under "Visual display". Will better DAX help?
No. The query is quick, but the drawing is slow. Show fewer rows or points.
:::
::: ask Why is a column with exact times so expensive?
Power BI stores each different value once. Product names are few, but nearly every time is different.
:::
::: try Take your slowest report and write down the time of each visual. Then delete what nobody looks at. How much is left?
Often half. The quickest measure is the one that isn't there.
:::

::: remember
Make it small, work it out by hand, name the filters. Quick comes from the model, not from tricks.
:::
