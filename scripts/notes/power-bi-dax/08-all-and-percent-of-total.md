# ALL and Percent of Total
> Taking filters away: what share does each product have, REMOVEFILTERS, ALL, ALLSELECTED and ALLEXCEPT, and which of them you need.
---
## What share is that?
Cold coffee brings in 1,200. Is that a lot? You only know when you compare it with everything: 1,200 of 4,000 is **30%**.

For that you need two numbers in the same row: the product's own, and the *total of all products*. But in the row "Cold Coffee" there's a filter on the product. It must go, for one moment.

```dax-measure
All Products = CALCULATE ( [Total Sales], REMOVEFILTERS ( Products ) )
```

```dax-measure
% of Total = DIVIDE ( [Total Sales], [All Products] )
```

@art calc
{"from":[["Product","Cold Coffee"]],"change":[["off","every filter on Products"]],"to":[],"result":"4,000"}
The row says Cold Coffee, but this measure doesn't care any more.
@end

@art matrix
{"title":"The share of each product","head":["Product","Total Sales","All Products","% of Total"],"rows":[["Masala Chai","1,200","4,000","30%"],["Cold Coffee","1,200","4,000","30%"],["Samosa","600","4,000","15%"],["Sandwich","1,000","4,000","25%"]],"total":["Total","4,000","4,000","100%"],"hot":[[1,2]]}
The middle column shows the same number everywhere. That's what makes the percentage possible.
@end

::: class
How big is your slice of the pizza? To answer, you must look at your slice *and* at the whole pizza. REMOVEFILTERS is stepping back, so that you see the whole pizza.
:::

## ALL and REMOVEFILTERS
You'll see `ALL` in older formulas, and everywhere on the internet. Inside CALCULATE both do the same: they take filters away. `REMOVEFILTERS` is newer and says what it does. So use that.

But `ALL` can do something else as well: it can give you a **table** with all the rows, ignoring the filters. You'll need that in chapter 14 for rankings.

### Which filters go?
| You write | Goes away |
|---|---|
| `REMOVEFILTERS ( Products[Product] )` | the filter on this column |
| `REMOVEFILTERS ( Products )` | all filters on this table |
| `REMOVEFILTERS ( Sales )` | filters on Sales, and those on all the tables above it |
| `REMOVEFILTERS ()` | everything |

The smaller, the better. Take away only what you need to.

## The slicer trap
Now somebody picks 2026 in a slicer. The sales of that year were 2,400. What should "% of Total" show for cold coffee? 900 of 2,400, or 900 of 4,000?

@art matrix
{"title":"Two answers to two questions","slicer":[["Year","2026"]],"head":["Product","Total Sales","REMOVEFILTERS (Products)","REMOVEFILTERS ()"],"rows":[["Masala Chai","700","29.2%","17.5%"],["Cold Coffee","900","37.5%","22.5%"],["Samosa","300","12.5%","7.5%"],["Sandwich","500","20.8%","12.5%"]],"total":["Total","2,400","100.0%","60.0%"],"hot":[[1,2],[4,3]]}
The right column adds up to 60% only. It compares one year with two.
@end

The first one leaves the year alone, so it's a share *of 2026*. That's nearly always what people want.

## ALLSELECTED: what the visitor sees
Another case. The visitor picks only *Masala Chai* and *Cold Coffee* in a slicer. The table has two rows. Should they show 30% and 30%, or 50% and 50%?

```dax-measure
% of Visible = DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALLSELECTED ( Products ) ) )
```

@art matrix
{"title":"Two products were chosen","slicer":[["Product","Masala Chai or Cold Coffee"]],"head":["Product","Total Sales","% of Total","% of Visible"],"rows":[["Masala Chai","1,200","30%","50%"],["Cold Coffee","1,200","30%","50%"]],"total":["Total","2,400","60%","100%"],"hot":[[2,3]]}
ALLSELECTED removes the filter of the row, but keeps the choice in the slicer.
@end

@art compare
{"left":{"title":"REMOVEFILTERS","sub":"Compare with the whole world","points":["The slicer is ignored","Shares of the whole business","May add up to less than 100%"]},"right":{"title":"ALLSELECTED","sub":"Compare with what you see","points":["The slicer counts","Always adds up to 100%","What most visitors expect"]}}
Neither is wrong. Ask the person who will read the report.
@end

## The share inside a group
How important is the samosa *among the snacks*? Remove only the filter on the product, and leave the one on the category:

```dax-measure
% of Category = DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], REMOVEFILTERS ( Products[Product] ) ) )
```

@art matrix
{"title":"Inside each category","head":["Category, Product","Total Sales","% of Category"],"rows":[["Drinks: Masala Chai","1,200","50.0%"],["Drinks: Cold Coffee","1,200","50.0%"],["Snacks: Samosa","600","37.5%"],["Snacks: Sandwich","1,000","62.5%"]],"hot":[[2,2],[3,2]]}
Each category is a pizza of its own.
@end

If there are many columns, turn it around with `ALLEXCEPT`: remove everything on this table, *except* the category.

```dax-measure
Category Sales = CALCULATE ( [Total Sales], ALLEXCEPT ( Products, Products[Category] ) )
```

::: ask What's the difference, then?
In the table above, none. But suppose a visual shows only products, without categories. Then there's no filter on the category to leave alone, and both give the total of everything. If you want the category's sales even there, write `CALCULATE ( [Total Sales], REMOVEFILTERS ( Products ), VALUES ( Products[Category] ) )`.
:::

::: mistake
`REMOVEFILTERS ( Dates[Month] )` doesn't work, and the share is always 100%? Your months are sorted by another column, *MonthNo*. The visual silently filters on both. Remove both: `REMOVEFILTERS ( Dates[Month], Dates[MonthNo] )`.
:::

## Which one do I take?
@art graph
{"nodes":["Share of what?","Of everything, always","Of what the visitor chose","Of its own group","Remove filters on the table","ALLSELECTED","Remove the filter on one column"],"links":[[0,1,""],[0,2,""],[0,3,""],[1,4,""],[2,5,""],[3,6,""]]}
Ask the question in words first. Then the function is easy.
@end

### A "stupid" question: why does my percentage always say 100%?
Because you're dividing Indore by Indore. Below the line you need *everybody*, so the filter has to go there. That's what `REMOVEFILTERS` is for.

## Check yourself
::: ask What does `REMOVEFILTERS ( Products )` do to a slicer on the year?
Nothing. The year is in another table, so that filter stays.
:::
::: ask Your percentages add up to 60%. What happened?
The lower number ignores a slicer that the upper number obeys. Use ALLSELECTED, or remove fewer filters.
:::
::: try Write the share of each city in the total sales. What does Bhopal get?
`DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], REMOVEFILTERS ( Shops ) ) )`. Bhopal: 900 / 4,000 = 22.5%.
:::

::: remember
A share needs the whole. REMOVEFILTERS shows you the whole, ALLSELECTED the whole that's on the screen. Remove as little as possible.
:::
