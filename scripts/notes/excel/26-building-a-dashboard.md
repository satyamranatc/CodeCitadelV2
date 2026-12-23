# Building a Dashboard
part: Finish
> One page, the most important numbers, two or three charts and a slicer. And the thinking that comes first.
---
## What is it, really?
A **dashboard** is one page on which somebody sees in ten seconds how things are going. The word comes from the car. Speed, fuel, a red lamp when something's wrong. Not the temperature of each screw.

::: class
Imagine your car showed you 40 dials, all in different colours. You'd drive into the next tree. The engineer chose three, because you have to look at the road. You're now that engineer.
:::

## Paper first
Close Excel. Take a pen, and answer four questions:

1. **Who** looks at it? The owner? The branch manager?
2. **What decision** do they make with it? If no decision hangs on a number, it doesn't belong there.
3. **Which three to five numbers** do they need for that?
4. **How often?** Every day, every month?

Then draw boxes on the paper. It takes five minutes, and saves you an evening.

@art cellgrid
{"head":false,"rows":[["Title: what, and from when to when","","",""],["Sales","Profit","Orders","Slicer"],["The most important chart","","Second chart",""],["","","",""],["Small table with details","","",""]],"on":["A1"],"soft":["A2:C2"],"gold":["D2"]}
A plan that nearly always works. The most important thing stands at the top left, because that is where eyes begin.
@end

## Four sheets, four jobs
@art flow
{"items":[["Raw","The data as it came. Nobody touches it"],["Clean","The same data, washed, as a table"],["Pivots","The PivotTables that add things up"],["Dashboard","Only what the reader should see"]]}
Don't build everything on one page. When something is wrong, you know in which room to look.
@end

## Build it, step by step
We use the shop from the big project in the next chapter: three branches of a stationery shop, 300 orders from April to June 2026.

**Step 1.** Make a PivotTable: branch in Rows, `Paid` and `Profit` in Values.

@art shot
{"shot":"project-pivot","alt":"A PivotTable with Paid and Profit for three branches. Clean branch, Paid and Profit are ticked in the field list.","marks":[[768,664,"Branch goes into Rows."],[768,726,"Paid and Profit go into Values."],[237,439,"125,781 rupees paid, 31,382 rupees profit."]]}
Three ticks. In the next chapter you make these columns yourself, from the raw data.
@end

**Step 2.** Click into it. Insert, column chart. Pull the chart to the right side.

**Step 3.** Click into the PivotTable. Insert, Slicer, tick `Category`. Put it below the table.

**Step 4.** Write a title in A1, and give the chart a title that says the message.

**Step 5.** View tab, take the tick away from **Gridlines**. This one click makes a sheet look like a report.

@art shot
{"shot":"dashboard","alt":"A small dashboard: title, a table with paid and profit by branch, a slicer for category and a chart with the title Vijay Nagar sells well but keeps the least.","marks":[[350,230,"The title says what it is and for which time."],[1012,272,"The chart title says the message."],[310,530,"The slicer lets the reader ask questions."],[456,98,"Gridlines are off. See how calm the page is."]]}
Built in the free Excel for the web, in about five minutes. No formula, no code.
@end

Now click on Bags:

@art shot
{"shot":"dashboard-bags","alt":"The slicer is on Bags. The table shows 66405 paid and 15060 profit, and the chart has changed.","marks":[[299,478,"Only Bags."],[434,402,"Table and chart have both changed."]]}
Bags bring 66,405 of 125,781 rupees, more than half. With one click you see it for each branch.
@end

Look at the title of the chart, though. It still says the same sentence, and for bags it's still true. A fixed title is a promise. Check that it holds for every button of your slicer, or make it more careful.

## Big numbers at the top
The three figures at the top are called **KPIs**, key performance indicators. They're normal cells with a large font. They may point at the PivotTable:

`=GETPIVOTDATA("Paid",Pivots!$A$3)`

Excel writes this formula by itself when you type `=` and click on a number in a PivotTable. It finds the grand total even when the table grows. The names inside depend on your own table, so let Excel write them.

A number alone says little. 125,781, is that good? Give it a neighbour: last quarter, or the goal. "125,781, goal 120,000" says something.

## Rules of the calm page
- **One page.** If you have to scroll, it's a report, not a dashboard.
- **Three charts at most.** The fourth one takes attention away from the first.
- **Two colours**, grey and one more. Red only for "do something".
- **Edges in line.** Hold **Alt** while you move a chart in desktop Excel, and it snaps to the cells.
- **Round.** 1.26 lakh is easier to read than 1,25,781.00.
- **Say from when.** "As of 30 June 2026" belongs on every dashboard.

::: mistake
Putting in everything you have, because you worked so hard for it. The reader pays for each extra chart with attention. Your best work is what you leave out.
:::

## The last five minutes
1. Data, **Refresh All**.
2. Clear all slicers.
3. Compare the totals with the clean list: `=SUM(Orders[Paid])` must be the same number.
4. Show it to somebody who doesn't know it. Say nothing. Ask: "What do you see?"
5. Protect the sheet, but allow the use of PivotTables, or the slicers stop working.

If they say your message in their own words, you're done. If they ask "what does this mean?", the page has to answer, not you.

## Practice
::: ask Which question comes first when you build a dashboard?
Who will use it, and which decision will they make with it?
:::
::: ask The dashboard shows other numbers than the list. What do you check?
Whether the PivotTables were refreshed, whether a slicer or a filter is on, and whether the PivotTable covers all the rows.
:::
::: ask Interview: how do you build a dashboard in Excel?
Clear up the question and the reader. Clean the data and make it a table. Build PivotTables on a separate sheet. Add a few charts and slicers on one page. Connect the slicers to all PivotTables. Check the totals, and test it with a user.
:::
::: ask Interview: what is a KPI?
A key performance indicator: a number that shows how well an important goal is being reached, such as profit margin or orders delivered on time. It needs a goal or a comparison to have a meaning.
:::
::: try Build the dashboard of this chapter with a second slicer for Item. Which single item brings the most money?
School bags, with 38,430 rupees. Lunch boxes follow with 27,975.
:::

### A "stupid" question: how many charts belong on it?
As many as somebody can take in during ten seconds. That's three or four. If you can't decide what to leave out, ask what your boss will *do* with it.

::: remember
Who, which decision, which three numbers. Paper first. And the best chart is the one you **left out**.
:::
