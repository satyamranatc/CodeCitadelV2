# Rows, Columns, and a Sheet That Is Easy to Read
part: First steps
> Put in a forgotten row, make columns wide enough, and use bold and colour with a reason.
---
Two students hand in the same homework. The same facts, the same numbers. One is on a clean page with a heading and some room between the lines. The other is written around the edges, with arrows and three pens. Which one would you like to correct at eleven at night?

A sheet is read by people. Often by tired people, and sometimes by you, half a year later. In this chapter the content doesn't change at all. Only the reading gets easier.

## Something is always forgotten
Your list is finished, and then you remember the electricity bill. It should stand between Food and Travel. No need to type everything again.

Right-click on the **row number**, not on the cell. A menu opens.

@art shot
{"shot":"right-click-row","alt":"The menu after a right click on row number 4, with Insert 1 Row Above, Insert 1 Row Below and Delete Row 4.","marks":[[13,298,"Right-click on the number of the row. Here it was row 4."],[292,453,"Puts an empty row above. All the others move down by one."],[292,535,"Takes the whole row away, with everything in it."],[292,575,"Only empties the row. The row itself stays."]]}
For columns it is the same. Right-click on the letter, and the new column comes in on the left.
@end

@art show
{"rows":[["Item","Amount"],["Rent","8000"],["Food","4500"],["Travel","1200"],["Phone","299"]],"steps":[{"say":"The electricity bill is missing. It should stand between Food and Travel."},{"say":"Right-click on row number 4, then Insert. Travel and everything below it moves down.","insert":4},{"say":"The new row is empty, and it waits for you.","set":{"A4":"Electricity","B4":"640"},"at":"B4"},{"say":"Clear Contents would only empty the cells. The place stays, like an empty chair.","set":{"A4":"","B4":""},"at":"A4","tag":{"A4":"empty chair"}},{"say":"Delete Row takes the chair away as well, and the others move up again.","cut":4}]}
Insert, clear, delete. Three words that beginners mix up, and now you've seen the difference.
@end

Need five new rows at once? Select five row numbers first, by pulling the mouse over them. Then right-click and insert. Excel puts in as many as you had selected.

What happens to your formulas? They move along. If your total was `=SUM(B2:B5)` and you put a row in the middle, it becomes `=SUM(B2:B6)` by itself. But look out at the edges. If you add a row *directly below* the last number, some versions don't notice that it belongs to the total. The safest place for a new row is always *between* two old ones. The safest way of all is a table, and it has its own chapter.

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

You can also pull that line with the mouse, as wide as you like. If you select several columns first and then pull one of them, all of them get the same width. That looks calm, and it's worth doing for columns that belong together, such as twelve months.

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

Why numbers on the right? Because then the ones stand under the ones, the tens under the tens, and the hundreds under the hundreds. Your eye sees at once which number is longer, and so which one is bigger. Centred numbers look sweet and hide exactly that.

Why so few colours? A colour is a voice. If one cell speaks, you listen. If thirty cells speak at once, you hear only noise. So keep the strong colour for the one thing the reader must not miss.

## When words are too long
**Wrap Text** on the Home tab breaks long text into two lines inside the cell. **Merge** makes one big cell out of several.

::: mistake
Merging cells inside your data because it looks nice. Afterwards sorting, filtering and PivotTables complain or go wrong. Merge only a title that stands far above the table, or better, don't merge at all.
:::

## One look for many cells
You made one cell beautiful and want the same for others. Click on it, click the small **paint brush** on the Home tab (Format Painter), and then click the other cell. Only the look goes over, not the content.

A small secret: *double-click* the brush, and it stays in your hand. Now you can paint ten places one after the other. Press Esc to put it down.

## Keep the headings in sight
Scroll down in a long list, and the headings are gone. Now you don't know whether 240 is a price or a quantity. **Freeze** the top row, and it stays.

@art shot
{"shot":"freeze-list","alt":"The View tab with the Freeze Panes list open, and Top Row in it.","marks":[[728,81,"Open the View tab."],[297,109,"Click Freeze Panes."],[272,229,"Top Row. From now on row 1 stays while the rest moves."]]}
To undo it, open the same list again. It then offers to unfreeze.
@end

And if both the headings on top *and* the names on the left should stay? Click on the cell B2 and choose **Freeze Panes**. Excel freezes everything above and everything to the left of the cell you stand in. That's the rule for every case: stand in the first cell that is allowed to move.

## Several sheets in one file
At the bottom, the **+** adds a sheet. Double-click its name to change it. Use one sheet for one kind of thing: `Jan`, `Feb`, `Mar`, or `Sales`, `Prices`, `Report`.

Delete a sheet only if you're sure. In many versions of Excel, Ctrl Z does not bring a deleted sheet back.

## The golden shape of data
Remember this one for the rest of these notes. Good data looks boring:

@art compare
{"left":{"title":"Hard to use later","sub":"Made for the eye","points":["Empty rows between the groups","Two tables side by side","A total in the middle of the list","Merged cells"]},"right":{"title":"Easy to use later","sub":"Made for questions","points":["One header row","One row for one thing","One column for one kind of fact","No empty rows, no totals inside"]}}
Keep the list plain and make the report pretty. If you do both on one page, both get worse.
@end

Let's look at the wrong one more closely, because nearly every office has such a sheet. Somebody writes `Palasia` in bold, then five sales, then a total, an empty row, then `Rajwada`, five sales, a total. It looks tidy on paper. But now ask it: "What was the biggest sale?" You can't sort, because the headings and totals would fly into the middle. You can't filter by branch, because the name of the branch stands only once, above the group, and not in each row.

The cure is one more column. Write the branch *into every row*. Yes, it repeats itself, and yes, that feels silly. But now each row can stand alone and still knows where it belongs. A row like that can be sorted, filtered, counted and added up. **Repeating is not untidy. It's what makes a list useful.**

## Practice

::: quiz
? You want a new row between row 5 and row 6. On which row number do you right-click to insert above?
- 5
+ 6
- 1
- It doesn't matter
= Insert puts the new row above the one you clicked. Above 6 means between 5 and 6.
? A cell shows `#####`. What is wrong?
- The formula is broken
- The number is lost
+ The column is too narrow
- The file is damaged
= Excel would rather show nothing than half a number. Make the column wider.
? What does Clear Contents do with a row?
- It removes the row, and the others move up
+ It empties the cells, and the row stays
- It hides the row
- It copies the row
= The chair stays, only the guest goes home.
? Which of these makes a list hard to sort and filter?
- A header row
- One row for each sale
+ An empty row between two groups
- A column for the branch
= Excel thinks the list ends at the empty row. Everything below it is left alone.
? You want row 1 and column A to stay while you scroll. In which cell do you stand before you choose Freeze Panes?
# B2
= Everything above and to the left of the cell stays. Above B2 is row 1, and to the left is column A.
? Why do numbers stand on the right?
- Because it looks modern
+ So that ones stand under ones and tens under tens
- Because Excel can't do it another way
- So that they print better
= Then you see at a glance which number is bigger.
:::

@file tasks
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
