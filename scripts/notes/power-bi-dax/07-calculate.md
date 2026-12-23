# CALCULATE
> The most important function in DAX: change the filters, then calculate. Adding, replacing, several conditions, and the surprise with KEEPFILTERS.
---
## "Show me only the drinks, please"
You want a card with the sales of drinks, next to the total. No slicer, just a fixed number. So you need to *change the filters yourself*. There's one function that can do that:

```dax-measure
Drinks Sales = CALCULATE ( [Total Sales], Products[Category] = "Drinks" )
```

@art tokens
{"unit":"part","lines":[{"name":"CALCULATE","items":[["CALCULATE","change filters, then"],["[Total Sales]","calculate this"],["Category = \"Drinks\"","with this filter"]]}]}
What you calculate stands first. The filters come after it, as many as you like.
@end

It reads like a sentence: *calculate the total sales, where the category is drinks*.

@art calc
{"from":[["City","Indore"]],"change":[["add","Category = Drinks"]],"to":[["City","Indore"],["Category","Drinks",true]],"result":"1,800"}
The visual says Indore, you add Drinks, and both count.
@end

@art matrix
{"title":"Next to each other","head":["City","Total Sales","Drinks Sales"],"rows":[["Bhopal","900","600"],["Indore","3,100","1,800"]],"total":["Total","4,000","2,400"]}
One visual, and two columns with different filters. That's what CALCULATE is for.
@end

::: class
You're wearing sunglasses, and everything looks brown. That's the filter of the visual. CALCULATE lets you change the glasses for one moment, look once, and put the old ones back.
:::

## Add or replace?
Now comes the point where many people get stuck. What does *this* measure show in a table by city?

```dax-measure
Indore Sales = CALCULATE ( [Total Sales], Shops[City] = "Indore" )
```

@art matrix
{"title":"A surprise","head":["City","Total Sales","Indore Sales"],"rows":[["Bhopal","900","3,100"],["Indore","3,100","3,100"]],"total":["Total","4,000","3,100"],"hot":[[0,2]]}
In the row for Bhopal stands the number of Indore!
@end

The rule is simple:

- Is there **already a filter on the same column**? Then yours **replaces** it.
- Is it **another column**? Then both count.

@art calc
{"from":[["City","Bhopal"]],"change":[["swap","City: Bhopal goes, Indore comes"]],"to":[["City","Indore",true]],"result":"3,100"}
The same column has room for one filter only. The new one pushes the old one out.
@end

That isn't a mistake, it's useful. "Compare each shop with Vijay Nagar" works in exactly this way.

### KEEPFILTERS: stay polite
If you don't want to push anything out, say so:

```dax-measure
Indore Only = CALCULATE ( [Total Sales], KEEPFILTERS ( Shops[City] = "Indore" ) )
```

@art matrix
{"title":"With and without KEEPFILTERS","head":["City","Indore Sales","Indore Only"],"rows":[["Bhopal","3,100",""],["Indore","3,100","3,100"]],"total":["Total","3,100","3,100"],"hot":[[0,2]]}
Bhopal and Indore at the same time? No shop is both, so it's blank.
@end

## Several conditions
With a comma, all of them must be true:

```dax-measure
Indore 2026 = CALCULATE ( [Total Sales], Shops[City] = "Indore", Dates[Year] = 2026 )
```

That's 2,100. (The table `Dates` comes in chapter 12.) For "one or the other" in the same column, use `IN`:

```dax-measure
Chai and Samosa = CALCULATE ( [Total Sales], Products[Product] IN { "Masala Chai", "Samosa" } )
```

| You want | You write |
|---|---|
| this **and** that | a comma, or `&&` |
| this **or** that, same column | `IN { "a", "b" }` |
| this **or** that, two columns of one table | `\|\|` between them |
| everything **except** | `<>`, or `NOT ... IN` |
| more than | `Sales[Amount] >= 400` |

```dax-measure
Big Order Sales = CALCULATE ( [Total Sales], Sales[Amount] >= 400 )
```

@art rows
{"filters":[["Amount",">=400"]],"show":["Product","City"]}
Three orders pass. A filter can look at numbers just as well as at names.
@end

## What you may not write
```dax-measure
Wrong = CALCULATE ( [Total Sales], [Total Sales] > 1000 )
```

This is refused. A simple condition needs a **column** on its left side, because DAX must know which values to keep. A measure isn't a column. If you want "only products with more than 1,000", you must say *which things* to check one by one. That's FILTER, in chapter 9.

::: mistake
`CALCULATE ( SUM ( Sales[Amount] ) )` around everything, "because the internet does it". Without a filter it changes nothing in a normal measure. (It does something very special in a row context, though. See chapter 10.)
:::

## In which order does it work?
@art flow
{"items":[["1. It takes the filters of the visual","City = Bhopal"],["2. It applies your changes","City = Indore pushes Bhopal out"],["3. Then it calculates","[Total Sales] for Indore"]]}
The first part is calculated last. Read CALCULATE from the filters to the front.
@end

### A "stupid" question: everybody says CALCULATE is difficult. Is it?
The idea isn't: "Work this out, but look through a different window." What's difficult is noticing which window you had *before*. Take a piece of paper. Really.

## Check yourself
::: ask What does CALCULATE do, in one sentence?
It changes the filter context, and then calculates an expression in it.
:::
::: ask A table shows categories. The measure is `CALCULATE ( [Total Sales], Products[Category] = "Drinks" )`. What stands in the row Snacks?
2,400, the sales of drinks. The filter on the same column was replaced.
:::
::: try Write a measure for the share of drinks in the total sales.
`Drinks % = DIVIDE ( [Drinks Sales], [Total Sales] )`. On a card: 60%. For Bhopal: 66.7%, for Indore: 58.1%.
:::

::: remember
CALCULATE changes the filters first and calculates afterwards. Same column: replace. Other column: add. KEEPFILTERS: never replace.
:::
