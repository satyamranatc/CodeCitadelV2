# Your First Chart
part: Charts
> From three numbers to a picture that everybody in the room understands. And how to make it say something.
---
## Why a picture?
Read this: 6,320, 10,585, 16,620. Which one is the biggest, and by how much? You have to think. Now look:

@art bars
{"items":[["Palasia",6320,"₹6,320"],["Rajwada",10585,"₹10,585"],["Vijay Nagar",16620,"₹16,620"]]}
Your eye sees it in half a second: Vijay Nagar sells more than twice as much as Palasia.
@end

A chart is for people who don't have time to read your table. That's nearly everyone.

## Three clicks
1. Select the names **and** the numbers. Here the small report from the SUMIFS chapter.
2. Open the **Insert** tab.
3. Click the column chart.

@art shot
{"shot":"insert-tab","alt":"The Insert tab with PivotTable, Table, Forms, Pictures, several chart buttons, Slicer and Link.","marks":[[616,108,"Columns, to compare."],[667,108,"A line, for time."],[767,108,"A pie, for parts of a whole. Use it rarely."],[846,108,"The small arrow shows all the others."]]}
In desktop Excel, Recommended Charts stands here too. It looks at your data and makes suggestions.
@end

@art shot
{"shot":"column-chart","alt":"A column chart with Palasia, Rajwada and Vijay Nagar over the sales list. A new Chart tab is open.","marks":[[935,83,"A new tab called Chart. It is only there while the chart is selected."],[656,308,"The title. It says nothing yet, and we change that next."],[960,262,"The cells the chart uses have coloured borders."]]}
The chart floats above the cells. Pull it to a free place, and pull at the corners to change its size.
@end

The chart is alive. Change a sale, and the column grows or shrinks.

::: class
A table is a recipe with all the grams. A chart is the photo of the finished cake. You need the recipe to bake. But the photo is what makes people hungry.
:::

## The parts have names
| Part | What it does |
|---|---|
| **Title** | says what we see |
| **Axis** | the line at the bottom with the names, and the one on the left with the numbers |
| **Series** | one group of numbers, in one colour |
| **Legend** | explains the colours |
| **Data labels** | the number written on the column |
| **Gridlines** | thin lines that help you to compare |

You find all of them on the **Chart** tab. In desktop Excel there's also a **+** beside the chart, with a tick for each part.

## A title that says something
"Chart Title" is an empty shop sign. "Sales by area" is better. The best title is the *answer*:

@art compare
{"left":{"title":"Sales by area","sub":"A label","points":["What am I looking at?","The reader has to find the point"]},"right":{"title":"Vijay Nagar brings half of our sales","sub":"An answer","points":["What should I see?","The reader has it already"]}}
16,620 of 33,525 is 49.6 percent, so nearly half. Check the sentence before you write it above a chart.
@end

Click the title and write. On the web it's Chart tab, **Chart Title**, **Edit Chart Title**.

## Four steps to a clean chart
1. **One series? Then delete the legend.** It says "Series1" and helps nobody. Click on it and press Delete.
2. **Write the numbers on the columns** with data labels. Then you can delete the lines and the left axis.
3. **Sort the data** from big to small first. Then the columns stand like steps.
4. **One colour for all**, and a strong one only for the column you talk about.

::: mistake
Selecting the total row as well. Then a giant column called Total stands beside the three branches and makes them look like dwarfs. Select only the parts, never the whole.
:::

## A line, for time
The six months of the shop. Months have an order, so we connect them.

@art shot
{"shot":"line-chart","alt":"A line chart of monthly sales. It starts at 11055 in January, falls to 3705 in February and stays between 3700 and 5400."}
January was high, then sales fell to a third. The first question of every analyst is: what happened in January?
@end

Maybe a festival, maybe a big order, maybe a mistake in the data. The chart doesn't tell you the reason. It tells you where to look.

## Change it afterwards
- **Another kind:** Chart tab, choose another picture. The data stays.
- **Rows and columns the wrong way round:** Chart tab, **Switch Row/Column**.
- **Other data:** Chart tab, **Select Data**. Or pull the coloured borders in the sheet.
- **New rows should appear by themselves:** build the chart on a *table* (Ctrl T).

## Take it with you
Click on the edge of the chart, Ctrl C, then Ctrl V in Word or PowerPoint. In desktop Office you can choose whether it stays linked to the Excel file. For a report that must not change any more, paste it as a **picture**.

## Practice
::: ask Your chart shows the years 2023, 2024 and 2025 as columns instead of on the axis. Why?
Excel takes the years for numbers that should be drawn. Leave the heading above the years empty, or set the years under Select Data as the axis labels.
:::
::: ask Why build a chart on a table and not on a range?
The table grows with new rows, and the chart grows with it. With a range you'd have to change the data by hand.
:::
::: ask Interview: what makes a good chart title?
It says the main message, not only the topic. "Sales fell by two thirds in February" is better than "Monthly sales". And it must be true for the data shown.
:::
::: try Make a column chart of your own expenses, sorted, without a legend, with numbers on the columns and a title that is a sentence.
For the example: Rent 8000, Food 4500, Travel 1200, Fun 1000, Phone 299. The title could be "Rent takes more than half of my money", because 8000 of 14,999 is 53%.
:::

### A "stupid" question: must every table get a chart?
No. Three numbers in one sentence are often better: "Vijay Nagar sells more than twice as much as Palasia." A chart earns its place when you can see in it what you'd overlook in the table.

::: remember
Select names and numbers, Insert, chart. Then: no legend for one series, sorted, and a title that **answers**.
:::
