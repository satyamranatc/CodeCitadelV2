# Purchase F9 and Sales F8
part: Vouchers
> The two vouchers a shop uses most, first in their simplest form, without stock and without tax.
---
## Sales is any sale, paid or not
When goods go to a customer, use **F8**, no matter when the money comes. For cash or on credit, it's the same voucher. Only the first account changes.

@art compare
{"left":{"title":"Sold for cash","sub":"F8, 25,000","points":["Party: Cash","Money is here","Nothing to remember"]},"right":{"title":"Sold on credit","sub":"F8, 15,000","points":["Party: Sunrise School","Money comes later","Their page shows 15,000"]}}
Both are sales on the day the goods leave.
@end

The same is true for buying: **F9** on the day the goods come in, whether you pay now or later.

## Three faces of one voucher
A sales voucher can look different, depending on what you need. **Ctrl H** changes the mode.

| Mode | Shows | Use it when |
|---|---|---|
| Item Invoice | Items, quantity, rate | You sell goods and keep stock |
| Accounting Invoice | Ledgers instead of items | You sell a service, such as a repair |
| As Voucher | Plain debit and credit | You only want the entry |

For July we take **As Voucher**. From the stock chapters on, we use the item invoice.

## Sell for cash
1. Press **F8**. Then **Ctrl H** and choose **As Voucher**.
2. **F2:** 2-7-2026.
3. Debit: **Cash**, 25000.
4. Credit: **Sales**, 25000.
5. Narration: Counter sales. **Ctrl A**.

## Sell on credit
Exactly the same, but the first account is **Sunrise School**, 15000.

@art entry
{"kind":"What Tally writes: Sales","day":"2 July 2026","rows":[["Sunrise School",15000,0],["Sales",0,15000]]}
The customer is debited. They received the goods.
@end

## Buy on credit
1. Press **F9**. Choose **As Voucher** with **Ctrl H**.
2. **F2:** 1-7-2026.
3. **Supplier invoice no.:** the number printed on *Gupta's* bill, for example GT/77, and its date. Don't make up your own.
4. Credit: **Gupta Traders**, 40000.
5. Debit: **Purchases**, 40000. **Ctrl A**.

@art entry
{"kind":"What Tally writes: Purchase","day":"1 July 2026","rows":[["Purchases",40000,0],["Gupta Traders",0,40000]]}
The supplier is credited. They gave the goods.
@end

Why does the supplier's number matter? If Gupta sends the same bill twice, by post and on WhatsApp, two entries with the same number give it away. Later the tax office matches your purchase with Gupta's sale by this very number.

## What belongs in Purchases, and what doesn't
Only goods that you will **sell**.

- 200 notebooks for the shelf: Purchases.
- A rack for the shop: Furniture, an asset.
- Pens that Asha uses herself to write bills: Stationery used, an expense.

The same pen can be a purchase or an expense. It depends on what happens to it.

::: mistake
Entering a cash sale as a receipt, because money came in. Then there's no sale in the sales list, and later no item leaves the stock and no tax is counted. If goods left the shop, it's F8.
:::

## July is complete. Look at it!
With these three vouchers, all eleven entries of Asha's July are in. Press **Alt G**, type `trial` and press Enter. If the report is empty, press **F2** and set the period from 1-7-2026 to 31-7-2026.

@art sides
{"left":{"title":"Debit balances","rows":[["Cash",41000],["Bank",50000],["Furniture",12000],["Sunrise School",5000],["Purchases",40000],["Rent and Salary",9000],["Drawings",3000]]},"right":{"title":"Credit balances","rows":[["Asha's Capital",100000],["Sales",40000],["Gupta Traders",20000]]}}
Your Trial Balance must show the same numbers, perhaps inside groups. Compare each one.
@end

Tally shows groups first, such as Current Assets. Press **Enter** on a line to go inside, and **Esc** to come back.

Now open the **Profit & Loss A/c**. It shows a loss of 9,000! Didn't we find a *profit* of 5,000 on paper? Yes, because on paper Asha counted the shelf, and Tally doesn't know that goods for 14,000 are still there. In this company we switched stock off. You can tell it by hand:

1. **F11:** if you see **Integrate Accounts with Inventory**, set it to **No**.
2. Create a ledger **Stock** under **Stock-in-Hand**.
3. Alter this ledger and enter the closing balance: 31-7-2026, 14000.

Now the profit is 5,000. And from the next part on, Tally will count the shelf by itself.

::: class
This is the best lesson of the whole chapter. The computer was not wrong. It was missing a fact, and it didn't complain. Somebody who can do it on paper notices. Somebody who only knows the keys prints the loss and sends it to the owner.
:::

### A "stupid" question: somebody buys on credit and pays later. Two sales?
One sale, two moments. The sale is today: F8. The money comes later: F6. If you wrote F8 again then, you'd have sold everything twice, on paper.

## Check yourself
::: ask Sunrise School buys for 6,000 and pays 2,000 at once. Which vouchers?
First F8 with the full 6,000 on Sunrise School. Then F6 for the 2,000 they paid. Their page shows 4,000.
:::
::: ask Asha buys a computer for the shop on credit. Is it a purchase?
Not in the sense of the Purchases ledger, because she won't sell it. Debit Computer, a fixed asset, and credit the seller.
:::
::: ask Interview: What is the difference between a purchase and a payment voucher?
A purchase records the goods and the bill on the day they come. A payment records the money on the day it leaves. A credit purchase has a payment later, a cash purchase needs only the purchase voucher with Cash as the party.
:::

## Practice
::: try Finish July: enter the purchase and the two sales. Then compare your Trial Balance with the drawing above, line by line.
Total 1,60,000 on both sides. If your totals agree but one line is different, open that ledger and compare its entries with the table in the [paper chapter](/notes/tally/journal-ledger-and-trial-balance).
:::

::: remember
Goods out: F8. Goods in: F9. The money may come or go on another day, with another voucher.
:::
