# GST in TallyPrime: Set It Up Once
part: Tax
> Four settings, and every bill works out its own tax. With a local bill and one to another state.
---
## Four places to tell Tally about GST
@art flow
{"items":[["The company","Our GSTIN and state, in F11"],["The tax ledgers","CGST, SGST, IGST"],["The items","HSN and rate"],["The parties","Their state and GSTIN"]]}
If a bill shows the wrong tax, the reason is in one of these four.
@end

Work in **Asha Stock**, or already in the company of the big project. The steps are the same.

## 1. The company
Press **F11** and set **Enable Goods and Services Tax (GST)** to Yes. A form opens.

@art lines
{"title":"GST registration details","rows":[["State","Madhya Pradesh"],["Registration type","Regular"],["GSTIN/UIN","For practice, the made-up 23ABCDE1234F1Z8"],["Periodicity of GSTR-1","Monthly"]]}
Never use a real shop's number for practice, and never a made-up one on a real bill.
@end

## 2. The tax ledgers
Create six ledgers, all under **Duties & Taxes**. **Type of Duty/Tax** is GST for all of them.

| Ledger | Tax type |
|---|---|
| Output CGST, Input CGST | CGST, the central tax |
| Output SGST, Input SGST | SGST/UTGST, the state tax |
| Output IGST, Input IGST | IGST, the integrated tax |

You can also work with only three, one per tax, and let sales and purchases meet on the same page. Many offices do. With six, a beginner sees better what was collected and what was paid, so we use six.

## 3. The items
Open each stock item with **Alt G > Alter Master > Stock Item** and fill the GST part.

| Item | HSN | Taxability | Rate |
|---|---|---|---|
| Notebook | 4820 | Nil Rated | 0% |
| Pen | 9608 | Taxable | 18% |
| Geometry box | 7310 | Taxable | 5% |
| Calculator | 8470 | Taxable | 18% |

You type the full rate, for example 18%. Tally splits it into 9 and 9 by itself.

If all goods of a group have the same rate, set it in the stock group and leave the items alone. **F12** in this screen shows where Tally looks first. If a rate stands in two places and they disagree, that order decides.

## 4. The parties
In the ledger of each customer and supplier:

- **State:** this decides between CGST with SGST, and IGST.
- **Registration type:** Regular, Unregistered/Consumer, Composition.
- **GSTIN:** if they have one.

For Asha: Gupta Traders is in Madhya Pradesh, Delhi Pen House in Delhi, Nagpur Book Depot in Maharashtra.

## A bill inside the state
On 3 December Sunrise School in Indore gets 150 notebooks and 40 geometry boxes.

@art bill
{"from":"Asha Stationers, Indore","to":"Sunrise School, Indore, Madhya Pradesh","no":"AS/2 of 3 December 2026","lines":[["Notebook",4820,150,50,0],["Geometry box",7310,40,140,5]]}
Two items, two rates. 5% is counted only on the 5,600 of the geometry boxes: 280, half and half.
@end

In Tally: **F8**, Item Invoice, party Sunrise School, both items with quantity and rate. Below the items, on the next empty line, choose the ledgers **Output CGST** and then **Output SGST**. The amounts fill themselves. **Ctrl A**.

@art entry
{"kind":"What Tally writes","day":"3 December 2026","rows":[["Sunrise School",13380,0],["Sales",0,13100],["Output CGST",0,140],["Output SGST",0,140]]}
Sales gets only 13,100. The 280 stand on their own pages, because they belong to the government.
@end

## A bill to another state
On 8 December goods go to Nagpur.

@art bill
{"from":"Asha Stationers, Indore","to":"Nagpur Book Depot, Nagpur, Maharashtra","no":"AS/4 of 8 December 2026","away":true,"lines":[["Pen",9608,500,12,18],["Calculator",8470,10,500,18]]}
Another state, so there is one line, IGST, with the full 18%.
@end

Here you choose only **Output IGST** below the items.

## A purchase with GST
The same with **F9**, but with the *Input* ledgers. Type the numbers as they stand on the supplier's bill. If Tally's tax differs from the paper by more than a few paise, stop. Either the rate in your item is wrong, or the supplier made a mistake.

@art entry
{"kind":"Bill DP/55 from Delhi Pen House","day":"2 December 2026","rows":[["Purchases",20000,0],["Input IGST",3600,0],["Delhi Pen House",0,23600]]}
The 3,600 aren't a cost. Asha gets them back when she pays her own tax.
@end

::: mistake
Typing the tax amounts by hand, because Tally shows zero. Zero means that something is missing in one of the four places. Look at the item's rate and the customer's state. If you type it by hand, the bill looks right and the return is wrong.
:::

## What a GST bill must show
Tally prints all of this if the four places are filled: the words **Tax Invoice**, number and date, name, address and GSTIN of the seller, name and address of the buyer and their GSTIN if they have one, item, HSN, quantity, value, rate and amount of each tax, the place of supply for another state, and a signature.

For goods without any tax, such as only notebooks, the paper is called a **Bill of Supply**. If a bill for a private customer has both kinds, one invoice for both is allowed.

Two bigger papers, for bigger bills:

- **E-way bill:** needed when goods worth more than **50,000** rupees travel. States can have their own limit for trips inside the state. You make it on the government's portal, or from Tally.
- **E-invoice:** businesses with a turnover above **5 crore** must register each bill to another business with the government first. They get a QR code back.

*(Both limits checked on official GST sites on 23 December 2026.)*

::: class
Setting up GST is like filling the first page of a new school diary: name, class, blood group. It's boring for ten minutes. After that nobody ever asks you again.
:::

### A "stupid" question: why do I have to set it in four places?
Because four people know something different: you know your state, the customer theirs, the item its rate, and the ledger where it goes. When all four are right, each bill calculates itself.

## Check yourself
::: ask A bill to Bhopal shows IGST. What do you check first?
The state in the customer's ledger. Bhopal is in Madhya Pradesh, so it should be CGST and SGST.
:::
::: ask Why does Sales get 13,100 and not 13,380?
Because 280 is GST. It was collected for the government and isn't income.
:::
::: ask Interview: Where can you set the GST rate in TallyPrime?
In the stock item, the stock group, the ledger, the accounting group or the company. F12 shows which one is used first.
:::

## Practice
::: try Work out this bill on paper first, then make it in Tally: Bright Academy, Ujjain, 120 notebooks at 50, 200 pens at 12 and 5 calculators at 500.
Notebooks 6,000 without tax. Pens 2,400 and calculators 2,500, together 4,900 at 18%: 882, so CGST 441 and SGST 441. Goods 10,900, to pay 11,782. Ujjain is in the same state.
:::

::: remember
Company, tax ledgers, items, parties. Wrong tax on a bill? Look in these four places, never type over it.
:::
