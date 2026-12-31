# What a Spreadsheet Is, and Your First Look at Excel
part: First steps
> Never opened Excel before? Start here. What it is, how to open it free, and the name of everything you see.
---
Sunday evening, Asha's kitchen table. In front of her lies a notebook with the money of the month: rent 8000, food 4500, travel 1200, phone 299, a film and a dinner 1000. She adds it up on her phone. 14,799. She adds it up again, to be sure. 14,999. *Arre, which one is right now?*

Then she remembers that the food was 4,700 and not 4,500. She crosses it out, and begins to add for the third time.

Nothing here is difficult. It's only that the paper doesn't help her. It can remember, but it can't count. Her phone can count, but it can't remember. What she needs is something that can do both.

## A squared notebook that can count
You know the squared notebook from maths class. A **spreadsheet** is the same thing on a screen: a big page full of small boxes. You write one thing in each box.

There is one difference, and it changes everything. If you write 8000, 4500 and 1200 in a notebook, you have to add them. In a spreadsheet, the page adds them for you. Change one number later, and the total changes by itself.

@art show
{"rows":[["Item","Amount"],["Rent","8000"],["Food","4500"],["Travel","1200"],["Phone","299"],["Fun","1000"],["Total",""]],"steps":[{"say":"Asha has typed her five amounts, one in each box."},{"say":"In the last box she doesn't type a number. She types a wish: add everything from B2 to B6.","at":"B7","type":"=SUM(B2:B6)","look":["B2:B6"]},{"say":"Now she remembers that the food was 4,700. She changes that one number.","at":"B3","type":"4700","paint":{"B3":"gold"}},{"say":"She didn't touch the total. It followed by itself, and it will do so every time.","paint":{"B7":"good"},"tag":{"B7":"by itself"},"at":"B7","bar":"=SUM(B2:B6)"}]}
This is the whole idea of Excel in ten seconds. Everything else in these notes grows out of it.
@end

You don't have to understand `=SUM(B2:B6)` yet. It gets its own chapter. For now, keep only this in mind: on paper you write down *answers*. In a spreadsheet you write down *how to get the answer*, and the page does the work again whenever something changes.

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

Look at what these people have in common. None of them loves tables. The shopkeeper wants to know what to order tomorrow. The teacher wants to know who needs help. The family wants to know whether the money will last until the wedding. **The table is only the way. The question is the reason.** Keep a question of your own in your head while you read, and you'll learn twice as fast.

## Open Excel, free
You don't have to buy anything to follow these notes.

1. Open a browser and go to `excel.cloud.microsoft`. This is **Excel for the web**.
2. Sign in with a Microsoft account. An Outlook or Hotmail address is one. If you have none, you can make one for free.
3. Click **Blank workbook**.

If your computer already has Excel, open it from the Start menu and click **Blank workbook**. It's the same program with a few more tools.

On a phone or a tablet there's a free Excel app too. It's fine for looking at a file and for changing a number. For learning, take a computer if you can. The buttons are where these notes say they are, and your fingers learn the keys.

No computer at all right now? You can still begin. Many examples in these notes have a small sheet right on the page that really counts. You can type into it here, also on a phone.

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

### Try it: change one number
This is a small sheet inside the page. Click a cell, type, and press Enter. The gold cell is waiting for you.

@sheet Expenses A1:B7
{"q":"Asha wants the total in B7. Type =SUM(B2:B6) there. Then change the rent in B2 to 9000 and look at the total.","set":{"A7":"Total"},"do":{"B7":"=SUM(B2:B6)"},"hints":{"B7":"Begin with the equals sign, then SUM, then the range in round brackets."}}
You can't break anything here. Start over brings everything back.
@end

Why does this matter so much? Because later you won't tell Excel "add 8000 and 4500". You'll say "add B2 and B3". Then you can change the rent, and the answer follows.

A group of cells is called a **range**. You write the first cell, a colon, and the last one: `B2:B4` means "from B2 to B4".

A range can also go across, or be a whole block. `A2:C2` is three cells side by side. `A1:C6` is everything from the top left corner A1 to the bottom right corner C6, so three columns and six rows, eighteen cells. You name only two corners, and Excel knows the rest. It's like telling a carpet seller "from this corner to that corner".

## Workbook, worksheet, cell
@art nest
{"layers":[["Workbook: the whole file","Expenses 2026.xlsx"],["Worksheet: one page in it","January"],["Cell: one box on the page","B3"]]}
Notebook, page, box. A new file starts with one page. The plus next to the sheet tabs adds more.
@end

