# When One Line Isn't Enough
> Two dates in one table, lines that sleep, filters that should go up, tables without a line, and goals by month.
---
## Ordered in January, delivered in February
Each order now gets a second date. In `Sales`, for practice:

```dax-column
Delivery Date = Sales[Date] + 20
```

Your boss wants both: sales by order date *and* by delivery date. So you draw a second line from `Dates` to `Sales`. Power BI draws it, but **dashed**:

@art graph
{"nodes":["Dates[Date]","Sales[Date]: solid, awake","Sales[Delivery Date]: dashed, asleep"],"links":[[0,1,"active"],[0,2,"inactive"]]}
Only one line between two tables may be awake. Otherwise a filter wouldn't know which way to run.
@end

### Wake it up
```dax-measure
Delivered Sales =
CALCULATE ( [Total Sales], USERELATIONSHIP ( Sales[Delivery Date], Dates[Date] ) )
```

@art matrix
{"title":"The same orders, two calendars","slicer":[["Year","2025"]],"head":["Month","Total Sales","Delivered Sales"],"rows":[["Jan","500","200"],["Feb","500","600"],["Mar","600","500"],["Apr","","300"]],"total":["Total","1,600","1,600"],"hot":[[3,2]]}
The order of 18 March arrived on 7 April. Only the right column knows that.
@end

For this one measure, the sleeping line is awake, and the other one sleeps. Afterwards everything is as before.

::: class
Two doors lead into the hall, and only one is ever open, so that the people are counted at one place. `USERELATIONSHIP` is the caretaker who closes one and opens the other for five minutes.
:::

## Uphill, for one measure only
How many *different categories* does each shop sell? The category stands in `Products`. The filter comes from `Shops`, runs down to `Sales`, and must go **up** again to `Products`.

```dax-measure
Categories Sold =
CALCULATE (
    DISTINCTCOUNT ( Products[Category] ),
    CROSSFILTER ( Sales[ProductID], Products[ProductID], BOTH )
)
```

@art graph
{"nodes":["Shops: MP Nagar","Sales: 3 orders","Products: 3 are left","2 categories"],"links":[[0,1,"down, as always"],[1,2,"up, only here"],[2,3,"count"]]}
CROSSFILTER opens the way up, but only while this one measure is calculated.
@end

You could switch the line in the model to "Both" instead. Don't do it as a habit:

| "Both" in the model | CROSSFILTER in a measure |
|---|---|
| for all measures, always | only where you need it |
| with several tables, there may be two ways to the same place | the model stays clear |
| often slower | costs only in this measure |

## Goals: a table that knows only months
Goals are usually there per month, not per day:

```dax-table
Goals =
DATATABLE ( "Month Start", DATETIME, "Goal", INTEGER,
    { { "2026-01-01", 600 }, { "2026-02-01", 900 }, { "2026-03-01", 900 } }
)
```

Give each goal the *first day of its month*, and draw a line from `Dates[Date]` to `Goals[Month Start]`. Check that it says *one to many*, with the 1 at `Dates`, and *Single*. With so few rows, Power BI likes to guess one to one. Now `Dates` filters both fact tables:

@art graph
{"nodes":["Dates","Sales: many rows a day","Goals: one row a month"],"links":[[0,1,""],[0,2,""]]}
Two fact tables never touch each other. They meet in the dimension that they share.
@end

```dax-measure
Goal = SUM ( Goals[Goal] )
```

```dax-measure
Reached % = DIVIDE ( [Total Sales], [Goal] )
```

@art matrix
{"title":"Did we make it?","slicer":[["Year","2026"]],"head":["Month","Total Sales","Goal","Reached %"],"rows":[["Jan","700","600","117%"],["Feb","800","900","89%"],["Mar","900","900","100%"]],"total":["Total","2,400","2,400","100%"],"hot":[[1,3]]}
February was too weak, January made up for it.
@end

::: mistake
Going down to single days in this visual. The goal then stands only on the 1st of each month, and all the other days are blank. A goal for a month has no answer for a Tuesday.
:::

## No line at all: TREATAS
Sometimes you can't draw a line, for example when a small table only holds a choice. `TREATAS` says: "Treat these values as if they were those."

```dax-measure
Sales of Chosen Cities =
CALCULATE ( [Total Sales], TREATAS ( VALUES ( Choice[City] ), Shops[City] ) )
```

A real line is always quicker. Take this only if there's no other way.

## A slicer that changes nothing but a number
"What if we raised the prices by 10%?" Under **Modeling**, **New parameter**, **Numeric range**, Power BI makes a table, a slicer and a measure `[Raise Value]`. The table has no line to anything:

```dax-measure
What If = [Total Sales] * ( 1 + [Raise Value] )
```

Set the slicer to 10%, and it shows 4,400. Nothing is filtered. The slicer only hands over a number.

The same trick works for "Show me: sales, profit or pieces". Look for **field parameters**. There you don't need any DAX at all.

## Many to many
One student has several courses, and a course has several students. Don't connect them directly. Put a **bridge** in between:

@art graph
{"nodes":["Students","Enrolments: one row for each student in a course","Courses"],"links":[[0,1,"1 to many"],[2,1,"1 to many"]]}
The bridge is a fact table: "Asha joined the Java course". It may have a date and a fee too.
@end

### A "stupid" question: why may only one line between two tables be active?
Because otherwise a click on "January" would have two meanings: ordered or delivered? Power BI wants one clear way. For the other one, you say `USERELATIONSHIP` inside the measure.

## Check yourself
::: ask Why may only one line between two tables be active?
With two, a filter would have two ways, and the result wouldn't be clear.
:::
::: ask How do you connect sales per day with goals per month?
Not with each other. Both get a line from `Dates`, and the goal stands on the first day of its month.
:::
::: try Why is `DISTINCTCOUNT ( Sales[ProductID] )` often better than CROSSFILTER?
It's right there in the fact table, so no filter needs to climb up. Use CROSSFILTER only if the column you count isn't in `Sales`, such as the category.
:::

::: remember
One line awake, the others asleep, USERELATIONSHIP wakes them. Up only for one measure. Two fact tables meet in the dimension.
:::
