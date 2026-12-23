# Ranking, Top Lists and Running Totals
> First, second, third: RANKX and its traps, the best three plus "others", and totals that grow from row to row.
---
## Who is first?
```dax-measure
Rank = RANKX ( ALL ( Products ), [Total Sales] )
```

@art tokens
{"unit":"part","lines":[{"name":"RANKX","items":[["RANKX","which place?"],["ALL ( Products )","among all of these"],["[Total Sales]","compared by this"]]}]}
The table says who takes part in the race. The measure is the stopwatch.
@end

@art matrix
{"title":"Our products","head":["Product","Total Sales","Rank"],"rows":[["Masala Chai","1,200","1"],["Cold Coffee","1,200","1"],["Sandwich","1,000","3"],["Samosa","600","4"]],"hot":[[0,2],[1,2]]}
Two winners! And then nobody is second.
@end

## Why ALL has to be there
In the row "Samosa" there's a filter: only the samosa is visible. If you write `RANKX ( Products, ... )`, it takes part in a race *on its own*. Everyone is number 1.

@art compare
{"left":{"title":"RANKX ( Products, … )","sub":"Only those visible here","points":["One runner in each race","Everyone gets a 1"]},"right":{"title":"RANKX ( ALL ( Products ), … )","sub":"All, whatever the row says","points":["Four runners","A real ranking"]}}
If all your ranks are 1, the ALL is missing.
@end

Should the ranking obey the slicer? Then take `ALLSELECTED ( Products )`. It's the same question as with percentages in chapter 8.

### Ties
Chai and coffee both have 1,200. What comes after them?

| You write | Ranks |
|---|---|
| nothing, or `SKIP` | 1, 1, 3, 4 |
| `DENSE` | 1, 1, 2, 3 |

```dax-measure
Rank Dense = RANKX ( ALL ( Products ), [Total Sales], , DESC, DENSE )
```

The empty place between the commas is for a special value that you hardly ever need. `DESC` means that the largest is first.

Do you want to have no ties at all? Then something else must decide, for example the number of pieces. Newer versions of DAX have the functions `RANK` and `ROWNUMBER` for that, where you can give several columns to sort by.

### The total row says 1
In the total row there's no single product, and a rank makes no sense there. Hide it:

```dax-measure
Rank Clean = IF ( HASONEVALUE ( Products[Product] ), [Rank] )
```

::: class
A race in the school. Two children cross the line together. Both get gold. Does the next one get silver or bronze? Both can be right, but you should decide *before* the prize-giving.
:::

## The best three
**Without DAX:** in the filters pane of the visual, put *Product* on "Top N", 3, by *Total Sales*. For many reports that's enough.

**With DAX**, when you need a number:

```dax-measure
Top 2 Sales =
CALCULATE (
    [Total Sales],
    TOPN ( 2, ALL ( Products[Product] ), [Total Sales] )
)
```

```dax-measure
Top 2 Share = DIVIDE ( [Top 2 Sales], [Total Sales] )
```

On a card: 2,400, that's 60% of everything. Two of four products make more than half of the money.

::: mistake
Thinking that `TOPN ( 1, ... )` always gives one row. With a tie it gives **all** that share this place. Here it would be chai *and* coffee. If a measure then wants a single name, there's an error. Join them: `CONCATENATEX ( TOPN ( 1, ALL ( Products[Product] ), [Total Sales] ), Products[Product], " and " )`.
:::

That gives "Masala Chai and Cold Coffee". Lovely for a sentence under a chart.

## Running totals
Every row should contain all the ones before it. For the year, `TOTALYTD` does that. For **everything since the beginning**, do it yourself:

```dax-measure
Running Total =
VAR LastDay = MAX ( Dates[Date] )
RETURN
    CALCULATE (
        [Total Sales],
        REMOVEFILTERS ( Dates ),
        Dates[Date] <= LastDay
    )
```

@art combo
{"labels":["Jan 25","Feb 25","Mar 25","Jan 26","Feb 26","Mar 26"],"bars":[500,500,600,700,800,900],"line":[500,1000,1600,2300,3100,4000],"names":["Total Sales","Running Total"]}
Unlike YTD, it doesn't start again in January.
@end

Read it slowly. It uses almost everything you know:

@art flow
{"items":[["VAR LastDay","A photo: the last day of this row, say 28 Feb 2026"],["REMOVEFILTERS ( Dates )","Forget \"February\", open the whole calendar"],["Dates[Date] <= LastDay","But only up to that day"],["[Total Sales]","Everything from the beginning: 3,100"]]}
The photo must be taken before the calendar is opened. That's why there is a variable.
@end

## Who makes 80% of the sales?
The famous **Pareto** question. Sort the products by sales, and add up from the top:

```dax-measure
Pareto % =
VAR ThisOne = [Total Sales]
VAR BetterOrEqual = FILTER ( ALL ( Products[Product] ), [Total Sales] >= ThisOne )
RETURN
    DIVIDE (
        CALCULATE ( [Total Sales], BetterOrEqual ),
        CALCULATE ( [Total Sales], ALL ( Products[Product] ) )
    )
```

@art matrix
{"title":"From the top","head":["Product","Total Sales","Pareto %"],"rows":[["Masala Chai","1,200","60%"],["Cold Coffee","1,200","60%"],["Sandwich","1,000","85%"],["Samosa","600","100%"]],"hot":[[2,2]]}
Three of four products bring in 85%. The tied ones count together.
@end

## Window functions, in short
Newer DAX has functions that look at neighbouring rows, as in SQL: `OFFSET` (the row before), `INDEX` (the first row) and `WINDOW` (from here to there). They're strong, but harder to read. Know that they exist. Everything in this chapter works without them.

### A "stupid" question: why does everyone come first in my ranking?
Because each one only competes against itself. In the row "Tea" the window shows only tea. `ALL` brings the others onto the field, and only then is it a race.

## Check yourself
::: ask All products have rank 1. Why?
The ALL is missing. In each row, only one product is visible, and it wins against itself.
:::
::: ask Why does the running total need a variable for the date?
After REMOVEFILTERS the date of the row is gone. The variable remembers it from before.
:::
::: try Rank the shops. Which place does Palasia get?
`RANKX ( ALL ( Shops[Shop] ), [Total Sales] )`. Vijay Nagar 1,900, Palasia 1,200, MP Nagar 900: second place.
:::

::: remember
Who takes part? ALL. What about ties? Decide. Running total: take a photo of the date, open the calendar, cut it off.
:::
