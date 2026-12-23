# Slicers and PivotCharts: Reports You Can Click
part: Analysis
> Buttons that filter, and a chart that answers. Now other people can play with your report without breaking it.
---
## A PivotTable with a remote control
Your report is ready. Your boss asks: "and only for atta?" You filter. "And tea?" You filter again. After the fifth question you'd like to hand them the remote control.

That's what a **slicer** is: a box with big buttons. One click on Atta, and everything shows only atta.

## First, the chart
Click into the PivotTable. Insert, column chart. Excel sees that it stands on a PivotTable, so it makes a **PivotChart**. It's tied to its table. Turn the table, and the chart turns too.

@art flow
{"items":[["The list","Sixty sales, as a table"],["The PivotTable","Adds up by area and category"],["The PivotChart","Draws what the PivotTable shows"],["The slicer","Decides which sales are let in"]]}
Each one stands on the shoulders of the one before. If the list is wrong, all four are wrong.
@end

## Then, the slicer
Click into the PivotTable again. **Insert**, **Slicer**. Tick the field that should get buttons.

@art shot
{"shot":"insert-slicer","alt":"The Insert Slicers box with a list of all fields.","marks":[[460,294,"Tick Item. You can tick several, and each one gets its own box."],[630,607,"OK."]]}
Take fields with few choices. A slicer for sixty dates would be a wall of buttons.
@end

@art shot
{"shot":"slicer-chart","alt":"A PivotTable, a chart with three colours for each area, and a slicer with eight items, all of them on."}
All buttons are blue, so everything is counted. The chart covers a part of the table here. Pull it to the side.
@end

Click on **Atta**:

@art shot
{"shot":"slicer-atta","alt":"Atta is chosen in the slicer. The table and the chart now show only atta: 3120, 1680 and 7920.","marks":[[1212,327,"One click. Only Atta is still coloured."],[447,368,"The table counts again: 12,720 for all of atta."],[782,277,"The chart follows, and so does its scale."],[1215,262,"The small funnel with the cross takes the filter away."]]}
One click, and table and chart have both changed. No formula, no menu.
@end

Several at once? Hold **Ctrl** and click, or switch on the small button with the ticks at the top of the slicer.

::: class
A normal filter is a light switch in the cellar. It works, but you have to go down to see whether it's on. A slicer is the switch beside the door, with a lamp in it. Everyone sees what's on, and everyone can use it.
:::

## Look at the scale
Compare the two pictures. In the first the highest line says 14,000, in the second 9,000. When you filter, Excel changes the scale so that the chart fills its place. So don't compare the *height* of columns before and after a click. Read the numbers.

## A timeline for dates
For dates, desktop Excel has a special one: PivotTable Analyze, **Insert Timeline**. You pull a bar over the months from March to May. The free web version can't add a new one. There, a slicer on a month column does the job.

## One slicer for several PivotTables
Your report has two PivotTables, one by area and one by month. The slicer moves only the first. Click it, and on the Slicer tab choose **Report Connections**. Tick all PivotTables that should listen.

It works when they're all built on the same data. If the button isn't in the web version, make this one setting in desktop Excel. It keeps working on the web afterwards.

## Slicers for normal tables
A slicer doesn't need a PivotTable. Click into any Excel table (Ctrl T), Insert, Slicer. It then filters the list itself. For people who are afraid of small arrows, it's a blessing.

## Make it tidy
- Pull table, chart and slicer beside each other, so that nothing is covered.
- In desktop Excel, the Slicer tab has a **Columns** box. With 4, eight buttons fill two short rows.
- Hide the grey field buttons on the PivotChart: right-click one, **Hide All Field Buttons on Chart**.
- Give the sheet the name `Report`, and put the PivotTables that nobody needs to see on another sheet.

::: mistake
Sending the report with a slicer still on Atta. The reader sees 12,720 and thinks it's the whole shop. Take all filters off before you send it, or write into the title which part is shown.
:::

## Practice
::: ask What is the difference between a slicer and a filter arrow?
Both filter. The slicer shows all choices as buttons, shows what is on, and can control several PivotTables and charts at once.
:::
::: ask Your slicer changes one PivotTable, but not the other. What do you do?
Click the slicer, Report Connections, and tick the second PivotTable. Both must come from the same data.
:::
::: ask Interview: what is a PivotChart, and how does it differ from a normal chart?
It's linked to a PivotTable. When you filter or turn the PivotTable, the chart changes with it. A normal chart is linked to a range of cells.
:::
::: try Build a report with sales by area, a chart, and a slicer for Category. Which area sells the most drinks?
Area in Rows, Amount in Values, column chart, slicer for Category. Click Drinks. Rajwada is in front with 4,560.
:::

### A "stupid" question: I changed a number, and the report doesn't care!
It isn't looking all the time. Right-click, *Refresh*. Like a newspaper: it's true as of printing.

::: remember
List, PivotTable, chart, slicer. In this order. And before you send it: **clear all filters**.
:::
