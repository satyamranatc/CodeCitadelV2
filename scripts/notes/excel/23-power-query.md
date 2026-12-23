# Power Query: Clean Once, Never Again
part: Analysis
> The same dirty file comes every month. Record your cleaning steps one time, and then only press Refresh.
---
## The first Monday of every month
Three branches send you their files. You put them together, repair the names, throw out the doubles and turn text into dates. It takes two hours. Next month you do it all again, and the month after that.

**Power Query** is a tool inside Excel that remembers your steps. In the first month you click them. From the second month on, you press one button.

@art flow
{"items":[["Get","From a file, a folder, a website or a table"],["Clean","Step by step, and each step is written down"],["Load","The clean table lands in your sheet"],["Next month: Refresh","All steps run again on the new file"]],"back":"and again next month"}
The three steps have a famous name in the data world: ETL, for extract, transform, load.
@end

::: class
Normal cleaning is washing up by hand. Every day, every plate. Power Query is loading the dishwasher once and writing down the program. From then on, you only press Start.
:::

## Where you find it
**You need desktop Excel for this chapter.** On Windows: Excel 2016 or newer, on the **Data** tab under **Get & Transform Data**, with the button **Get Data**. Excel for Mac has it in Microsoft 365, with fewer sources.

The free Excel for the web, in which the pictures of these notes were taken, showed no Get Data button in December 2026. That's why this chapter has no screenshots. We'd rather leave a picture out than draw one that looks real.

No desktop Excel at home? Read the chapter anyway. The idea is asked in many interviews, and the same tool, with the same buttons, is in the free Power BI Desktop for Windows.

## Your first query
We take the messy list from the cleaning chapter.

1. Click into it. Data, **From Table/Range**. Say yes to the headers.
2. A new window opens: the **Power Query Editor**.

You see your table in the middle. On the right is a list called **Applied Steps**. That's the memory. Everything you click from now on becomes a line there.

## The clicks for the usual dirt
| Dirt | Click in the editor |
|---|---|
| Spaces in front or behind | Right-click the heading, Transform, **Trim** |
| Mixed capitals | Right-click, Transform, **Capitalize Each Word** |
| `Indor` instead of `Indore` | Right-click, **Replace Values** |
| Text instead of numbers | The small sign at the left of the heading, **Whole Number** |
| Dates from another country | The same sign, **Using Locale**, Date, English (India) |
| Double rows | Select the columns, right-click, **Remove Duplicates** |
| Empty rows | Home, Remove Rows, **Remove Blank Rows** |
| One column into two | Home, **Split Column** |

These are the same jobs as before, in the same order. Only this time somebody is writing them down.

One warning, because it's different from the sheet: in Power Query, **capital letters matter**. `Divya` and `divya` are two different words. So first capitalise, then remove the doubles.

## Applied Steps: a time machine
Click on an earlier step, and you see the table as it was then. Delete a step with the cross beside it, and it never happened. Undo isn't needed here.

@art pipe
{"items":[{"step":"Source","say":"the raw table","things":["8 rows"]},{"step":"Trimmed Text","say":"spaces gone","things":["8 rows"]},{"step":"Capitalized Each Word","say":"asha verma becomes Asha Verma","things":["8 rows"]},{"step":"Removed Duplicates","say":"Divya only once","things":["7 rows"]}]}
Read the list from top to bottom, and you know exactly what was done. No colleague has to ask you.
@end

Behind each step stands a line in a language called **M**. You can look at it under **Advanced Editor**. You don't have to write it.

## Back to the sheet
Home, **Close & Load**. The clean table appears on a new sheet, in green stripes. The old list is still there and hasn't changed. Power Query never touches the source.

Change something in the old list. Then right-click the green table and choose **Refresh**. All steps run again.

## A whole folder at once
This is where people fall in love. The branches put their files into one folder: `jan-palasia.xlsx`, `jan-rajwada.xlsx` and so on.

Data, Get Data, From File, **From Folder**. Choose the folder, then **Combine & Transform**. Excel puts all files below each other, and even adds a column with the name of the file.

Next month you put three new files into the folder and press Refresh. That's all.

::: mistake
One branch renames its column from `Amount` to `Amt`, and the refresh stops with an error. The steps look for the names they know. Agree with everyone on one form, and don't change the headings.
:::

## Joining two tables
**Append** puts tables *below* each other: January under February. **Merge** puts them *beside* each other, and matches them by a column: sales and prices, by item. It's XLOOKUP for whole tables, without a formula.

@art compare
{"left":{"title":"Append","sub":"More rows","points":["Same columns","January + February","Like a second page"]},"right":{"title":"Merge","sub":"More columns","points":["One common column","Sales + price list","Like XLOOKUP"]}}
Longer or wider? That one question tells you which of the two you need.
@end

## When is it worth it?
Once: clean by hand, with formulas. The second time you do the same thing: Power Query. If the file is so big that Excel groans: Power Query as well, because it can add up the data before it reaches the sheet.

## Practice
::: ask What does the list Applied Steps do?
It records every change in order. You can look at each state, change or delete a step, and run them all again on new data.
:::
::: ask You remove duplicates in Power Query, and "Divya Rao" and "divya rao" both stay. Why?
Power Query makes a difference between capital and small letters. Capitalise the column first.
:::
::: ask Interview: what is Power Query, and what is it good for?
A tool in Excel and Power BI that gets data from many sources, cleans and combines it in recorded steps, and loads the result. Its strength is repetition: a refresh runs all the steps again on new data.
:::
::: ask Interview: Merge or Append?
Append stacks tables with the same columns, so you get more rows. Merge joins tables by a matching column, so you get more columns.
:::
::: try If you have desktop Excel: load the sheet Messy, clean the names and the cities, remove the double row, and load it. Then add a new customer to the old list and refresh.
Trim, Capitalize Each Word, Replace Values from Indor to Indore, Remove Duplicates, Close & Load. After the refresh, the new customer is in the clean table, already cleaned.
:::

### A "stupid" question: is this programming? I'm afraid of it.
You click, and it writes down what you clicked. That's all. Next month it does it by itself. If that's programming, then you can program now. *Mubarak ho.*

::: remember
Do it once: formulas. Do it twice: **Power Query**. The source is never touched, and every step is written down.
:::
