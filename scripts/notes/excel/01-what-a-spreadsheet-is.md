# What a Spreadsheet Is, and Your First Look at Excel
part: First steps
> Never opened Excel before? Start here. What it is, how to open it free, and the name of everything you see.
---
## A squared notebook that can count
You know the squared notebook from maths class. A **spreadsheet** is the same thing on a screen: a big page full of small boxes. You write one thing in each box.

There is one difference, and it changes everything. If you write 8000, 4500 and 1200 in a notebook, you have to add them. In a spreadsheet, the page adds them for you. Change one number later, and the total changes by itself.

**Excel** is the most famous spreadsheet program. Microsoft makes it. Google Sheets is a similar one, and most of what you learn here works there too.

@art flow
{"items":[["You type","Rent 8000, food 4500, travel 1200"],["Excel counts","It adds, compares, sorts and finds"],["You see the answer","A total, a colour, a chart"]]}
You bring the facts, and Excel does the counting. Deciding what to ask is still your job.
@end

::: class
A calculator forgets every number the moment you press C. A spreadsheet is a calculator with a memory. It keeps all your numbers in front of you, so you can see where the answer came from, and fix one without starting again.
:::

## Who uses it?
- A kirana shop writes down what it sold and what is left.
- A teacher keeps marks and attendance.
- A wedding family keeps the guest list and the budget.
- An office makes salary sheets, bills and reports.
- A data analyst opens a file of 50,000 rows and finds out why sales went down.

That last person is where these notes will take you. But first things first.

## Open Excel, free
You don't have to buy anything to follow these notes.

1. Open a browser and go to `excel.cloud.microsoft`. This is **Excel for the web**.
2. Sign in with a Microsoft account. An Outlook or Hotmail address is one. If you have none, you can make one for free.
3. Click **Blank workbook**.

If your computer already has Excel, open it from the Start menu and click **Blank workbook**. It's the same program with a few more tools.

The pictures in these notes are real screenshots of the free Excel for the web, taken in December 2026. In desktop Excel the same buttons are there, but sometimes in another corner. When a step is really different, the notes say so.

## The screen, piece by piece
It looks like the cockpit of an aeroplane. Don't worry. You need nine words, and here they are.

@art shot
{"shot":"screen","alt":"The Excel window with a small expense list. Cell B3, which holds 4500, is selected.","marks":[[880,81,"Tabs: Home, Insert, Data and so on. Each tab opens another set of buttons."],[868,131,"The ribbon: the buttons of the tab you are in. On a phone or a narrow window some hide behind three dots."],[132,177,"The name box says where you are. Now it says B3."],[420,177,"The formula bar shows what is really inside the box."],[540,222,"Columns go down the page and have letters: A, B, C."],[14,398,"Rows go across and have numbers: 1, 2, 3."],[232,298,"The box with the green border is the one you are in. Every box is called a cell."],[272,757,"Sheet tabs. One file can have many pages."],[640,794,"The status bar. Select some numbers and their sum appears here."]]}
Read the picture once, then find the same nine things on your own screen. In a week you won't think about them any more.
@end

## Every cell has an address
Look at the picture again. The green cell is in column B and row 3. So its name is **B3**. Letter first, then number, always.

@art cellgrid
{"rows":[["Item","Amount"],["Rent","8000"],["Food","4500"],["Travel","1200"]],"on":["B3"],"gold":["A4"]}
The blue cell is B3 and holds 4500. The yellow one is A4 and holds Travel. It works like a seat in the cinema: row and number, and everyone finds it.
@end

Why does this matter so much? Because later you won't tell Excel "add 8000 and 4500". You'll say "add B2 and B3". Then you can change the rent, and the answer follows.

A group of cells is called a **range**. You write the first cell, a colon, and the last one: `B2:B4` means "from B2 to B4".

## Workbook, worksheet, cell
@art nest
{"layers":[["Workbook: the whole file","Expenses 2026.xlsx"],["Worksheet: one page in it","January"],["Cell: one box on the page","B3"]]}
Notebook, page, box. A new file starts with one page. The plus next to the sheet tabs adds more.
@end

One page is huge, by the way. It has 1,048,576 rows and 16,384 columns. You won't run out.

## Save, and give it a good name
Excel for the web saves by itself while you type. In desktop Excel press **Ctrl S** (on a Mac **Cmd S**), and do it often.

Give the file a name you'll understand in six months. `Book1`, `new` and `final final 2` are bad names. `Expenses January 2026` is a good one.

## The practice file
Most examples in these notes use one small shop. You can type the numbers yourself, or take the ready file:

- [practice.xlsx](/notes/excel/practice.xlsx): expenses, a bill, marks, sixty sales and more. Each sheet has a name, and each formula in these notes tells you which sheet it uses.
- [shop-project.xlsx](/notes/excel/shop-project.xlsx): the messy data for the big project at the end.

Every name and number in them is made up.

To open one in the free Excel, go to your OneDrive in the browser, upload the file there and click on it. In some pictures the sheets are still called Sheet1 and Sheet2. In the practice file they have proper names.

::: mistake
Opening Excel and trying to learn all the buttons first. Nobody knows them all, not even people who have used it for twenty years. You'll need about thirty, and you'll meet them one by one, each when it's useful.
:::

### A "stupid" question: do I have to be good at maths?
No. Excel is good at maths, you don't have to be. You have to know *what* you want to know. "What did we spend on food?" is enough.

## Check yourself
::: ask Which cell is in the third column and the fifth row?
C5. The columns are A, B, C, so the third is C. Then the row number.
:::
::: ask What is the difference between a workbook and a worksheet?
The workbook is the whole file. A worksheet is one page in it. One workbook can have many worksheets.
:::
::: ask Interview: what is Excel, in one sentence?
A spreadsheet program: it keeps data in rows and columns, calculates with it, and turns it into tables, summaries and charts.
:::
::: try Open a blank workbook. Click on D7 and look at the name box. Then type D20 into the name box and press Enter.
The name box first says D7. After Enter, the green border jumps to D20. This is the fastest way to travel in a big sheet.
:::

::: remember
Workbook, worksheet, cell. Letter first, then number: **B3**. A colon means "to": **B2:B6**.
:::
