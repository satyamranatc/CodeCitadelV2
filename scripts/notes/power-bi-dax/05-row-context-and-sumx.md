# Row Context and SUMX
> Walking through a table row by row, why SUM times SUM is wrong, the X functions, and fetching a value from another table with RELATED.
---
## The bill
Imagine that `Sales` had no Amount, only a quantity. How much did we earn? On paper you'd go line by line: 10 teas times ₹20, 20 samosas times ₹15, and so on, and then add it all up.

Many people try this:

```dax-measure
Wrong Sales = SUM ( Sales[Qty] ) * SUM ( Products[Price] )
```

@art matrix
{"title":"It looks right, until the last line","head":["Product","Wrong Sales","Total Sales"],"rows":[["Masala Chai","1,200","1,200"],["Cold Coffee","1,200","1,200"],["Samosa","600","600"],["Sandwich","1,000","1,000"]],"total":["Total","20,300","4,000"],"hot":[[4,1]]}
Every row is right, and the total is five times too high.
@end

In the total row, it calculates 140 pieces times 145 rupees (all four prices added). It added first and multiplied afterwards. We need it the other way round: **multiply in each row, then add**.

## SUMX: an adding machine that walks
```dax-measure
Total Sales = SUMX ( Sales, Sales[Qty] * RELATED ( Products[Price] ) )
```

@art tokens
{"unit":"part","lines":[{"name":"SUMX","items":[["SUMX","go row by row, then add"],["Sales","through this table"],["Qty * Price","do this in each row"]]}]}
The X functions always want two things: a table, and what to do in each row.
@end

@art flow
{"items":[["Row 1","10 teas × 20 = 200"],["Row 2","20 samosas × 15 = 300"],["Row 3","5 coffees × 60 = 300"],["… nine more rows",""],["At the end","200 + 300 + 300 + … = 4,000"]]}
It walks, it writes each result on a piece of paper, and at the end it adds up the paper.
@end

While it walks, DAX knows *which row it's standing in*. That's the **row context**. It's simply a finger on a line.

::: class
A shopkeeper goes through the shelf with a notebook. The finger moves from packet to packet: 3 of these at ₹40, 2 of those at ₹90. The finger is the row context. The sum at the bottom of the page is the X function.
:::

## Where is there a row context?
| Place | Is there a finger? |
|---|---|
| A calculated column | yes, Power BI goes through the table |
| Inside SUMX, AVERAGEX, FILTER ... | yes, in the table you name |
| Directly in a measure | **no** |

That's why this doesn't work:

```dax-measure
Broken = Sales[Qty] * 20
```

Power BI says that *a single value for column 'Qty' in table 'Sales' cannot be determined*. Translated: "Which row do you mean? You gave me twelve." In a measure, you must either add up, or walk.

## RELATED: ask the other table
The price stands in `Products`. `RELATED` goes up the line, from many to one, and brings back the value that belongs to this row.

@art graph
{"nodes":["Sales row 3: ProductID 2, Qty 5","Products row 2: Cold Coffee, 60","5 × 60 = 300"],"links":[[0,1,"RELATED"],[1,2,"back with the price"]]}
Filters run down by themselves. Values must be fetched from above, with RELATED.
@end

You can use it in a column too, and then it's exactly VLOOKUP, but without the pain:

```dax-column
City = RELATED ( Shops[City] )
```

The other way, from one to many, is `RELATEDTABLE`. It gives you all the orders of a product. So in `Products`, this column counts them:

```dax-column
Number of Orders = COUNTROWS ( RELATEDTABLE ( Sales ) )
```

## Profit
Now something useful:

```dax-measure
Total Cost = SUMX ( Sales, Sales[Qty] * RELATED ( Products[Cost] ) )
```

```dax-measure
Profit = [Total Sales] - [Total Cost]
```

```dax-measure
Profit % = DIVIDE ( [Profit], [Total Sales] )
```

@art matrix
{"title":"What is left over?","head":["Product","Total Sales","Total Cost","Profit","Profit %"],"rows":[["Masala Chai","1,200","480","720","60.0%"],["Cold Coffee","1,200","500","700","58.3%"],["Samosa","600","240","360","60.0%"],["Sandwich","1,000","440","560","56.0%"]],"total":["Total","4,000","1,660","2,340","58.5%"]}
Four short measures, each made of the ones before it.
@end

## The X family
| Function | In each row it calculates, and then |
|---|---|
| `SUMX` | adds |
| `AVERAGEX` | takes the average |
| `MAXX`, `MINX` | keeps the largest, the smallest |
| `COUNTX` | counts what isn't blank |
| `CONCATENATEX` | joins texts with a comma |

```dax-measure
Product List = CONCATENATEX ( Products, Products[Product], ", " )
```

For the drinks it shows *Masala Chai, Cold Coffee*. Nice for a title or a tooltip.

::: ask SUM or SUMX: which is quicker?
Both are the same. `SUM ( Sales[Amount] )` is a short form of `SUMX ( Sales, Sales[Amount] )`. Take SUM for a single column, and SUMX when there is something to calculate in each row.
:::

::: mistake
Building a column *Line Total* in a table of 50 million rows, only to add it up later. It costs memory for ever. A SUMX does the same, and stores nothing. A column is right if you want to filter by it.
:::

### A "stupid" question: why can't I simply multiply the two totals?
3 teas at 20 and 1 cake at 100. Sum of pieces 4, sum of prices 120, makes 480? In truth it's 160. First each line, *then* add up. SUMX does exactly this.

## Check yourself
::: ask What is a row context?
DAX stands in one particular row and can read its columns. You have it in calculated columns and inside the X functions.
:::
::: ask Why does `RELATED` work from Sales to Products, but not the other way?
An order has exactly one product. A product has many orders, and DAX wouldn't know which one to bring. For that there is `RELATEDTABLE`.
:::
::: try A 10% discount is given on every order of 400 or more. Write the measure for the sales after the discount.
`SUMX ( Sales, IF ( Sales[Amount] >= 400, Sales[Amount] * 0.9, Sales[Amount] ) )`. Three orders (400, 500, 600) lose 150 together: 3,850.
:::

::: remember
Multiply in the row, then add: SUMX. Row context is a finger on a line. RELATED fetches from above.
:::
