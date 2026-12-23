# Last Year, Growth and Moving Averages
> Is that good? Comparing with the same time last year, growth in percent, the month before, and smoothing a nervous line.
---
## A number alone says nothing
"We sold for 800 in February." Is that good? Nobody knows, until you add: "Last February it was 500." Good reports always compare.

```dax-measure
Sales LY = CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( Dates[Date] ) )
```

@art months
{"rows":[{"name":"[Total Sales]","on":[4],"at":4},{"name":"SAMEPERIODLASTYEAR","on":[1],"at":4}]}
You're standing in February 2026, and look back at February 2025.
@end

It takes the visible days and moves each one back by a year. If you're looking at a quarter, you get the same quarter. If you're looking at a single day, you get the same day.

## Growth
```dax-measure
Growth = [Total Sales] - [Sales LY]
```

```dax-measure
Growth % =
VAR Now    = [Total Sales]
VAR Before = [Sales LY]
RETURN
    IF ( NOT ISBLANK ( Before ), DIVIDE ( Now - Before, Before ) )
```

@art matrix
{"title":"2026 compared with 2025","slicer":[["Year","2026"]],"head":["Month","Total Sales","Sales LY","Growth","Growth %"],"rows":[["Jan","700","500","200","40%"],["Feb","800","500","300","60%"],["Mar","900","600","300","50%"]],"total":["Total","2,400","1,600","800","50%"],"hot":[[3,4]]}
The total is 50%: calculated from 2,400 and 1,600, not from the three percentages.
@end

::: class
Your height at the door frame. The line for today says little. Beside it is the line from your last birthday, and *now* everyone sees how much you've grown.
:::

### Percent or percentage points?
A margin goes from 40% to 50%. Did it grow by 10% or by 25%? It's 10 *percentage points*, and 25 *percent*. For shares and margins, show the plain difference and write "points" next to it. Otherwise two people read the same number and argue.

## Any step you like: DATEADD
`DATEADD` moves the days as far as you want, backwards or forwards:

```dax-measure
Sales Last Month = CALCULATE ( [Total Sales], DATEADD ( Dates[Date], -1, MONTH ) )
```

@art tokens
{"unit":"part","lines":[{"name":"DATEADD","items":[["DATEADD","move the days"],["Dates[Date]","these ones"],["-1","back by one"],["MONTH","month"]]}]}
DAY, MONTH, QUARTER or YEAR. Minus goes back, plus goes forward.
@end

@art months
{"rows":[{"name":"DATEADD, -1, MONTH","on":[3],"at":4},{"name":"DATEADD, -1, YEAR","on":[1],"at":4}]}
With -1, YEAR you get the same as SAMEPERIODLASTYEAR.
@end

| You want | Function |
|---|---|
| Same time last year | `SAMEPERIODLASTYEAR ( Dates[Date] )` |
| Moved by any step | `DATEADD ( Dates[Date], -3, MONTH )` |
| The *whole* month before | `PREVIOUSMONTH ( Dates[Date] )` |
| The *whole* year before | `PREVIOUSYEAR ( Dates[Date] )` |
| The last 3 months up to now | `DATESINPERIOD ( Dates[Date], MAX ( Dates[Date] ), -3, MONTH )` |

## This year so far, last year so far
Combine them. First move back, then collect:

```dax-measure
Sales YTD LY = CALCULATE ( [Sales YTD], SAMEPERIODLASTYEAR ( Dates[Date] ) )
```

@art matrix
{"title":"Are we ahead?","slicer":[["Year","2026"]],"head":["Month","Sales YTD","Sales YTD LY","Ahead by"],"rows":[["Jan","700","500","200"],["Feb","1,500","1,000","500"],["Mar","2,400","1,600","800"]],"hot":[[2,3]]}
After two months we're already 500 ahead.
@end

A measure inside CALCULATE keeps its own logic. That's why small bricks are so practical: `[Sales YTD]` was finished, and you only moved it.

## A fair comparison
Today is 10 March 2026. March so far: 10 days. Last year: the whole of March. Of course you look bad!

@art compare
{"left":{"title":"Unfair","sub":"10 days against 31","points":["March 2026 until the 10th","The whole of March 2025","Always looks like a disaster"]},"right":{"title":"Fair","sub":"10 days against 10","points":["Until the last day with sales","The same days last year","Says something"]}}
Nearly every report gets this wrong in the current month.
@end

The trick: first cut off the days that are still in the future, then go back a year.

```dax-measure
Sales LY Fair =
VAR LastSale = CALCULATE ( MAX ( Sales[Date] ), REMOVEFILTERS () )
VAR DaysSoFar = FILTER ( VALUES ( Dates[Date] ), Dates[Date] <= LastSale )
RETURN
    CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( DaysSoFar ) )
```

::: ask Does SAMEPERIODLASTYEAR take a variable too?
Yes, as long as the table has one single column with dates from your date table. That's why we take `VALUES ( Dates[Date] )` and not the whole table.
:::

Our last order is from 19 March 2026. So for March this compares with 1 to 19 March 2025. There we had 300 + 300 = 600, and both orders lie before the 19th.

## The moving average
Sales jump up and down. To see where it's going, take the average of the last three months:

```dax-measure
Average 3 Months =
VAR Period = DATESINPERIOD ( Dates[Date], MAX ( Dates[Date] ), -3, MONTH )
RETURN
    CALCULATE (
        AVERAGEX ( VALUES ( Dates[YearMonth] ), [Total Sales] ),
        Period
    )
```

@art months
{"rows":[{"name":"Average 3 Months","on":[3,4,5],"at":5,"say":"2,400 / 3 = 800"}]}
A window with room for three months, which moves along with you.
@end

AVERAGEX takes only months that have sales. Is an empty month a zero for you? Then divide by 3 yourself: `DIVIDE ( CALCULATE ( [Total Sales], Period ), 3 )`.

::: mistake
A card without any year chosen shows a growth of 150%. Nobody filtered the year, so it compares *all* sales (4,000) with those "one year earlier" (1,600). Growth needs a time. Put a slicer for the year on the page and set it to *Single select*.
:::

### A "stupid" question: the growth is 400%. Should I open the champagne?
First look at what it's 400% *of*. From one cake to five is 400% too. Always write the number itself next to the percentage.

## Check yourself
::: ask What does `Sales LY` show for 2025?
Blank. There's no data from 2024, so there's nothing to compare with. And `Growth %` stays blank too, because we ask for that.
:::
::: ask `DATEADD ( ..., -1, MONTH )` or `PREVIOUSMONTH`?
If you look at a whole month, both are the same. If you look at 10 March, DATEADD gives 10 February, and PREVIOUSMONTH the whole of February.
:::
::: try Write the growth compared with the month before. What's the result for February 2026?
`DIVIDE ( [Total Sales] - [Sales Last Month], [Sales Last Month] )`. (800 - 700) / 700 = 14.3%.
:::

::: remember
Always compare. Move the days, then calculate. And compare ten days with ten days.
:::
