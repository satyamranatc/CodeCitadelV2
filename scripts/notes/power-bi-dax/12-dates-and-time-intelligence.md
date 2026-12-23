# The Date Table and Time Intelligence
> Why you need a table of days, how to build one in two minutes, and running totals for the year, the quarter and the Indian financial year.
---
## Days without sales are days too
Our shop had an order on 5 January and the next on 20 January. And on the 12th? The `Sales` table knows nothing about the 12th. But to say "the same day last year" or "since 1 January", DAX must be able to walk through a calendar **without holes**.

So there is always a table of its own for dates: one row for each day, whether something was sold or not.

::: class
A wall calendar also shows the days on which nothing happens. If you tore those out, you could never again say what "last Tuesday" was.
:::

## Build it once, use it for ever
**Modeling**, **New table**:

```dax-table
Dates =
ADDCOLUMNS (
    CALENDAR ( DATE ( 2025, 1, 1 ), DATE ( 2026, 12, 31 ) ),
    "Year",        YEAR ( [Date] ),
    "MonthNo",     MONTH ( [Date] ),
    "Month",       FORMAT ( [Date], "MMM" ),
    "YearMonth",   FORMAT ( [Date], "MMM yyyy" ),
    "YearMonthNo", YEAR ( [Date] ) * 100 + MONTH ( [Date] ),
    "Quarter",     "Q" & QUARTER ( [Date] ),
    "Weekday",     FORMAT ( [Date], "dddd" )
)
```

| Date | Year | MonthNo | Month | YearMonth | Quarter |
|---|---|---|---|---|---|
| 01-01-2025 | 2025 | 1 | Jan | Jan 2025 | Q1 |
| 02-01-2025 | 2025 | 1 | Jan | Jan 2025 | Q1 |
| ... 730 rows | | | | | |

### Then four steps
@art flow
{"items":[["1. Draw the line","Dates[Date] to Sales[Date], one to many"],["2. Mark as date table","Right-click Dates, Mark as date table, choose Date"],["3. Sort the months","Click Month, then Sort by column: MonthNo. The same for YearMonth with YearMonthNo"],["4. Use only this table","Year and month in every visual come from Dates, never from Sales"]]}
Without step 3, your chart starts with April, because A comes first in the alphabet.
@end

@art star
{"hot":"Dates"}
Now the star is complete, and a filter on the year runs down like any other.
@end

::: ask Power BI makes such tables by itself. Why not use those?
That's *Auto date/time*. It makes a hidden table for every date column, so the file grows, and you can't add your own columns, such as holidays or the financial year. Switch it off under *Options, Data load*, and build your own.
:::

## Since the start of the year
"How much have we sold this year so far?" That's called **year to date**, YTD:

```dax-measure
Sales YTD = TOTALYTD ( [Total Sales], Dates[Date] )
```

@art combo
{"labels":["Jan","Feb","Mar"],"bars":[700,800,900],"line":[700,1500,2400],"names":["Sales in the month, 2026","Sales YTD"]}
The bar is the month on its own. The line collects.
@end

How does it do that? It looks at the last day that's visible, for example 28 February. Then it changes the filter on the dates to "from 1 January to that day":

@art months
{"rows":[{"name":"[Total Sales]","on":[4],"at":4},{"name":"TOTALYTD","on":[3,4],"at":4}]}
The ring shows the month you're in. Yellow are the months that count.
@end

On 1 January it starts again from zero, all by itself.

| Function | Adds up since |
|---|---|
| `TOTALYTD` | the start of the year |
| `TOTALQTD` | the start of the quarter |
| `TOTALMTD` | the first of the month |

### It's only CALCULATE
This here is exactly the same:

```dax-measure
Sales YTD = CALCULATE ( [Total Sales], DATESYTD ( Dates[Date] ) )
```

`DATESYTD` gives back a *list of days*. CALCULATE uses it as a filter. **All time functions work like that**: they make a list of days. If you know this, you can read every formula of this kind.

@art pipe
{"items":[{"step":"Visible now","things":["1 to 28 Feb 2026"]},{"step":"DATESYTD","say":"makes a new list","things":["1 Jan to 28 Feb 2026"]},{"step":"CALCULATE","say":"swaps the filter and adds up","things":["700 + 800 = 1,500"]}]}
A list of days goes in, another list of days comes out.
@end

## The Indian financial year
Here the year starts on 1 April. So tell the function on which day the year *ends*:

```dax-measure
Sales FYTD = TOTALYTD ( [Total Sales], Dates[Date], "3/31" )
```

And for the axis, you need a column in `Dates`:

```dax-column
Financial Year =
VAR StartYear = IF ( Dates[MonthNo] >= 4, Dates[Year], Dates[Year] - 1 )
RETURN "FY " & StartYear & "-" & RIGHT ( StartYear + 1, 2 )
```

March 2026 then belongs to *FY 2025-26*, and April 2026 to *FY 2026-27*. For the months, also make a column that counts April as 1 and March as 12, and sort by it.

## The future shows up
Your calendar goes to December 2026, but the last order was in March. The YTD line simply runs on flat until December. To stop it:

```dax-measure
Sales YTD Clean =
VAR LastSale = CALCULATE ( MAX ( Sales[Date] ), REMOVEFILTERS () )
RETURN
    IF ( MIN ( Dates[Date] ) <= LastSale, [Sales YTD] )
```

No third part in the IF, so blank, so no line.

::: mistake
Writing `TOTALYTD ( [Total Sales], Sales[Date] )`. In the sales table, days are missing, and the results become wrong or blank in strange places. Time functions always get the date column of the **date table**.
:::

## When it doesn't work
| What you see | Look here |
|---|---|
| YTD is the same as the month | The axis comes from `Sales`, not from `Dates` |
| Everything is blank | Is the line there? Do both dates have the type *Date*, without a time? |
| Months are in the wrong order | Sort by column |
| The last months are missing | Does the calendar end too early? |

A time of day is a nasty trap: *5 Jan 2025 14:30* doesn't match *5 Jan 2025*. Cut off the time in Power Query.

### A "stupid" question: why do I need a table with nothing but dates?
So that days without sales exist as well. If your shop's closed on Sunday, `Sales` knows no Sunday. But the calendar does, and "compared with last year" needs a calendar without holes.

## Check yourself
::: ask Why does a date table need *all* the days?
The time functions move through the calendar. A missing day is a hole, and then the same period last year doesn't fit any more.
:::
::: ask What does `DATESYTD` give back?
A table with days, from the start of the year to the last visible day. CALCULATE uses it as a filter.
:::
::: try What does `Sales YTD` show for March 2025, and for March 2026?
500 + 500 + 600 = 1,600, and 700 + 800 + 900 = 2,400. It starts again each January.
:::

::: remember
One calendar without holes, marked as a date table. Time functions make lists of days. CALCULATE does the rest.
:::
