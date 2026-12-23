# Shortcuts, Common Mistakes and Interview Questions
part: Finish
> One page for the wall, the ten mistakes that cost people their evening, and the questions you will be asked.
---
Watch somebody at the ticket counter who's been doing it for twenty years. She hardly looks at the keys. She doesn't know *more* than you. Her fingers do. That's what the first part of this page is for.

## Shortcuts worth learning
Don't learn all of them. Take three this week, and three next week.

| You want | Windows | Mac |
|---|---|---|
| Undo | Ctrl Z | Cmd Z |
| Save | Ctrl S | Cmd S |
| Change the cell | F2 | Ctrl U |
| End of the data | Ctrl arrow | Cmd arrow |
| Select to the end | Ctrl Shift arrow | Cmd Shift arrow |
| Sum | Alt = | Cmd Shift T |
| Make a table | Ctrl T | Cmd T |
| Filter on or off | Ctrl Shift L | Cmd Shift F |
| Set the $ | F4 | Cmd T, inside a formula |
| Format window | Ctrl 1 | Cmd 1 |
| Today's date | Ctrl ; | Ctrl ; |
| Flash Fill | Ctrl E | Ctrl E |
| New line in a cell | Alt Enter | Option Enter |
| Find, replace | Ctrl F, Ctrl H | Cmd F, Ctrl H |
| Fill down | Ctrl D | Cmd D |
| Show formulas | Ctrl ` | Ctrl ` |

In the browser, some keys belong to the browser. Ctrl T may open a new tab there. Then use the button.

## Which function for which question?
| The question | The function |
|---|---|
| How much altogether? | `SUM` |
| How much, but only for... | `SUMIFS` |
| How many? | `COUNT`, `COUNTA`, `COUNTIFS` |
| What is typical? | `AVERAGE` and `MEDIAN` |
| Yes or no, this or that? | `IF`, `IFS`, `AND`, `OR` |
| What belongs to this name? | `XLOOKUP`, or `VLOOKUP` with FALSE |
| Only these rows? | `FILTER`, or the filter button |
| Each one only once? | `UNIQUE`, or Remove Duplicates |
| Clean the text? | `TRIM`, `PROPER`, `SUBSTITUTE` |
| Cut a piece out? | `LEFT`, `MID`, `RIGHT`, `FIND` |
| How many days? | minus, `NETWORKDAYS`, `DATEDIF` |
| Hide "not found"? | `IFNA` |
| Everything by groups? | PivotTable |

## Reading the errors
@art family
{"items":[["#N/A","Not found","Spaces? Spelling?","XLOOKUP, VLOOKUP, MATCH"],["#VALUE!","A word where a number should be","240 rs","Plus, minus, times"],["#REF!","The cell is gone","Somebody deleted it","Ctrl Z"],["#DIV/0!","Divided by nothing","An empty cell","Averages, shares"],["#NAME?","Unknown word","A spelling mistake, or an old Excel","XLOOKUP in 2016"],["#SPILL!","No room for the answer","Clear the cells","FILTER, UNIQUE"]]}
An error is not an insult. It is Excel telling you exactly where it hurts.
@end

## Ten mistakes that cost people their evening
1. **Typing numbers with words**: `500 rs`. Then nothing adds up.
2. **Numbers inside formulas**: `=B2*0.18`. Next year the rate changes, and you search for hours. Put it in its own cell.
3. **Sorting only one column.** The rows are torn apart.
4. **VLOOKUP without FALSE.** Wrong prices, and no warning.
5. **Forgetting the $** before pulling down.
6. **Forgetting to refresh** the PivotTable.
7. **A filter that is still on** when you print or count.
8. **Merged cells and empty rows** inside the data.
9. **No copy of the raw data.**
10. **Never checking the total in a second way.**

::: class
A good carpenter measures twice and cuts once. A good analyst adds twice and sends once: once with a formula, and once with the status bar.
:::

## Is Excel enough?
For a great many jobs, yes. Here's where it ends, and what comes next:

