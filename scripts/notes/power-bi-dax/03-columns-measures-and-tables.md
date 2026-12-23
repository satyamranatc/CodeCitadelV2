# Columns, Measures and Tables
> The three places where you can write DAX, what each is for, and the one question that tells you which to take.
---
## Three buttons, three meanings
On the ribbon you find **New measure**, **New column** and **New table**. All three take DAX. Beginners often press the wrong one, and then strange things happen.

@art family
{"items":[["Measure","Calculated when you look","Uses the filters of the visual","totals, percentages, growth"],["Calculated column","Calculated once, when data is loaded","One value for each row","groups, labels, sort order"],["Calculated table","Calculated once, when data is loaded","A whole new table","the Dates table"]]}
If in doubt, it's a measure. That's true nine times out of ten.
@end

## A calculated column
It adds a column to a table, and fills it **row by row**:

```dax-column
Size = IF ( Sales[Amount] >= 400, "Big", "Small" )
```

| Date | Amount | Size |
|---|---|---|
| 6 Jan 26 | 400 | Big |
| 22 Jan 26 | 300 | Small |
| 25 Feb 26 | 500 | Big |

Now *Size* can go into a slicer, or onto the axis of a chart. That's what columns are good for: **to slice and to group**.

## A measure
```dax-measure
Orders = COUNTROWS ( Sales )
```

It's stored nowhere. Power BI keeps only the formula, and calculates when a visual needs it, with the filters of that moment.

@art compare
{"left":{"title":"Calculated column","sub":"Like a tattoo","points":["Made once, then it stays","Takes space in the file","Doesn't know your slicers","Can go on an axis or in a slicer"]},"right":{"title":"Measure","sub":"Like a mirror","points":["New each time you look","Takes almost no space","Listens to every slicer","Goes into the values of a visual"]}}
A slicer can't change a tattoo. But the mirror always shows today's face.
@end

## The question that decides
@art graph
{"nodes":["What do you want to do with it?","Filter or group by it","Show it as a number","Calculated column","Measure"],"links":[[0,1,""],[0,2,""],[1,3,""],[2,4,""]]}
Do you want it on the axis, or in the bars?
@end

| You want | Take |
|---|---|
| a slicer "Big / Small" | column |
| total sales | measure |
| profit in percent | measure |
| age group of a student | column |
| compared with last year | measure |
| a list of all days | table |

## Percentages belong in measures
Here's the mistake that everybody makes once. What does one piece cost on average? We have the prices 20, 60, 15 and 50:

```dax-measure
Wrong Average Price = AVERAGE ( Products[Price] )
```

```dax-measure
Average Price = DIVIDE ( SUM ( Sales[Amount] ), SUM ( Sales[Qty] ) )
```

@art matrix
{"title":"What does a piece bring in on average?","head":["","Wrong","Right"],"rows":[["All products","36.25","28.57"]],"hot":[[0,2]]}
The shop sold 60 cheap teas and only 20 sandwiches. The first formula doesn't know that.
@end

::: class
Two students passed in a class of 2, that's 100%. 50 passed in a class of 100, that's 50%. Is the average 75%? No! 52 of 102 passed, that's 51%. First add up, then divide.
:::

The rule: **add first, divide last.** A measure does it in that order, for every cell. A column divides first, and then it's too late.

## A calculated table
```dax-table
Big Orders = FILTER ( Sales, Sales[Amount] >= 400 )
```

It gives a new table with three rows. You'll need this mostly for the `Dates` table. For anything else, first ask whether Power Query could do it.

::: ask Power Query or DAX for a new column?
If it can be made from the row itself, such as first name plus last name, do it in **Power Query**, or already in the database. Then the file is often smaller. Use a DAX column when you need something from the model, such as another table or a measure.
:::

## Where do measures live?
A measure belongs to a table only on paper. You can move it, and nothing breaks. Many people make an empty table called `_Measures` and put them all in there. The underscore keeps it at the top of the list.

You may also see **implicit measures**: you drag *Amount* onto a chart, and Power BI writes the SUM for you. Handy for a quick look. For a real report, write your own. It has a name, a format and can be used in other measures.

::: mistake
Making a column `Profit % = ...` and dragging it into a visual. Power BI then *adds* the percentages: 60% + 58% + 60%... and proudly shows you 703%.
:::

### A "stupid" question: column or measure, how do I decide?
Ask: does each row have its own answer, once and for all? Then column. Does the answer change when somebody clicks a slicer? Then measure. When in doubt, measure.

## Check yourself
::: ask You change a slicer, and the number doesn't move. What did you probably build?
A calculated column. It was calculated when the data was loaded, long before you touched the slicer.
:::
::: ask Can I put a measure into a slicer?
Not directly. A slicer needs a list of values, so a column. But you can use a measure as a *filter on a visual*, for example "show only products with sales above 1,000".
:::
::: try Column or measure: the weekday of an order, the number of customers, "Morning / Evening", the share of drinks?
Weekday: column. Number of customers: measure. Morning or evening: column. Share of drinks: measure.
:::

::: remember
Slice with columns, calculate with measures. Add first, divide last.
:::
