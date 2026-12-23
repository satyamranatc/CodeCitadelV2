# Drop-Down Lists, and Locking What Matters
part: Lists and lookups
> Stop wrong entries before they happen, and keep other people's fingers away from your formulas.
---
At the ration shop there's a form with boxes to tick, not an empty sheet. Why? Because twenty people fill it in, and somebody has to be able to read it afterwards. Today you'll build such boxes.

## Three ways to write one place
Give a form to three people. One writes `Vijay Nagar`, one `vijay nagar`, one `Vijaynagar`. For you it's the same place. For SUMIFS it's two different ones, because of the missing space.

You can clean it up later, for hours. Or you make sure that it can't happen. That's **data validation**.

::: class
At a railway counter nobody asks you to spell the city. You choose it from the list. No spelling mistakes, no "which Aurangabad do you mean?". A drop-down is a counter for your cells.
:::

## Make a drop-down
Select the cells that people will fill in. On the **Data** tab, click **Data Validation**.

@art shot
{"shot":"validation-allow","alt":"The Data Validation box with the list under Allow open: Whole number, Decimal, List, Date, Time, Text length, Customised.","marks":[[806,242,"Under Allow, open the list. It says Any value until you change it."],[532,440,"Choose List."]]}
The other kinds are useful too. More about them below.
@end

@art shot
{"shot":"validation-list","alt":"Allow is set to List, and Source holds Palasia, Rajwada and Vijay Nagar with commas between them.","marks":[[728,448,"Write the choices with commas between them. Or click the small sheet and select cells that hold them."],[701,596,"In-cell drop-down must be ticked. It makes the arrow."],[659,720,"Apply."]]}
If the choices change often, keep them in cells on a separate sheet and select those. Then nobody has to open this box again.
@end

@art shot
{"shot":"dropdown-open","alt":"Cell I8 has a small arrow. Its list shows Palasia, Rajwada and Vijay Nagar.","marks":[[888,417,"Click the cell, then the arrow, then the name. Done."]]}
Nobody has to type, so nobody can type it wrong.
@end

## What if someone types something else?
They write Bhopal. Excel stops them.

@art shot
{"shot":"dropdown-error","alt":"A box says: There is a data validation rule here. Retry and Cancel."}
In desktop Excel the box looks different, but it says the same. The wrong entry does not get in.
@end

In the same box as before there are two more tabs:

- **Input Message** shows a small note as soon as someone clicks the cell: "Please choose your branch".
- **Error Alert** lets you write your own text instead of the strict standard one. Choose *Warning* instead of *Stop* if exceptions are allowed.

## Other rules
| Allow | Good for | Example |
|---|---|---|
| Whole number | Marks | between 0 and 100 |
| Decimal | Prices | greater than 0 |
| Date | Bills | not in the future: `<=TODAY()` |
| Text length | Mobile numbers | equal to 10 |
| Customised | Your own formula | no doubles: `=COUNTIF(A:A,A2)=1` |

The last one is lovely. It refuses a roll number that already exists in the column.

::: mistake
Believing the rule also checks what's already there. It only watches new typing. And if someone *pastes* a value into the cell, the rule is often written over without a sound. In desktop Excel, **Circle Invalid Data** under Data Validation draws a red ring around old mistakes.
:::

## A second list that depends on the first
Choose Grocery, and the next list offers only Atta, Rice and Dal. In new versions it takes one helper. In a free cell, say N2:

`=FILTER(Items[Item],Items[Category]=K2)`

K2 is the cell with the first drop-down. Then, for the second drop-down, choose List and write `=N2#` as the source.

## Protect your formulas
Your bill works. A colleague opens it, types 500 over the total, and saves. From then on, the total is always 500.

Protection works in two steps, and beginners always forget the first one.

@art flow
{"items":[["1. Open the doors","Select the cells people may fill in. Format Cells, Protection, take away Locked."],["2. Lock the house","Review tab, Protect Sheet. Now every cell that is still Locked refuses changes."]]}
Every cell has a lock from the beginning. It does nothing until you lock the whole sheet.
@end

If you do only step 2, *nothing* can be changed any more, not even the quantity.

You can set a password. Write it down in a safe place. Excel can't tell you what it was.

::: mistake
Taking this for real security. Protecting a sheet stops accidents, not thieves. It's quite easy to get around. For a file with salaries, use a password to *open* it. In desktop Excel that's File, Info, Protect Workbook, Encrypt with Password. Or share the file only with the right people.
:::

## Practice
::: ask You protected the sheet, and now nobody can type into the quantity cells. What did you forget?
To unlock those cells first. Unprotect the sheet, take Locked away from the quantity cells in Format Cells, and protect it again.
:::
::: ask How do you allow only marks from 0 to 100?
Data Validation, Allow: Whole number, between 0 and 100.
:::
::: ask Interview: what is data validation, and what can it not do?
It limits what can be typed into a cell: lists, numbers, dates, lengths or a formula of your own. It doesn't check existing values, and pasting can overwrite it.
:::
::: ask Interview: is a protected sheet secure?
No. It prevents accidental changes. To keep a file secret, encrypt it with a password to open it, and control who has access to it.
:::
::: try Build a small order form: item from a drop-down, quantity between 1 and 20, and a price that comes by itself.
Item: List, with the source `=Items!$B$2:$B$9`. Quantity: Whole number between 1 and 20. Price: `=XLOOKUP(A2,Items!$B$2:$B$9,Items!$D$2:$D$9,"")`. Then unlock item and quantity, and protect the sheet.
:::

### A "stupid" question: does the password on a sheet protect my secrets?
No. It protects from *mistakes*, not from people who want to get in. What nobody may see doesn't belong in the file. Lock the whole file, or better, don't send it.

::: remember
A list is better than a rule, and a rule is better than cleaning up. **Unlock first, then protect.**
:::
