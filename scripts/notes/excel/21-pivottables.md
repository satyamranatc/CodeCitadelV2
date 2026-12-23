# PivotTables: The Best Thing in Excel
part: Analysis
> Sixty rows become one small table, without a single formula. Turn it, and it answers the next question.
---
Diwali cleaning. All the clothes lie in one heap. First you sort them by person. Then you think again: by season! The clothes stay the same, only the piles are new. If that took one click, you'd have a PivotTable.

## No formulas today
With SUMIFS you built a report with branches and categories. It took a while. Now you make the same one with four clicks. And when your boss says "and by month?", you need only one more.

A **PivotTable** is a machine for summaries. You say what goes on the side, what goes on top and what should be added up. It does the rest.

@art piles
{"items":[["Drinks","9,060",["Tea","Coffee"]],["Grocery","18,945",["Atta","Rice","Dal"]],["Home","5,520",["Soap","Detergent","Toothpaste"]]]}
You know the paper piles already. A PivotTable makes piles, adds them up and writes the result down. Sixty rows or six lakh rows, it doesn't matter.
@end

::: class
Turn your phone from upright to sideways. The photo is the same, only the view is new. To pivot means to turn. The data stays, you look at it from another side.
:::

## Make one
Your data needs the boring shape: one header row, no empty rows, no merged cells. Best as a table, named Sales.

1. Click into the data.
2. **Insert**, **PivotTable**.
3. Check, and OK.

@art shot
{"shot":"create-pivot","alt":"The Create PivotTable box. The table Sales is chosen and New Worksheet is selected.","marks":[[813,341,"What to summarise. Our table called Sales."],[602,438,"Where it should stand. A new sheet keeps things clean."],[674,582,"OK."]]}
The word Sales instead of an address: that is the reward for naming your table.
@end

## Four empty boxes
Now you see an empty place on the left and a list of your columns on the right. Below or beside it are four boxes.

@art shot
{"shot":"pivot-empty","alt":"An empty PivotTable. On the right are the fields Date, Area, Item, Category, Quantity, Price, Amount and the boxes Filters, Rows, Columns and Values.","marks":[[732,409,"The fields. These are your headings."],[1219,459,"Rows: what should stand down the side."],[1219,553,"Columns: what should stand across the top."],[1219,646,"Values: what should be added up or counted."],[1219,366,"Filters: to look at only a part."]]}
Pull a field into a box, or tick it. Excel puts words into Rows and numbers into Values.
@end

## Question 1: how much did each branch sell?
Say it in words first: "**Amount** for each **Area**". The word after *each* goes into Rows. What you add up goes into Values.

@art shot
{"shot":"pivot-area","alt":"Area and Amount are ticked. The table shows Palasia 6320, Rajwada 10585, Vijay Nagar 16620 and Grand Total 33525.","marks":[[756,449,"Tick Area. It goes into Rows."],[756,651,"Tick Amount. It goes into Values as Sum of Amount."],[325,348,"The answer, with the total below."]]}
Two ticks. The numbers are the same as with SUMIFS, to the rupee.
@end

## Question 2: and by category?
"Amount for each Area, **and across for each Category**." Pull Category into Columns.

@art shot
{"shot":"pivot-two-ways","alt":"The table now has the columns Drinks, Grocery and Home, with totals on the right and below.","marks":[[1209,553,"Category is now in Columns."],[228,373,"Every crossing is one answer: drinks in Rajwada, 4560."],[478,449,"Totals in both directions."]]}
Look at Vijay Nagar: 11,490 of its 16,620 come from groceries. In Rajwada, drinks are ahead. So the branches are not alike.
@end

That's what a PivotTable is really for. You didn't know this question before. You saw it, because playing costs nothing.

## Turn it
Pull Area out and Item in. Pull Category from Columns to Rows, *below* Area. Now each branch opens up into its categories. Nothing can break. The list with your sixty sales isn't touched.

## Not only sums
Click on the small arrow at *Sum of Amount*, then **Value Field Settings** (or right-click a number, **Summarise Values By**).

@art family
{"items":[["Sum","How much altogether?","The usual one","33,525"],["Count","How many rows?","How many sales","60"],["Average","How big is one?","A typical sale","558.75"],["Max","What was the biggest?","The record","1,920"],["% of total","What share?","Show Values As","49.6%"]]}
You can pull Amount into Values twice: once as a sum, once as a percent of the total.
@end

::: mistake
"Count of Amount" appears although you want a sum. Then your column has text or empty cells in it, and Excel thinks it can only count. Repair the data first, as in the chapter on cleaning. Then set it to Sum.
:::

## Dates into months
Put Date into Rows. Desktop Excel makes months of it, often by itself. If not, right-click a date, choose **Group**, then Months and Years. Always both, or January 2025 and January 2026 land in one pot.

If grouping isn't offered, there's a text among your dates, or your version can't do it. The sure way in every version is a helper column in the list: `=TEXT([@Date],"yyyy-mm")`. It gives 2026-01, and that sorts correctly by itself.

## Look inside a number
Drinks in Rajwada: 4,560. Which sales are those? In desktop Excel, **double-click** the number. A new sheet opens with exactly these rows. It's the best answer to the question "are you sure about that?".

## Refresh
Now the most important sentence of the chapter. **A PivotTable does not change by itself when the data changes.** It's a photo of the moment.

Right-click it and choose **Refresh**. Or on the Data tab, **Refresh All**, which does it for every PivotTable in the file.

::: mistake
Changing the data, forgetting to refresh, and sending the old numbers to your boss. Make it a habit: Refresh All is the last click before every report. And if the source is a range and not a table, new rows aren't even included after a refresh.
:::

## PivotTable or SUMIFS?
@art compare
{"left":{"title":"PivotTable","sub":"For exploring","points":["Fast, no formulas","You turn it as you like","Needs a refresh"]},"right":{"title":"SUMIFS","sub":"For fixed reports","points":["Always up to date","Every cell where you want it","More work at the beginning"]}}
First you search with a PivotTable. When the report is fixed and comes every week, SUMIFS can fill the form.
@end

## Practice
::: ask "How many sales did each item have?" What goes where?
Item into Rows. Item once more, or any column that is always filled, into Values, and set it to Count.
:::
::: ask You corrected a sale in the list. The PivotTable shows the old number. Why?
It must be refreshed. Right-click, Refresh.
:::
::: ask Interview: what is a PivotTable, and when do you use it?
A tool that summarises a long list by groups without formulas. You put fields into rows, columns, values and filters. You use it to explore data quickly and to build reports by group, such as sales by region and month.
:::
::: ask Interview: why does a PivotTable show Count instead of Sum?
Because the value column contains text or blank cells. Clean the column and change the setting to Sum.
:::
::: ask Interview: how do you make sure new rows are included?
Build the PivotTable on an Excel table, not on a fixed range, and refresh it.
:::
::: try Find the item that brings the most money, and the item with the most sales. Is it the same one?
Item in Rows, Amount in Values as Sum, and Item in Values as Count. Atta wins both: 12,720 rupees and 12 sales. But the second place differs. Tea has 10 sales and brings 3,840. Coffee brings 5,220 with only 6 sales.
:::

### A "stupid" question: am I breaking my data if I drag things around?
No, never. The PivotTable is a mirror. Drag, throw out, turn it round. Your sheet behind it doesn't even notice.

::: remember
Say the question as "**what** for each **which**". Which goes into Rows, what goes into Values. Then **Refresh**, always.
:::
