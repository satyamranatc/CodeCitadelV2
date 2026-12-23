# Rows, Columns, and a Sheet That Is Easy to Read
part: First steps
> Put in a forgotten row, make columns wide enough, and use bold and colour with a reason.
---
## Something is always forgotten
Your list is finished, and then you remember the electricity bill. It should stand between Food and Travel. No need to type everything again.

Right-click on the **row number**, not on the cell. A menu opens.

@art shot
{"shot":"right-click-row","alt":"The menu after a right click on row number 4, with Insert 1 Row Above, Insert 1 Row Below and Delete Row 4.","marks":[[13,298,"Right-click on the number of the row. Here it was row 4."],[292,453,"Puts an empty row above. All the others move down by one."],[292,535,"Takes the whole row away, with everything in it."],[292,575,"Only empties the row. The row itself stays."]]}
For columns it is the same. Right-click on the letter, and the new column comes in on the left.
@end

::: class
Deleting a row is taking a student out of the line, and everybody moves up. Clearing a row is asking the student to go home but keeping the empty place.
:::

## Help, it only shows #####
Nothing is broken. The column is too narrow for the number, and Excel would rather show nothing than half a number. Half a salary would be a dangerous thing to print.

@art compare
{"left":{"title":"Column too narrow","sub":"What you see","points":["Numbers and dates: #####","Words: cut off by the next cell"]},"right":{"title":"Column wide enough","sub":"After one click","points":["8,000","Toothpaste, not Toothpas"]}}
The number was there all the time. Only the window was too small.
@end

The quick way in desktop Excel: put the mouse on the line between two column letters and double-click. The column becomes exactly as wide as it has to be.

There's also a button, and in Excel for the web it's the surest way. First select the columns. Then:

@art shot
{"shot":"autofit","alt":"The three dots at the end of the Home tab are open, then Format, then Auto-fit Column Width.","marks":[[1191,99,"On the Home tab, open the three dots at the end. In a wide window you see Format straight away."],[1141,650,"Point at Format."],[675,428,"Auto-fit Column Width makes every selected column just wide enough."]]}
Before and after are in the next two pictures. The content is the same in both.
@end

@art shot
{"shot":"messy-narrow","alt":"A list whose columns are too narrow. Names and phone numbers are cut off."}
Before: names and phone numbers are cut off.
@end

@art shot
{"shot":"messy-wide","alt":"The same list with columns that fit. Every name and phone number can be read."}
After: the same list, and now you can read it.
@end

## Bold and colour
Select the header row and press **Ctrl B** for bold. Then give it a light background, with the small paint bucket on the Home tab.

@art shot
{"shot":"fill-colour","alt":"The header row is selected and bold. The list of fill colours is open under the paint bucket.","marks":[[32,214,"Select first. Here it is A1 to B1, the header row."],[491,105,"B makes it bold."],[597,105,"The small arrow next to the bucket opens the colours. The A beside it colours the letters."],[871,256,"Take a pale one from the second row. Dark letters stay easy to read on it."]]}
Choose first, then press the button. It is the same order for everything in Excel.
@end

Three rules that make a sheet look like it was made by a professional:

1. **One colour for headings**, and maybe one more for what matters. Not seven.
2. **Numbers on the right, words on the left**, headings on the same side as what stands under them.
3. **Leave some air.** Slightly higher rows are easier to read than more lines.

## When words are too long
**Wrap Text** on the Home tab breaks long text into two lines inside the cell. **Merge** makes one big cell out of several.

::: mistake
Merging cells inside your data because it looks nice. Afterwards sorting, filtering and PivotTables complain or go wrong. Merge only a title that stands far above the table, or better, don't merge at all.
:::

## One look for many cells
You made one cell beautiful and want the same for others. Click on it, click the small **paint brush** on the Home tab (Format Painter), and then click the other cell. Only the look goes over, not the content.

## Keep the headings in sight
Scroll down in a long list, and the headings are gone. Now you don't know whether 240 is a price or a quantity. **Freeze** the top row, and it stays.

@art shot
{"shot":"freeze-list","alt":"The View tab with the Freeze Panes list open, and Top Row in it.","marks":[[728,81,"Open the View tab."],[297,109,"Click Freeze Panes."],[272,229,"Top Row. From now on row 1 stays while the rest moves."]]}
To undo it, open the same list again. It then offers to unfreeze.
@end

## Several sheets in one file
At the bottom, the **+** adds a sheet. Double-click its name to change it. Use one sheet for one kind of thing: `Jan`, `Feb`, `Mar`, or `Sales`, `Prices`, `Report`.

Delete a sheet only if you're sure. In many versions of Excel, Ctrl Z does not bring a deleted sheet back.

## The golden shape of data
Remember this one for the rest of these notes. Good data looks boring:

@art compare
{"left":{"title":"Hard to use later","sub":"Made for the eye","points":["Empty rows between the groups","Two tables side by side","A total in the middle of the list","Merged cells"]},"right":{"title":"Easy to use later","sub":"Made for questions","points":["One header row","One row for one thing","One column for one kind of fact","No empty rows, no totals inside"]}}
Keep the list plain and make the report pretty. If you do both on one page, both get worse.
@end

## Practice
::: ask A cell shows #####. Is the number lost?
No. The column is only too narrow. Make it wider and the number is back.
:::
::: ask What is the difference between Delete Row and Clear Contents?
Delete Row takes the whole row out, and the rows below move up. Clear Contents only empties the cells, and the empty row stays.
:::
::: ask Interview: why should you avoid merged cells in a data table?
Because sorting, filtering, copying and PivotTables expect one value in each cell. Merged cells break that pattern and lead to errors.
:::
::: try Make a neat timetable for your week: days across the top, hours down the side, bold headings, one light colour.
Type `Monday` in B1 and pull it to the right. Type `9:00` and `10:00` in A2 and A3, select both and pull down. Then bold and a pale fill for row 1 and column A.
:::

### A "stupid" question: does ##### mean I've broken it?
No, the column's only too narrow. The number is still in there, unhurt. Double-click the line between the two letters at the top, and it breathes out.

::: remember
Select first, then click. One header row, one row for one thing, no merged cells in the data.
:::
