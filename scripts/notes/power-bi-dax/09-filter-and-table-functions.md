# FILTER and Other Table Functions
> Functions that give back a table instead of a number: FILTER, VALUES, TOPN, ADDCOLUMNS, and how to look inside them with DAX query view.
---
## Conditions that need thinking
"How much do we earn with products that sell more than 1,000?" In chapter 7, this was refused:

```dax-measure
Wrong = CALCULATE ( [Total Sales], [Total Sales] > 1000 )
```

Which thousand is meant? Of a product? Of a shop? Of a day? You have to say **what to go through one by one**. FILTER does that:

```dax-measure
Star Product Sales =
CALCULATE (
    [Total Sales],
    FILTER ( VALUES ( Products[Product] ), [Total Sales] > 1000 )
)
```

@art pipe
{"items":[{"step":"VALUES","say":"all the products you can see","things":["Masala Chai 1,200","Cold Coffee 1,200","Samosa 600","Sandwich 1,000"]},{"step":"FILTER","say":"each one: above 1,000?","things":["Masala Chai 1,200","Cold Coffee 1,200","x Samosa 600","x Sandwich 1,000"]},{"step":"CALCULATE","say":"with the ones that are left","things":["2,400"]}]}
FILTER walks through a table and keeps the rows that pass. Like a guard at the door.
@end

@art tokens
{"unit":"part","lines":[{"name":"FILTER","items":[["FILTER","keep the rows"],["VALUES(…)","of this table"],["> 1000","that pass this test"]]}]}
It gives back a table, not a number. So it always stands inside another function.
@end

## Don't use it when you don't need it
Both of these give 1,500:

```dax-measure
Big Order Sales = CALCULATE ( [Total Sales], Sales[Amount] >= 400 )
```

```dax-measure
Slow Big Orders = CALCULATE ( [Total Sales], FILTER ( Sales, Sales[Amount] >= 400 ) )
```

The first one filters *one column*. The second one drags the *whole table* with all its columns through the door. With 12 rows you won't notice. With 12 million, you will.

| The test looks at | Use |
|---|---|
| one column and a fixed value | a simple condition |
| a measure | `FILTER ( VALUES ( column ), ... )` |
| two columns of one table | a simple condition with `&&` or `\|\|` |

::: class
You're looking for all red cars in a car park. You can stand at the gate and look only at the colours. Or you can have each car taken apart first. Both ways give the same list.
:::

## Functions that make a table
| Function | Gives you |
|---|---|
| `VALUES ( column )` | the different values that are visible now |
| `DISTINCT ( column )` | the same, without the extra blank row |
| `ALL ( table )` | all rows, whatever is filtered |
| `FILTER ( table, test )` | the rows that pass |
| `TOPN ( 3, table, [Measure] )` | the best three |
| `ADDCOLUMNS ( table, "Name", ... )` | the table with a new column |
| `SELECTCOLUMNS` | only the columns you name |
| `SUMMARIZE ( table, columns )` | the groups that really occur |
| `UNION`, `INTERSECT`, `EXCEPT` | two lists together, in both, only in the first |

You can count a table, walk through it, or filter with it:

```dax-measure
Star Products = COUNTROWS ( FILTER ( VALUES ( Products[Product] ), [Total Sales] > 1000 ) )
```

That's 2. And the best two products together bring in 2,400:

```dax-measure
Top 2 Sales = CALCULATE ( [Total Sales], TOPN ( 2, ALL ( Products ), [Total Sales] ) )
```

## Look inside: DAX query view
A measure can't show you a table. But Power BI Desktop has a window where you can ask for one: **DAX query view**, the icon on the left. Write `EVALUATE`, and a table after it:

```dax-query
EVALUATE
ADDCOLUMNS (
    VALUES ( Products[Product] ),
    "Sales", [Total Sales],
    "Pieces", [Total Qty]
)
ORDER BY [Sales] DESC
```

| Product | Sales | Pieces |
|---|---|---|
| Masala Chai | 1,200 | 60 |
| Cold Coffee | 1,200 | 20 |
| Sandwich | 1,000 | 20 |
| Samosa | 600 | 40 |

That's the best place to learn. Build your table there piece by piece, look at it, and only then put it into the measure.

### What the visuals write themselves
Behind every visual there's such a query. The workhorse is `SUMMARIZECOLUMNS`:

```dax-query
EVALUATE
SUMMARIZECOLUMNS (
    Shops[City],
    Products[Category],
    "Total Sales", [Total Sales]
)
```

It gives all the pairs of city and category that have sales: four rows. You can see the query of any visual with the **Performance analyzer**, on the *Optimize* or *View* tab.

## SELECTEDVALUE: what did they choose?
When exactly *one* value is visible, it gives you that value. Otherwise your replacement:

```dax-measure
Report Title = "Sales in " & SELECTEDVALUE ( Shops[City], "all cities" )
```

@art matrix
{"title":"A title that follows the slicer","head":["Slicer","Report Title"],"rows":[["nothing chosen","Sales in all cities"],["Bhopal","Sales in Bhopal"],["both cities","Sales in all cities"]]}
Put it into the title of a visual: Format, Title, then the fx button.
@end

::: mistake
Putting a table function alone into a measure: `Products = VALUES ( Products[Product] )`. A measure needs a single value. Power BI complains about "a table of multiple values", as soon as there's more than one. Count it, join it with CONCATENATEX, or take SELECTEDVALUE.
:::

### A "stupid" question: FILTER gives a table. Where is it? I don't see one!
It exists only for a moment, in the head of the engine, like a sum on a slip of paper that you throw away. In DAX query view you can make it stand still and look at it.

## Check yourself
::: ask What does FILTER give back?
A table with the rows that passed the test. Never a number.
:::
::: ask `VALUES ( Shops[City] )` in the row Indore: how many values?
One, Indore. VALUES listens to the filters. `ALL ( Shops[City] )` would give both.
:::
::: try How many shops sold for at least 1,000?
`COUNTROWS ( FILTER ( VALUES ( Shops[Shop] ), [Total Sales] >= 1000 ) )`. Vijay Nagar with 1,900 and Palasia with 1,200: two.
:::

::: remember
A simple condition if it's enough. FILTER with VALUES when a measure is in the test. And look at your tables in the query view.
:::
