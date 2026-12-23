# Recipes, Project and Interview Questions
> The twenty formulas you'll use again and again, one complete report to build, and the questions interviewers ask.
---
Your grandmother has a recipe book. Next to the best ones there's a stain. She doesn't cook from the page any more, she only looks: "How much hing was it?" Get stains onto this page.

## The recipe book
Change the names, and they'll fit your own model.

### Basics
| I want | Formula |
|---|---|
| Total | `SUM ( Sales[Amount] )` |
| Number of orders | `COUNTROWS ( Sales )` |
| Different customers | `DISTINCTCOUNT ( Sales[CustomerID] )` |
| Amount times price | `SUMX ( Sales, Sales[Qty] * RELATED ( Products[Price] ) )` |
| A safe division | `DIVIDE ( [Profit], [Total Sales] )` |

### Filters
| I want | Formula |
|---|---|
| Only one group | `CALCULATE ( [Total Sales], Products[Category] = "Drinks" )` |
| Everything, without this table's filters | `CALCULATE ( [Total Sales], REMOVEFILTERS ( Products ) )` |
| Share of what's visible | `DIVIDE ( [Total Sales], CALCULATE ( [Total Sales], ALLSELECTED ( Products ) ) )` |
| How many are above the goal | `COUNTROWS ( FILTER ( VALUES ( Shops[Shop] ), [Total Sales] > 1000 ) )` |
| Average per shop | `AVERAGEX ( VALUES ( Shops[Shop] ), [Total Sales] )` |

### Time
| I want | Formula |
|---|---|
| Since January | `TOTALYTD ( [Total Sales], Dates[Date] )` |
| Since April | `TOTALYTD ( [Total Sales], Dates[Date], "3/31" )` |
| Last year | `CALCULATE ( [Total Sales], SAMEPERIODLASTYEAR ( Dates[Date] ) )` |
| Last month | `CALCULATE ( [Total Sales], DATEADD ( Dates[Date], -1, MONTH ) )` |
| The last 30 days | `CALCULATE ( [Total Sales], DATESINPERIOD ( Dates[Date], MAX ( Dates[Date] ), -30, DAY ) )` |

### Lists and texts
| I want | Formula |
|---|---|
| Rank | `RANKX ( ALL ( Products ), [Total Sales] )` |
| Sales of the top 3 | `CALCULATE ( [Total Sales], TOPN ( 3, ALL ( Products ), [Total Sales] ) )` |
| What was chosen | `SELECTEDVALUE ( Shops[City], "all cities" )` |
| Names in one line | `CONCATENATEX ( Products, Products[Product], ", " )` |
| Several conditions | `SWITCH ( TRUE (), S >= 1200, "Star", "Push" )` |

## How to turn a question into DAX
@art flow
{"items":[["1. Say it in words","How much did drinks grow in Indore compared with last year?"],["2. What is calculated?","Sales, so [Total Sales]"],["3. Which filters come from the report?","City and month: the visual does that"],["4. Which filters must I change?","Category = Drinks, and the time: last year"],["5. Build small bricks","Drinks Sales, Drinks LY, Drinks Growth %"]]}
If you can do step 4, you can do DAX.
@end

```dax-measure
Drinks LY = CALCULATE ( [Drinks Sales], SAMEPERIODLASTYEAR ( Dates[Date] ) )
```

```dax-measure
Drinks Growth % = DIVIDE ( [Drinks Sales] - [Drinks LY], [Drinks LY] )
```

For all shops in 2026: 1,600 compared with 800, that's 100% more.

## Project: the tea shop report
One page that answers the owner's five questions:

| Question | Visual | Measures |
|---|---|---|
| How are we doing? | four cards | Total Sales, Profit %, Orders, Growth % |
| Is it getting better? | columns and a line by month | Total Sales, Sales LY |
| What sells? | bars, sorted | Total Sales, % of Total, Rank |
| Which shop needs help? | table with colours | Total Sales, Growth %, Growth Arrow |
| Are we reaching the goal? | gauge or bars | Total Sales, Goal, Reached % |

Slicers on top: year (single select), city, category.

### Check it before you show it
@art matrix
{"title":"These numbers must come out","slicer":[["Year","2026"]],"head":["Shop","Total Sales","Sales LY","Growth %"],"rows":[["Vijay Nagar","1,100","800","38%"],["Palasia","1,000","200","400%"],["MP Nagar","300","600","-50%"]],"total":["Total","2,400","1,600","50%"],"hot":[[2,3]]}
Overall it looks wonderful: plus 50%. But MP Nagar has lost half its sales, and that's what the owner needs to know.
@end

::: class
A doctor doesn't only say "on average, all the patients are fine". She looks at each one. A good report leads the eye to the one who needs help.
:::

Then use your own data: the fees of your institute, your mobile phone bills, the matches of your cricket team. With your own numbers you'll notice every mistake at once.

### A "stupid" question: can I just copy the recipes?
Yes, that's what they're there for. But read each one aloud before you use it, like a sentence: "Sales, but for last year." If you can say it, you've understood it.

## Interview questions
Say the answer aloud before you open it.

::: ask What is the difference between a calculated column and a measure?
A column is calculated for each row when the data is loaded, and is stored. A measure is calculated when a visual needs it, with its filters, and isn't stored. Columns for slicing, measures for numbers.
:::
::: ask Explain row context and filter context.
Row context: DAX is on one particular row and can read its columns. It filters nothing. Filter context: the set of filters that decides which rows are there at all. It comes from the visual, the slicers and CALCULATE.
:::
::: ask What does CALCULATE do?
It changes the filter context and calculates an expression in it. Filters on the same column are replaced, others are added. In a row context it also turns the row into filters.
:::
::: ask What is context transition?
CALCULATE turns the current row into filters. Every measure has an invisible CALCULATE, so it happens with a measure in an X function or in a calculated column too.
:::
::: ask ALL, ALLSELECTED, ALLEXCEPT?
ALL removes the filters of a table or column. ALLSELECTED removes only those from inside the visual and keeps the slicers. ALLEXCEPT removes all of a table except the columns you name.
:::
::: ask SUM or SUMX?
SUM adds up one column. SUMX goes through a table row by row, calculates something in each, and adds that up.
:::
::: ask Why do you need a date table?
Time functions need a calendar without holes. It also gives you one place for year, month and financial year, and can filter several fact tables at once.
:::
::: ask The total in a table doesn't match the rows. Why?
The total is calculated again with fewer filters, not added up. If it must be the sum, use SUMX over VALUES of the things in the rows.
:::
::: ask VALUES or DISTINCT?
Both give the different values that are visible. VALUES also shows the extra blank row, if a value in the fact table is missing in the dimension.
:::
::: ask How do you make a slow report quicker?
First measure with Performance analyzer. Then the model: a star, fewer columns. Then the DAX: filter columns instead of tables, use variables. And fewer visuals on the page.
:::

## Your next four weeks
@art years
{"items":[["Week 1","Chapters 1 to 5","Build the tea shop. Ten measures of your own"],["Week 2","Chapters 6 to 10","Name the filters of twenty numbers. CALCULATE every day"],["Week 3","Chapters 11 to 14","Date table, last year, ranking. With your own data"],["Week 4","The project","One page. Show it to somebody, and only listen"]]}
Half an hour a day is better than five hours on Sunday.
@end

::: mistake
Learning 250 functions by heart. With fifteen you can do most of what a company needs. It's not the functions that are difficult, it's the filter context. Practise that.
:::

::: remember
Which filters are there, and which do I have to change? Ask that, and DAX becomes easy.
:::