One page is huge, by the way. It has 1,048,576 rows and 16,384 columns. You won't run out.

How big is that? Printed on paper, one full sheet would be longer than the road from Indore to Ujjain. So never be afraid to leave some room. Empty cells cost nothing.

Why several sheets, then, if one is so big? For the same reason your house has rooms. You could cook in the bedroom, but nobody would find the salt. Expenses on one sheet, income on another, the report on a third. Later, formulas will reach from one sheet into another without any trouble.

## Save, and give it a good name
Excel for the web saves by itself while you type. In desktop Excel press **Ctrl S** (on a Mac **Cmd S**), and do it often.

Give the file a name you'll understand in six months. `Book1`, `new` and `final final 2` are bad names. `Expenses January 2026` is a good one.

Here's a small habit that saves people every year: when you're about to change a lot in an important file, first make a copy of it, with the date in the name. `Expenses 2026-01-31`. If you write the year first, then the month, then the day, the files even stand in the right order by themselves.

## The practice file
Most examples in these notes use one small shop. You can type the numbers yourself, or take the ready file. In it each sheet has a name, and each formula in these notes tells you which sheet it uses.

@file practice.xlsx | The practice file | Expenses, a bill, marks, sixty sales and more. Most examples in these notes use it. | Expenses, Bill, Marks, Names, Dates, Sales, Items, Messy, Ads, Salaries, Loan

Besides this one, **every chapter has its own practice file**, with tasks that check themselves. You find it near the end of each chapter. And for the days when you want something bigger to play with, here are four made-up worlds. Each has a first sheet that tells you what's in it and which questions are worth asking:

- [shop-year.xlsx](/notes/excel/shop-year.xlsx): 2,400 sales of three branches in 2025, with a goal for each month. Good for PivotTables and charts.
- [school.xlsx](/notes/excel/school.xlsx): 240 students, five subjects, attendance and fees. Good for IF, lookups and colours.
- [expenses-year.xlsx](/notes/excel/expenses-year.xlsx): one person's money for a whole year. Where does it go?
- [messy-customers.xlsx](/notes/excel/messy-customers.xlsx): 314 customers, typed by many people. A wonderful mess to clean.

Two more belong to the later chapters: [shop-project.xlsx](/notes/excel/shop-project.xlsx) for the big project at the end, and [branches.zip](/notes/excel/branches.zip) with nine small files for Power Query.

Every name and number in all of them is made up.

To open one in the free Excel, go to your OneDrive in the browser, upload the file there and click on it. In some pictures the sheets are still called Sheet1 and Sheet2. In the practice file they have proper names.

::: mistake
Opening Excel and trying to learn all the buttons first. Nobody knows them all, not even people who have used it for twenty years. You'll need about thirty, and you'll meet them one by one, each when it's useful.
:::

### A "stupid" question: do I have to be good at maths?
No. Excel is good at maths, you don't have to be. You have to know *what* you want to know. "What did we spend on food?" is enough.

### Another one: what if I type something wrong and it's saved for ever?
Nothing is for ever here. Ctrl Z takes back the last step, and the one before it, and the one before that. Excel for the web even keeps older versions of the file. You can go wrong as often as you like. *Darne ki koi baat nahi.*

## Check yourself

::: quiz
? Which cell is in column D and row 7?
- 7D
+ D7
- D:7
- 4,7
= The letter of the column comes first, then the number of the row.
? What does `B2:B6` mean?
- Only B2 and B6
- B2 divided by B6
+ All cells from B2 to B6
- B2 or B6
= The colon means "to". From B2 to B6 are five cells.
? You type B2:C4. How many cells is that?
- 2
- 3
+ 6
- 8
= Two columns, B and C, and three rows, 2 to 4. Two times three is six.
? Where do you see what is *really* inside a cell?
- In the status bar
+ In the formula bar
- In the name box
- On the sheet tab
= The cell shows the answer, the formula bar shows what is behind it. You'll need this again and again.
? What is one page inside an Excel file called?
- Workbook
+ Worksheet
- Range
- Ribbon
= The workbook is the whole file. A worksheet is one page in it.
? Asha changes one amount. Her total was made with a formula. What happens?
- The total stays until she adds again
- Excel asks her whether it should add again
+ The total changes by itself
- The total becomes empty
= That's the difference to paper. A formula is not an answer, it's the way to the answer.
:::

@file tasks

And now some to say out loud, as in an interview.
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
