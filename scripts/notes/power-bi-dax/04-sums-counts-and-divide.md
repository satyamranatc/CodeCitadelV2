# Sums, Counts and Safe Division
> The functions you use every day: SUM, AVERAGE, MIN, MAX, four ways to count, and DIVIDE, which never breaks your report.
---
## The everyday family
Each takes one column and gives back one number:

```dax-measure
Total Sales   = SUM ( Sales[Amount] )
Average Order = AVERAGE ( Sales[Amount] )
Biggest Order = MAX ( Sales[Amount] )
First Order   = MIN ( Sales[Date] )
```

(Each line is a measure of its own.)

@art matrix
{"title":"One column, four questions","head":["Category","Total Sales","Average Order","Biggest Order"],"rows":[["Drinks","2,400","342.86","600"],["Snacks","1,600","320.00","500"]],"total":["Total","4,000","333.33","600"],"hot":[[2,2]]}
Look at the total row: 333.33 isn't the sum of the two averages, and not their middle either.
@end

That's on purpose. The total row isn't added up from the rows above. It's **calculated again**, for all 12 orders: 4,000 / 12. Remember this, because people will tell you that your report is "wrong".

## Four ways to count
| Function | Counts | In our shop |
|---|---|---|
| `COUNTROWS ( Sales )` | rows of a table | 12 orders |
| `DISTINCTCOUNT ( Sales[ProductID] )` | different values | 4 products |
| `COUNT ( Sales[Amount] )` | values that aren't blank | 12 |
| `COUNTBLANK ( Sales[Amount] )` | blanks | (Blank), because there are none |

For "how many orders", take `COUNTROWS`. It says what you mean, and it doesn't trip over blanks.

```dax-measure
Orders = COUNTROWS ( Sales )
Products Sold = DISTINCTCOUNT ( Sales[ProductID] )
```

@art matrix
{"title":"Counting in each shop","head":["Shop","Orders","Products Sold"],"rows":[["Vijay Nagar","6","4"],["Palasia","3","3"],["MP Nagar","3","3"]],"total":["Total","12","4"],"hot":[[3,2]]}
4 + 3 + 3 is 10, but the shop has only 4 products. Different things can't be added up.
@end

::: class
Asha, Ravi and Om came on Monday. Asha and Ravi came on Tuesday. How many children came? Five visits, but three children. `COUNTROWS` counts the visits, `DISTINCTCOUNT` the children.
:::

## DIVIDE: a division with a seat belt
What happens when you divide by zero?

```dax-measure
Price Per Piece = SUM ( Sales[Amount] ) / SUM ( Sales[Qty] )
```

Say somebody typed an order with ₹300 and 0 pieces. Then the visual shows `Infinity`. In front of your boss. Better:

```dax-measure
Price Per Piece = DIVIDE ( SUM ( Sales[Amount] ), SUM ( Sales[Qty] ) )
```

@art tokens
{"unit":"part","lines":[{"name":"DIVIDE","items":[["DIVIDE","divide safely"],["above","what is shared"],["below","by how much"],["0","instead, if below is zero"]]}]}
The third part is optional. Without it you get a blank, and that's usually the best answer.
@end

Use `/` only when you divide by a fixed number, such as `/ 100`.

## Build measures from measures
Don't write the same SUM ten times. Name it once, and use the name:

```dax-measure
Total Qty = SUM ( Sales[Qty] )
```

```dax-measure
Price Per Piece = DIVIDE ( [Total Sales], [Total Qty] )
```

@art graph
{"nodes":["Sales[Amount], Sales[Qty]","Total Sales","Total Qty","Price Per Piece"],"links":[[0,1,"SUM"],[0,2,"SUM"],[1,3,""],[2,3,""]]}
Small bricks first, then the house. If the rule for "sales" changes, you repair one brick.
@end

| Product | Total Sales | Total Qty | Price Per Piece |
|---|---|---|---|
| Masala Chai | 1,200 | 60 | 20 |
| Cold Coffee | 1,200 | 20 | 60 |
| Samosa | 600 | 40 | 15 |
| Sandwich | 1,000 | 20 | 50 |
| **Total** | **4,000** | **140** | **28.57** |

## Blank isn't zero
When there are no rows, SUM gives **BLANK**, not 0. And that's useful: Power BI hides rows where all the measures are blank. So you don't see 500 products that nobody bought.

| You write | You get | Why |
|---|---|---|
| `BLANK () + 5` | 5 | blank counts as 0 when you add |
| `BLANK () * 5` | BLANK | nothing times five is nothing |
| `BLANK () = 0` | TRUE | careful! |
| `BLANK () == 0` | FALSE | two signs are strict |
| `ISBLANK ( [Total Sales] )` | TRUE or FALSE | the clean question |

::: mistake
Adding `+ 0` to every measure, "so that it looks nicer". Now nothing is blank any more, and the table shows every product, every shop and every day of the century. If you need a zero, do it in one single measure: `COALESCE ( [Total Sales], 0 )`.
:::

## Give it a format
Click the measure, and choose the format on the ribbon: whole number, currency ₹, percent. Do it once here, and every visual shows it properly. A percentage stays a number, for example 0.585, and is only *shown* as 58.5%. So don't multiply by 100.

### A "stupid" question: why DIVIDE when there's a slash?
Because one day a shop has no sales yet, and you're dividing by nothing. The slash then writes *Infinity* into your boss's report. `DIVIDE` quietly leaves the field empty.

## Check yourself
::: ask Why isn't the total of `Average Order` the average of the rows above?
It's calculated again for all orders together: total amount divided by the number of all orders.
:::
::: ask When does `DIVIDE` give a blank?
When the lower part is zero or blank, and you didn't give a third part.
:::
::: try Write a measure "Orders per Product": how many orders does a product get on average?
`DIVIDE ( COUNTROWS ( Sales ), DISTINCTCOUNT ( Sales[ProductID] ) )`. For the whole shop: 12 / 4 = 3.
:::

::: remember
COUNTROWS for rows, DISTINCTCOUNT for different things, DIVIDE for every division. A total is calculated, not added up.
:::
