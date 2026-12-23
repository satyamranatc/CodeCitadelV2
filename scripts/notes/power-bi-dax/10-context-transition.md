# Context Transition
> How a finger turns into a sieve: why a measure in a row behaves differently, averages of averages done right, and the trap with whole tables.
---
## A strange experiment
In the table `Products`, make two calculated columns:

```dax-column
Column A = SUM ( Sales[Amount] )
```

```dax-column
Column B = CALCULATE ( SUM ( Sales[Amount] ) )
```

| Product | Column A | Column B |
|---|---|---|
| Masala Chai | 4,000 | 1,200 |
| Cold Coffee | 4,000 | 1,200 |
| Samosa | 4,000 | 600 |
| Sandwich | 4,000 | 1,000 |

Only the word CALCULATE is new, and it has no filter at all. Still, everything changes. Why?

## The finger becomes a sieve
In a column there is a row context: a finger on a line. And a finger doesn't filter anything. So Column A sees all the orders, on every line.

CALCULATE, however, does something extra when it finds a finger. It takes **all the values of this row and turns them into filters**. That's called **context transition**.

@art graph
{"nodes":["Row context: the finger is on Samosa","CALCULATE","Filter context: Product = Samosa","Sales shrinks to 2 orders","300 + 300 = 600"],"links":[[0,1,""],[1,2,"turns it into filters"],[2,3,"down the line"],[3,4,"SUM"]]}
Finger in, sieve out. Nothing else happens here.
@end

::: class
You point at a name on a list. That's only a finger. Now you say: "Everyone except this one, please leave the room." Suddenly the pointing has an effect. CALCULATE is the one who says it aloud.
:::

## Every measure brings its own CALCULATE
Try a third column:

```dax-column
Column C = [Total Sales]
```

It shows the same as Column B! Because around every measure, Power BI puts an **invisible CALCULATE**.

@art compare
{"left":{"title":"SUM ( Sales[Amount] )","sub":"Written out in a row context","points":["Doesn't notice the finger","4,000 on every line"]},"right":{"title":"[Total Sales]","sub":"The same formula, as a measure","points":["Has an invisible CALCULATE","1,200 for chai, 600 for samosas"]}}
The same formula, but two behaviours. That's the most surprising fact in DAX.
@end

That's why `FILTER ( VALUES ( Products[Product] ), [Total Sales] > 1000 )` worked in the last chapter. FILTER has a finger, and the measure turns it into a filter for each product.

## What it's good for: an average of totals
"How much does a *shop* sell on average?" Not an order, a shop. First we need one sum for each shop, and then the average of those:

```dax-measure
Average per Shop = AVERAGEX ( VALUES ( Shops[Shop] ), [Total Sales] )
```

@art pipe
{"items":[{"step":"VALUES","say":"the shops","things":["Vijay Nagar","Palasia","MP Nagar"]},{"step":"[Total Sales]","say":"for each one, by context transition","things":["1,900","1,200","900"]},{"step":"AVERAGEX","say":"4,000 / 3","things":["1,333"]}]}
Walk through the things, ask the measure for each, then put it together.
@end

With this pattern you can answer an enormous number of questions:

| Question | Measure |
|---|---|
| Average per month | `AVERAGEX ( VALUES ( Dates[YearMonth] ), [Total Sales] )` |
| Best month | `MAXX ( VALUES ( Dates[YearMonth] ), [Total Sales] )` |
| Sales of the weakest product | `MINX ( VALUES ( Products[Product] ), [Total Sales] )` |
| Shops above their goal | `COUNTROWS ( FILTER ( VALUES ( Shops[Shop] ), [Total Sales] > 1000 ) )` |

The best month is 900 (March 2026), and the weakest product has 600.

## It repairs the total row
Remember "the total isn't the sum of the rows"? Sometimes you *want* it to be. Say each shop gets a bonus of 10% of its sales, but at most 150:

```dax-measure
Bonus Wrong = MIN ( [Total Sales] * 0.1, 150 )
```

```dax-measure
Bonus = SUMX ( VALUES ( Shops[Shop] ), MIN ( [Total Sales] * 0.1, 150 ) )
```

@art matrix
{"title":"Who gets how much?","head":["Shop","Total Sales","Bonus Wrong","Bonus"],"rows":[["Vijay Nagar","1,900","150","150"],["Palasia","1,200","120","120"],["MP Nagar","900","90","90"]],"total":["Total","4,000","150","360"],"hot":[[3,2],[3,3]]}
The left one calculated the bonus for the whole company as if it were a single shop.
@end

`SUMX` over the things in your rows is the cure for nearly every "wrong total".

## Where it hurts
```dax-measure
Slow = SUMX ( Sales, [Total Sales] )
```

For each of the 12 orders, the row becomes a filter on *every column*: this date, this product, this shop, this quantity, this amount. That has two problems:

1. **It's slow.** Twelve million orders mean twelve million little searches.
2. **It can be wrong.** If two orders are exactly alike, with the same day, product, shop and quantity, each one finds *both*. They're counted twice.

::: mistake
Going through a fact table with a measure inside. Go through something small, such as `VALUES ( Shops[Shop] )`. Or write the column itself: `SUMX ( Sales, Sales[Amount] )`.
:::

::: ask How do I know whether there's a transition?
Two questions. Is there a finger (a column, an X function, FILTER)? Is there a CALCULATE or a measure inside? Twice yes: there's a transition.
:::

### A "stupid" question: do I have to understand this chapter at the first go?
No. Nearly nobody does. Read it, do the experiment, sleep on it, read it again. *Doosri baar mein click karega.* It's the point where most people who really know DAX were once stuck.

## Check yourself
::: ask What is context transition?
CALCULATE turns the current row into filters. Every measure does that too, because it has an invisible CALCULATE around it.
:::
::: ask What does `SUMX ( Sales, SUM ( Sales[Amount] ) )` give?
48,000. No transition, so in each of the 12 rows it finds 4,000, and adds it twelve times.
:::
::: try Write the average sales per city. What is the result?
`AVERAGEX ( VALUES ( Shops[City] ), [Total Sales] )`. (3,100 + 900) / 2 = 2,000.
:::

::: remember
Measure in a row: the finger becomes a sieve. VALUES plus a measure inside an X function is the most useful pattern in DAX.
:::