@art flow
{"items":[["Excel","Up to about a million rows, reports, quick answers"],["SQL","When the data lives in a database"],["Power BI","When many people should see it every day"],["Python with pandas","When it gets big, or has to run by itself"]],"plain":true}
What you have learned is not lost. Filter, group, join and summarise have the same meaning everywhere.
@end

On this site you can go on with [SQL](/notes/sql), [Power BI's formulas](/notes/power-bi-dax) and [pandas](/notes/pandas).

### A "stupid" question: can I write "Excel" on my CV now?
If you can take a messy file, clean it, and find an answer in it with a PivotTable, yes. Write down exactly *that*. "Advanced Excel" everybody writes.

## Interview questions: the basics
::: ask What is the difference between a formula and a function?
A formula is anything that starts with =, such as =A1+B1. A function is a ready-made calculation with a name, such as SUM, and it's used inside a formula.
:::
::: ask What is the difference between COUNT, COUNTA, COUNTBLANK and COUNTIFS?
COUNT counts numbers, COUNTA everything that isn't empty, COUNTBLANK the empty cells, and COUNTIFS the rows that meet all conditions.
:::
::: ask Explain relative and absolute references with an example.
=B2*C2 changes to =B3*C3 when copied down. In =B2*$H$1, B2 changes and $H$1 stays, which is what you want for a tax rate in one cell.
:::
::: ask How do you remove duplicates, and what do you do before?
Data, Remove Duplicates. Before that, keep a copy, clean spaces and spellings, decide which columns make a row unique, and mark the duplicates with conditional formatting to look at them.
:::

## Interview questions: the middle
::: ask A VLOOKUP returns #N/A, although you can see the value. What do you check?
Extra spaces, numbers stored as text on one side, a range that isn't locked, a search column that isn't the first one of the range, and whether the last argument is FALSE.
:::
::: ask How do you compare two lists and find what is missing in the second?
With COUNTIF: =COUNTIF(second list, A2) gives 0 for missing values. Or XLOOKUP with "missing" as the text for not found. Then filter.
:::
::: ask How do you find the second highest salary?
=LARGE(B2:B100,2). If the highest one appears twice, and you want the second different value: =LARGE(UNIQUE(B2:B100),2) in new versions.
:::
::: ask When do you use a PivotTable, and when SUMIFS?
A PivotTable for quick exploring and for reports that change their shape. SUMIFS for a fixed layout that must always be up to date without a refresh.
:::
::: ask A workbook has become very slow. What do you do?
Look for whole-column references in many formulas, thousands of lookups, old conditional formatting rules, and functions that recalculate all the time, such as OFFSET, INDIRECT and TODAY. Replace finished formulas by values, and move heavy cleaning to Power Query.
:::

## Interview questions: the analyst
::: ask Sales fell by 20% last month. How do you find out why?
First check whether it's real: complete data, the same number of days, no filter. Then split it: by region, product, customer, price and quantity. Find the group that lost the most, look for what changed there, and name what the data can't show.
:::
::: ask How do you make sure that your report is right?
I compare row counts and totals with the source, calculate one number in a second way, test the edges such as empty and zero, and look at the biggest and smallest values.
:::
::: ask How do you explain a result to someone who doesn't like numbers?
Answer first, one chart, one comparison from everyday life, and what they should do now. The details come only if they ask.
:::

## A plan for the next four weeks
1. **Week 1:** your own expenses, typed every day, with a total and a chart.
2. **Week 2:** the practice file. All SUMIFS and lookups without looking at the notes.
3. **Week 3:** the big project, from the raw file to the dashboard, on your own.
4. **Week 4:** find a data set that interests you, ask one question, and tell a friend the answer in two minutes.

::: try The last one. Open an empty workbook and write down everything you still remember, as a list. Then make it a table, add a column "Sure" with Yes or No, and filter for No.
The rows that are left are your plan for tomorrow.
:::

::: remember
Boring data, clear question, two checks, one message. You started with "what is a cell?". Look how far you've come.
:::
