# GST Reports and Returns
part: Tax
> From a month of bills to the two forms, and how the tax is worked out to the last rupee.
---
## What is a return?
A **return** is a report you send to the government. For a normal small business there are two that matter each month.

@art compare
{"left":{"title":"GSTR-1","sub":"What did we sell?","points":["Bills to registered buyers, one by one","Sales to consumers, together","Credit notes and an HSN summary","By the 11th of the next month"]},"right":{"title":"GSTR-3B","sub":"What do we pay?","points":["Totals of sales and purchases","Output tax minus input tax","You pay the difference","By the 20th of the next month"]}}
First the list, then the money.
@end

A business with a turnover up to 5 crore can choose to file every **three months**. Then GSTR-1 is due on the 13th after the quarter and GSTR-3B on the 22nd or 24th, depending on the state. The tax is still paid every month. *(Dates from the GST portal's help, checked December 2026. The government sometimes extends a date.)*

There's a third one you only read: **GSTR-2B**. It's made by the government and shows the purchases that your *suppliers* reported. If Gupta forgot your bill, it's missing there, and you can't take that credit yet. So you compare it with your books before you file.

## Asha's December, worked out
These numbers come from the 36 entries of the [final project](/notes/tally/project-one-month-of-a-shop).

**Sales, less returns:**

| Kind | Value | GST |
|---|---|---|
| Nil: notebooks | 30,000 | 0 |
| 5%: geometry boxes | 7,560 | 378 |
| 18%: pens and calculators | 25,200 | 4,536 |
| **Together** | **62,760** | **4,914** |

**Purchases, less returns:**

| Kind | Value | GST |
|---|---|---|
| Nil: notebooks | 20,000 | 0 |
| 5%: geometry boxes | 6,000 | 300 |
| 18%: pens and calculators | 19,200 | 3,456 |
| **Together** | **45,200** | **3,756** |

So Asha has to pay 4,914 − 3,756 = **1,158 rupees**. But from which of the three taxes?

## The order of the set-off
Setting input tax against output tax follows a fixed order.

1. **IGST credit first**, against IGST. What is left may go to CGST and SGST, in any order and any split. It must be used up *before* the other two are touched.
2. **CGST credit** against CGST, then against IGST.
3. **SGST credit** against SGST, then against IGST.
4. CGST credit never pays SGST, and SGST credit never pays CGST.

| | IGST | CGST | SGST |
|---|---|---|---|
| Output tax | 1,980 | 1,467 | 1,467 |
| Less IGST credit of 3,456 | 1,980 | 738 | 738 |
| Less own credit | 0 | 150 | 150 |
| **To pay in cash** | **0** | **579** | **579** |

After the first step, 3,456 − 1,980 = 1,476 of the IGST credit is left. Split in two halves, that is 738 each. Asha pays 579 twice, together 1,158.

@art piles
{"unit":"₹","items":[["IGST credit","3,456",["1,980 to IGST","738 to CGST","738 to SGST"]],["Own credit","300",["150 CGST","150 SGST"]],["Cash","1,158",["579 CGST","579 SGST"]]]}
Three sources pay the 4,914 of output tax: 3,456 + 300 + 1,158.
@end

## The entry at the end of the month
Asha empties the six tax pages and puts the rest on one page, *GST payable*, under Duties & Taxes. It's a journal on 31 December.

@art entry
{"kind":"Tax of the month set off","day":"31 December 2026","rows":[["Output IGST",1980,0],["Output CGST",1467,0],["Output SGST",1467,0],["Input IGST",0,3456],["Input CGST",0,150],["Input SGST",0,150],["GST payable",0,1158]]}
After this, all six pages are at zero, and one page says what is due.
@end

On or before 20 January she pays 1,158: a payment voucher, Bank and GST payable.

## The reports in Tally
Press **Alt G** and type **GSTR-1**. At the top you see how many vouchers are included, how many aren't relevant, and how many are **uncertain**. Uncertain means that Tally doesn't know where to put them, because something is missing: an HSN, a state, a rate.

Press **Enter** on the uncertain ones, open each, fix it, and come back. The number must go to zero before you send anything. **GSTR-3B** works the same way.

From there, Tally can upload the return to the GST portal, or save a file that you upload by hand. The last step, signing and filing, is done with the owner's login or code.

::: mistake
Filing first and checking later. A bill that's missing in GSTR-1 is missing for your customer too. They lose their credit, and they'll call you, not the government.
:::

::: class
GSTR-1 is the attendance list: every bill, by name. GSTR-3B is the summary at the bottom: 38 present, 2 absent. If the summary says 38 and the list has 37 names, the principal wants to talk to you.
:::

## Three checks before the 11th
1. The sales in GSTR-1 are the same as in the Profit & Loss, after returns.
2. The output tax is the same as on the tax ledgers.
3. Your purchases match GSTR-2B. Whatever is missing, ask the supplier today, not on the 19th.

Learning this doesn't make you a tax adviser. For a real business, let a CA or a GST practitioner look at the first few returns, and at everything unusual: reverse charge, exports, rent, goods used privately.

### A "stupid" question: does Tally send the return by itself?
It prepares it, and depending on your version it can also upload it. But the responsibility stays with you. Check it, or have it checked, *before* it goes off. Rules and dates change, so look at gst.gov.in.

## Check yourself
::: ask Output: CGST 500, SGST 500. Input: CGST 700, SGST 200. What is paid in cash?
300 of SGST. The CGST credit of 700 covers the 500, and the 200 that are left wait for next month. They can't pay SGST.
:::
::: ask A supplier's bill is in your books, but not in GSTR-2B. What does it mean?
The supplier hasn't reported it, or typed a wrong GSTIN. Until it appears, you can't take the credit safely. Call them.
:::
::: ask Interview: What is the difference between GSTR-1 and GSTR-3B?
GSTR-1 gives the details of outward supplies, the sales. GSTR-3B is the summary of sales, input tax credit and the tax paid.
:::

## Practice
::: try Check Asha's 18% line yourself. In December she sold 1,100 pens at 12 and 24 calculators at 500. What are the value and the tax? And why does the stock report say that 1,200 pens left the shop?
Pens 13,200 and calculators 12,000, together 25,200, and 18% of it is 4,536. The other 100 pens went back to Delhi. They left the shelf too, but a return to the supplier is not a sale.
:::

::: remember
GSTR-1 is the list, GSTR-3B is the money. IGST credit goes first, and CGST never pays SGST.
:::
