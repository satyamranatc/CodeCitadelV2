# Sorting and Filtering
part: Lists and lookups
> Sixty sales on one page. Put them in order, show only what you need, and lose nothing on the way.
---
## Meet the shop
From here on, you work for a small shop with three branches in Indore: Palasia, Rajwada and Vijay Nagar. The sheet is called `Sales`, and it has sixty rows, one for each sale from January to June.

@art shot
{"shot":"raw-list","alt":"The sales list with Date, Area, Item, Category, Quantity, Price and Amount. Each row is one sale."}
One row is one sale. One column is one kind of fact. This boring shape is the best shape there is.
@end

Sixty rows are too many for your eyes and very few for Excel. The same clicks work with sixty thousand.

## Sort: put them in order
What was the biggest sale? Click on **any cell in the Amount column**. One cell is enough. Then open the **Data** tab.

@art shot
{"shot":"sorted-down","alt":"The Data tab. The list is sorted by Amount from 1920 down.","marks":[[295,112,"Sort Descending: big to small, Z to A, newest to oldest."],[128,112,"Sort Ascending: small to big, A to Z, oldest to newest."],[757,277,"The biggest sale is now at the top: 1920 for atta in Vijay Nagar."]]}
The whole row moves together. The date, the area and the item travel with their amount.
@end

::: mistake
Selecting only the Amount column and sorting it. Excel then asks whether it should "expand the selection". If you say no, the amounts move and everything else stays. Now every amount belongs to the wrong sale, and nobody can put it right again except **Ctrl Z**. Select one cell, not the column.
:::

## Sort by two things
All branches together, and inside each branch the biggest sale first? That's a sort with two levels. On the Data tab choose **Custom Sort**.

@art shot
{"shot":"custom-sort","alt":"The Customised Sort box with one line: sort by Date, on Cell Values, ascending.","marks":[[377,435,"Choose the column. For our question it is Area."],[948,435,"Choose the order, here A to Z."],[241,333,"Add puts in a second line. There choose Amount and Descending."],[858,554,"OK starts the sorting."]]}
The first line is the most important one. The second one only decides when two rows are equal in the first.
@end

::: class
A school photo: first by class, and inside each class by height. If you do it the other way round, the tallest children of all classes stand together, and no class can be found.
:::

## Filter: hide what you don't need
Sorting moves the rows. **Filtering** hides some of them. Click into the list, and on the Data tab choose **Filter**. Each heading gets a small arrow.

@art shot
{"shot":"filter-list","alt":"The list behind the arrow of Area, with ticks for Select All, Palasia, Rajwada and Vijay Nagar.","marks":[[258,240,"The arrow in the heading opens this list."],[445,497,"First take the tick away from Select All. Now nothing is chosen."],[403,533,"Then tick only what you want to see."],[433,762,"Apply."]]}
Ticked rows stay on the page. All others are hidden, not deleted.
@end

@art shot
{"shot":"filtered-11","alt":"Only the eleven sales of Palasia are left. The row numbers jump from 7 to 13 to 27.","marks":[[16,424,"The row numbers jump: 7, 13, 27. The rows in between are hidden."],[367,807,"At the bottom Excel counts for you: 11 of 60 records found."]]}
The rows are still there. Take the filter off, and all sixty are back.
@end

## Filter by a condition
Behind the arrow there's more than ticks.

- **Number Filters** for Amount: greater than 1000, between 200 and 500, the top ten.
- **Text Filters** for Item: contains, begins with.
- **Date Filters** for Date: this month, last week, between two days.

Two filters at once work like AND. Area = Rajwada and Item = Tea shows only the tea sales in Rajwada.

To take everything off, choose **Clear** in the same place on the Data tab.

::: mistake
Forgetting that a filter is on. You print the list, or you count it by eye, and 49 sales are missing. Three signs give it away: row numbers that jump, a funnel in a heading, and the count at the bottom.
:::

## Adding only what you see
SUM doesn't care about filters. It adds hidden rows too. `SUBTOTAL` adds only what's left after filtering:

```excel Sales
=SUBTOTAL(9,G2:G61)
>> 33525
```

`9` means "sum". With `1` you get the average, with `2` the count. Without a filter it's the same as SUM: 33,525. Filter to Palasia, and it changes to 6,320 while you watch.

## The way back
After five sorts, how do you get the first order back? Here it's easy: sort by Date. If your list has no date and no number, add a column with 1, 2, 3 *before* you sort for the first time. It's a rope to find the way home.

## Practice
::: ask You want to see the three biggest tea sales. What do you do first, and what then?
Filter Item to Tea, then sort Amount in descending order. The first three rows are the answer.
:::
::: ask After a filter, your SUM at the bottom hasn't changed. Why?
SUM adds hidden rows too. Use SUBTOTAL with 9, or a table with a total row.
:::
::: ask Interview: what is the difference between sorting and filtering?
Sorting changes the order of all rows and hides nothing. Filtering leaves the order as it is and hides the rows that don't fit.
:::
::: ask Interview: why use SUBTOTAL instead of SUM?
SUBTOTAL works only on the rows that are visible after a filter. It also ignores other SUBTOTAL results in its range, so nothing is counted twice.
:::
::: try Find all sales of 1000 rupees or more. How many are there?
Arrow at Amount, Number Filters, Greater than or equal to, 1000. The bottom line says 8 of 60.
:::

### A "stupid" question: does filtering delete the other rows?
No, it only pulls a curtain. Look at the row numbers on the left: they jump, and they're blue. Take the filter away, and they're all back.

::: remember
One cell, then sort. A filter **hides**, it never deletes. If row numbers jump, a filter is on.
:::
