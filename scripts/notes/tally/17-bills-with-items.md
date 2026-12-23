# Bills With Items
part: Stock and bills
> One bill, and the sales, the customer and the shelf are all up to date.
---
## The item invoice
In July you typed "Sales 15,000". Now you type what was really sold: 60 notebooks at 50. Tally multiplies, adds, prints the bill, and takes the notebooks off the shelf.

@art pipe
{"items":[{"step":"You type the bill","say":"60 notebooks and 20 geometry boxes for Sunrise School.","things":["60 at 50","20 at 140"]},{"step":"The accounts","say":"Sunrise School owes us more.","things":["Sunrise School +5,800","Sales +5,800"]},{"step":"The shelf","say":"The goods are gone.","things":["Notebook −60","Geometry box −20"]}]}
Two books, one bill. In July you had to count the shelf by hand to know the profit. Now Tally does it.
@end

## First, goods come in
On 1 August Gupta Traders brings 100 notebooks at 40.

1. **F9**. With **Ctrl H**, choose **Item Invoice**.
2. **F2:** 1-8-2026.
3. **Supplier invoice no.:** GT/90, and its date.
4. **Party A/c name:** Gupta Traders. A small form with the address may open. **Ctrl A** closes it.
5. **Purchase ledger:** Purchases.
6. **Name of item:** Notebook. **Quantity:** 100. **Rate:** 40.
7. **Ctrl A**.

The amount 4,000 appears by itself. If the printed bill says something else, stop and compare. That's how mistakes of the *supplier* are found.

## Then, goods go out
On 2 August Sunrise School buys.

1. **F8**, Item Invoice, date 2-8-2026.
2. **Party A/c name:** Sunrise School.
3. **Sales ledger:** Sales.
4. Notebook, 60, 50. Next line: Geometry box, 20, 140.
5. Press Enter on an empty line to finish the list. Then the narration and **Ctrl A**.

@art entry
{"kind":"What Tally writes in the accounts","day":"2 August 2026","rows":[["Sunrise School",5800,0],["Sales",0,5800]]}
The entry you know from the paper chapters. The items stand next to it, in the other book.
@end

## A discount
The same day somebody buys 100 pens for cash and gets 5% off. There are two ways.

- **On the line.** Press **F12** in the voucher and switch on the discount column. Type 5. The line becomes 1,140 instead of 1,200, and Sales gets 1,140.
- **As its own ledger.** Sales gets 1,200, and a ledger *Discount allowed*, an indirect expense, gets 60. Then you can see at the end of the year how much you gave away.

A price reduction known at the time of sale usually belongs on the line. On a GST bill it must be shown there, so that the tax is counted on the lower price.

## Look at the shelf
**Alt G**, then **Stock Summary**. Press **F12** or **Alt F1** for more details.

| Item | Was there | Came in | Went out | Left | Value at cost |
|---|---|---|---|---|---|
| Notebook | 200 | 100 | 60 | 240 | 9,600 |
| Pen | 500 | 0 | 100 | 400 | 3,200 |
| Geometry box | 50 | 0 | 20 | 30 | 3,000 |
| Calculator | 20 | 0 | 0 | 20 | 8,000 |

Together 23,800. Check the profit too: sales were 5,800 + 1,140 = 6,940. The goods that left had cost 2,400 + 2,000 + 800 = 5,200. So the **gross profit is 1,740**. Open the Profit & Loss A/c. The same number is there, and nobody had to count a shelf.

::: class
Think of a cricket scorer. After each ball they write one mark. The batsman's score, the bowler's figures and the total all follow from it. Asha's bill is the ball.
:::

## Print it
Press **Ctrl P**, look at the preview with **I**, and print, or save it as a PDF. **Ctrl M** sends it by e-mail. The heading, your terms and the bank details can be set with **F12** in the print screen.

A bill has a number, and the numbers must follow each other. You set the style, such as `AS/1`, in the voucher type: **Alt G > Alter Master > Voucher Types > Sales**.

## Selling what you don't have
Try to sell 25 calculators. There are 20. Tally warns you about **negative stock**, but lets you go on if you insist.

Don't. Usually it means that a purchase bill is still lying on the table and nobody typed it. Until then, the cost of these goods is unknown and the profit is a guess.

::: mistake
Typing the total price as the rate. 60 notebooks, rate 3,000, makes 1,80,000. Tally isn't surprised by anything. Look at the total before you press Ctrl A, always.
:::

## Orders and challans
Two more papers exist around a sale. You can switch them on when you need them.

- **Sales Order, Ctrl F8:** the school *wants* 500 notebooks in June. Nothing has moved. No account changes.
- **Delivery Note, Alt F8:** the goods went out, and the bill comes later. The shelf changes, the accounts don't yet.

### A "stupid" question: Tally says I have minus three notebooks. How's that possible?
It isn't, on the shelf. In the books it is: you've sold before you entered the purchase. Look for the missing purchase bill. It's usually lying under the coffee cup.

## Check yourself
::: ask Which two books change when you save an item invoice?
The accounts, with the customer and Sales, and the inventory, with the quantities.
:::
::: ask The Stock Summary shows minus 5 calculators. What is the most likely reason?
A purchase hasn't been entered, or it was entered with a later date than the sale.
:::
::: ask Interview: What is the difference between a sales order and a sales invoice?
An order is only a promise, and changes neither the stock nor the accounts. An invoice records the sale and changes both.
:::

## Practice
::: try Enter the purchase and both sales in Asha Stock. Compare your Stock Summary with the table.
If only the pens are different, look at the discount: it changes the sales value, never the quantity. If the value of the stock is wrong but the quantity is right, a purchase rate is wrong.
:::

::: remember
Type what was sold, not only for how much. Then the shelf counts itself.
:::
