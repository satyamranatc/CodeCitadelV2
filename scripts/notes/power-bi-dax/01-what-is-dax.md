# What Is DAX?
> The formula language of Power BI in plain words, how it differs from Excel, your first measure, and the tiny tea shop you will work with in every chapter.
---
## A question your chart can't answer yet
You drag *Amount* onto a chart, and Power BI adds it up. Easy. Then your boss asks:

- How much of it is profit?
- Is that better than last year?
- Which product brings in 30% of everything?

None of these numbers is a column in your data. You must *calculate* them. The language for that is **DAX** (Data Analysis Expressions).

::: class
Your data is a kitchen full of vegetables. Dragging a column onto a chart is eating a raw carrot. DAX is cooking: from the same vegetables you make something that wasn't there before.
:::

## Your first measure
In Power BI Desktop, right-click the table *Sales*, choose **New measure**, and type:

```dax-measure
Total Sales = SUM ( Sales[Amount] )
```

@art tokens
{"unit":"part","lines":[{"name":"Read it like a sentence","items":[["Total Sales","the name you choose"],["=","is"],["SUM","add up"],["Sales","in this table"],["[Amount]","this column"]]}]}
Table first, then the column in square brackets. You'll write this pattern a thousand times.
@end

Put it on a card, and you see **4,000**. Put it next to *Category*, and the *same* formula gives three numbers:

@art matrix
{"title":"Sales by category","head":["Category","Total Sales"],"rows":[["Drinks","2,400"],["Snacks","1,600"]],"total":["Total","4,000"]}
You wrote one formula. The visual asked it three times, each time about something else.
@end

That's the big idea of DAX. A measure isn't a number. It's a **question that is answered again for every cell**.

## DAX isn't Excel
The functions look familiar: SUM, IF, MAX. But the thinking is different.

| | Excel | DAX |
|---|---|---|
| You point to | a cell: `B2` | a whole column: `Sales[Amount]` |
| You write | a formula in each row | one formula for all |
| It depends on | where the formula stands | what the visual is filtered to |
| `A1` | works | doesn't exist |

@art compare
{"left":{"title":"Excel","sub":"A formula in a cell","points":["=B2*C2, then drag it down","New month? Drag again","A hundred cells, a hundred formulas"]},"right":{"title":"DAX","sub":"A formula with a name","points":["Write it once","New month? Nothing to do","Use it in any chart you like"]}}
In Excel you think in cells. In DAX you think in columns and filters.
@end

## The tea shop
All chapters use the same tiny data: a tea shop with four products, three branches and **twelve orders**. So you can check every result by hand. Do it now and then! It's how the topic really sinks in.

@art rows
{"show":["Product","City"],"say":"All 12 orders"}
Six orders from January to March 2025, and six from the same months of 2026.
@end

### Build it yourself in five minutes
In Power BI Desktop, go to **Modeling**, then **New table**. Paste each block on its own:

```dax-table
Products =
DATATABLE (
    "ProductID", INTEGER, "Product", STRING, "Category", STRING, "Price", INTEGER, "Cost", INTEGER,
    {
        { 1, "Masala Chai", "Drinks", 20, 8 },
        { 2, "Cold Coffee", "Drinks", 60, 25 },
        { 3, "Samosa", "Snacks", 15, 6 },
        { 4, "Sandwich", "Snacks", 50, 22 }
    }
)
```

```dax-table
Shops =
DATATABLE (
    "ShopID", INTEGER, "Shop", STRING, "City", STRING,
    {
        { 1, "Vijay Nagar", "Indore" },
        { 2, "Palasia", "Indore" },
        { 3, "MP Nagar", "Bhopal" }
    }
)
```

```dax-table
Sales =
DATATABLE (
    "Date", DATETIME, "ProductID", INTEGER, "ShopID", INTEGER, "Qty", INTEGER, "Amount", INTEGER,
    {
        { "2025-01-05", 1, 1, 10, 200 },
        { "2025-01-20", 3, 3, 20, 300 },
        { "2025-02-08", 2, 1, 5, 300 },
        { "2025-02-21", 4, 2, 4, 200 },
        { "2025-03-03", 1, 3, 15, 300 },
        { "2025-03-18", 4, 1, 6, 300 },
        { "2026-01-06", 1, 2, 20, 400 },
        { "2026-01-22", 2, 3, 5, 300 },
        { "2026-02-10", 3, 1, 20, 300 },
        { "2026-02-25", 4, 1, 10, 500 },
        { "2026-03-07", 2, 2, 10, 600 },
        { "2026-03-19", 1, 1, 15, 300 }
    }
)
```

The next chapter connects them.

::: ask Power BI Desktop runs only on Windows. What if I have a Mac?
You can practise on **dax.do**, a free website by the people of SQLBI. It runs real DAX in the browser, with its own sample data. Or use Power BI in the browser, or a Windows computer at your institute.
:::

## Writing it so that people can read it
Three habits from day one:

1. **Columns with their table:** `Sales[Amount]`.
2. **Measures without one:** `[Total Sales]`. So everyone sees at a glance which is which.
3. **A new line for each thought.** Shift+Enter makes a new line in the formula bar.

::: mistake
Writing `SUM ( Amount )` or `SUM ( [Total Sales] )`. SUM wants a *column*, with its table. A measure is already added up, so you use it as it is: `[Total Sales]`.
:::

### A "stupid" question: I can drag and drop. Why should I write formulas?
Dragging answers "how much?". Your boss asks "how much *compared with*...?". That little word is where DAX begins.

## Check yourself
::: ask Why does one measure show different numbers in different rows of a table?
Because it's calculated again for each cell, and each time only with the rows that belong to that cell.
:::
::: ask What is wrong with `=A1+B1` in DAX?
There are no cell addresses. DAX knows tables and columns, for example `Sales[Qty]`.
:::
::: try Create a measure for the number of pieces sold. What should the card show?
`Total Qty = SUM ( Sales[Qty] )`. Add the twelve numbers by hand: 140.
:::

::: remember
A measure is a question with a name. The visual asks it again for every cell.
:::
