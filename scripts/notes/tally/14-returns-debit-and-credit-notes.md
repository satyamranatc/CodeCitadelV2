# When Goods Come Back: Debit and Credit Notes
part: Vouchers
> The school returns four boxes, Asha returns bad pens. Two vouchers with confusing names, made simple.
---
## A return is not a new sale
On 3 December Asha sent geometry boxes to Sunrise School. A week later, four come back with broken compasses. The sale is already in the books. What now?

You could open the old bill and change it. But the school has the printed bill, and their book says the old amount. So you leave the bill alone and write a second paper that says: *we take back 588 rupees.* This paper is a **note**.

## Credit note: a customer returns to us
We *credit* the customer's page, so they owe us less. That's why it's called a **credit note**. We write it and give it to the customer.

@art entry
{"kind":"Credit Note, Alt F6: Sunrise School returns 4 boxes","day":"10 December 2026","rows":[["Sales",560,0],["Output CGST",14,0],["Output SGST",14,0],["Sunrise School",0,588]]}
It is the sales entry turned round. The two tax lines are explained in the GST chapters.
@end

## Debit note: we return to a supplier
Asha found 100 pens that don't write and sends them back to Delhi Pen House. We *debit* the supplier's page, so we owe them less. That's a **debit note**.

@art entry
{"kind":"Debit Note, Alt F5: 100 pens go back","day":"11 December 2026","rows":[["Delhi Pen House",944,0],["Purchases",0,800],["Input IGST",0,144]]}
The purchase entry turned round.
@end

@art compare
{"left":{"title":"Credit Note","sub":"Alt F6","points":["The customer sends goods back","We credit the customer","A sale gets smaller"]},"right":{"title":"Debit Note","sub":"Alt F5","points":["We send goods back","We debit the supplier","A purchase gets smaller"]}}
The name tells you what happens to the *other person's* page in our book.
@end

::: class
You lent your friend 100 rupees and wrote it on the last page of your notebook. He gives you a chocolate for 20 and says, "take it off". You don't tear out the page. You write below it: less 20. That's a credit note.
:::

## Enter them in Tally
**A credit note:**

1. Press **Alt F6**, or press **F10** and choose it from the list. Set the date with **F2**.
2. **Party:** Sunrise School.
3. Give the number and date of the **original bill**, here AS/2 of 3 December.
4. Choose the item and the quantity that came back, or in *As Voucher* mode the ledger and the amount.
5. In bill-by-bill accounts choose **Agst Ref** and the old bill. The chapter about [bills](/notes/tally/which-bill-is-unpaid) explains this.
6. **Ctrl A**.

The **debit note** is the same with **Alt F5** and the supplier.

If you keep stock, the item moves too: with a credit note it comes back to the shelf, with a debit note it leaves.

::: mistake
Taking broken goods back into the normal stock. Tally now believes there are four good geometry boxes on the shelf, and one day you sell them. Take them back, then move them out as damaged with a stock voucher.
:::

## Not only for returns
- You charged too much by mistake: a credit note to the customer for the difference.
- You gave a discount after the bill: also a credit note.
- You charged too *little*: the seller sends a **debit note** to the customer for the rest.

The last line sounds the wrong way round, but it follows the same logic. The seller debits the customer, who now owes more.

Under GST, notes are official papers, and there's a last date. Tax on an old sale can be reduced only until **30 November** after the end of that financial year, or the day of the annual return if that is earlier. After that, you can still return the money, but not the tax.

## Two books, two names
When Asha sends a debit note to Delhi Pen House, what does Delhi write? In *their* book Asha is a customer who returned goods. So they write a **credit note**. One return, two notes, and both are right.

@art flow
{"items":[["Asha sends back 100 pens","944 rupees with tax"],["Asha's book","Debit Note: we owe Delhi less"],["Delhi's book","Credit Note: Asha owes us less"]]}
Like the bank and its "credited". Always ask in whose book you are standing.
@end

### A "stupid" question: why is it called a *credit* note when my customer brings something back?
Because you *credit* the customer's account: they owe you less now. If you send something back yourself, you *debit* your supplier. The name always says what happens to the other one.

## Check yourself
::: ask A customer returns goods that were paid in cash, and gets the money back. Which vouchers?
A credit note for the return, and a payment for the money you hand back. If Cash is the party of the credit note, one voucher is enough.
:::
::: ask Which is it: Asha discovers that she charged Bright Academy 200 too little?
A debit note to Bright Academy for 200. They owe more now.
:::
::: ask Interview: Which note reduces your purchases?
A debit note. It debits the supplier and credits purchases, and with GST it also takes back the input tax.
:::

## Practice
::: try Explain to someone at home, in two sentences each, what a credit note and a debit note are. Use no accounting word except these two.
For example: "When a customer brings something back, I give them a paper that says how much less they have to pay me. That is a credit note. When I send something back to the shop I bought it from, I tell them how much less I'll pay. That is a debit note."
:::

::: remember
Credit note: the customer owes us less. Debit note: we owe the supplier less. The old bill stays as it was.
:::
