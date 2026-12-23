# Filter Context
> The heart of DAX: why one formula gives a hundred different answers, where the filters come from, and how to read any number in any visual.
---
Four people look at the same mango tree. One through the kitchen window, one from the roof, one from the gate, one through the keyhole. All tell the truth, and all count different mangoes. A measure is the tree. The visual is the window.

## The same formula, four answers
```dax-measure
Total Sales = SUM ( Sales[Amount] )
```

@art matrix
{"title":"Sales by city and category","head":["City","Drinks","Snacks","Total"],"rows":[["Bhopal","600","300","900"],["Indore","1,800","1,300","3,100"]],"total":["Total","2,400","1,600","4,000"],"hot":[[1,1]]}
Nine numbers, one formula. Let's follow the yellow one.
@end

Where does 1,800 come from? Before DAX calculates a cell, it looks around: *Where am I?* In the row Indore, in the column Drinks. So it throws out all the other orders first, and only then adds up.

@art rows
{"filters":[["City","Indore"],["Category","Drinks"]],"show":["City","Category"]}
First filter, then calculate. Always in this order.
@end

These filters together are called the **filter context**. If you understand this one idea, you understand most of DAX.

::: class
A librarian is asked: "How many books do we have?" She answers "8,000". Then somebody in the children's corner, at the shelf with animal books, asks the very same question. Now she says "40". Same question, but it was asked in another place.
:::

## Where do the filters come from?
@art hub
{"middle":"Filters","items":[["Rows","of the visual"],["Columns","of the visual"],["Slicers","on the page"],["CALCULATE","in your DAX"],["Filters pane","on the right"],["Clicks","on other charts"]]}
Five come from the report. CALCULATE comes from you, and it's the next chapter.
@end

All of them work together with **and**. A slicer for 2026 makes every cell smaller:

@art matrix
{"title":"The same table with a slicer","slicer":[["Year","2026"]],"head":["City","Drinks","Snacks","Total"],"rows":[["Bhopal","300","","300"],["Indore","1,300","800","2,100"]],"total":["Total","1,600","800","2,400"],"hot":[[0,2]]}
Bhopal sold no snacks in 2026. No rows, no number: the cell stays blank.
@end

## Read the total row
What filters does the cell in the bottom right corner have? None from the rows, none from the columns. So it sees *more* orders, not the sum of the cells above.

| Cell | Filters | Orders it sees |
|---|---|---|
| Indore, Drinks | City, Category | 5 |
| Indore, Total | City | 9 |
| Total, Drinks | Category | 7 |
| Total, Total | none | 12 |

For SUM it makes no difference. For averages, counts and percentages it does. When someone says "your total is wrong", this table is the answer.

## Filters travel through the model
The filter is on `Shops[City]`, but we add up `Sales[Amount]`. How does it get there? Down the line, as in chapter 2:

@art star
{"hot":"Shops"}
The filter falls on Shops, two shops are left, and only their orders stay in Sales.
@end

So there are three steps for each cell:

@art flow
{"items":[["1. Collect the filters","City = Indore, Category = Drinks"],["2. Filter the model","Shops and Products get smaller, and then Sales"],["3. Calculate","SUM over the rows that are left: 1,800"]]}
Say these three steps aloud for a cell. It's the best DAX exercise there is.
@end

## Filter context and row context
Two words that sound alike, and mean quite different things:

@art compare
{"left":{"title":"Row context","sub":"A finger on one line","points":["I can read the columns of this row","Comes from a column or an X function","Doesn't filter anything"]},"right":{"title":"Filter context","sub":"A sieve over the whole model","points":["Decides which rows are there at all","Comes from the visual and the slicers","Runs down the lines to other tables"]}}
The finger reads. The sieve throws out.
@end

::: mistake
Believing that a calculated column feels the filters of the row it's in. In `Products`, the column `= SUM ( Sales[Amount] )` gives 4,000 on every line. There's a finger, but no sieve. Chapter 10 turns one into the other.
:::

## How to find out why a number is strange
1. Click the visual and look at the **Filters pane**. Is there one you forgot?
2. Look at the **slicers**, also on other pages. They may be synced.
3. Put the fields of the row and column into a simple **table**, together with the measure.
4. Right-click the visual and choose **Show as a table**.

Most "wrong" measures are right. They're only answering another question than you think.

### A "stupid" question: why does the same formula show different numbers?
Because the formula stays, and the window changes. In the row "Indore" it only sees Indore. If a number surprises you, ask first: *through which window am I looking?*

## Check yourself
::: ask What is the filter context of a card without slicers?
Empty. No filter at all, so the measure sees every row: 4,000.
:::
::: ask Product "Samosa" in the rows, slicer on city "Indore". Which orders are left, and what is the sum?
Only the one of 10 February 2026: 300. The other samosas went to Bhopal.
:::
::: try Take any report, point at a number and name all its filters, without looking anything up.
If you can do that for ten numbers in a row, the next chapter will be easy.
:::

::: remember
First filter, then calculate, for each cell anew. Every number is the answer to a question *plus* its filters.
:::
