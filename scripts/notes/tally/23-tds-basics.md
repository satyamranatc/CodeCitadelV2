# TDS: Tax Cut Before You Pay
part: Tax
> Why a company pays a painter 49,500 for a bill of 50,000, and where the other 500 go.
---
## The idea
**TDS** means *Tax Deducted at Source*. When some payments are made, the one who pays keeps back a small part and sends it to the government in the name of the one who earns. The earner isn't losing it. It's an advance on their income tax for the year.

@art flow
{"items":[["Malwa Prints owes a painter","50,000"],["It keeps back 1%","500 for the government"],["It pays the painter","49,500"],["The painter's tax record","500 already paid, on their PAN"]]}
Two payments instead of one. Together they are still 50,000.
@end

Why so complicated? Because millions of people earn, and far fewer businesses pay. It's easier to collect at the well than from each bucket.

::: class
Mummy gives you 100 for the fair, but puts 10 in your savings box first. You got 90 in your hand, and the box has your name on it. The 10 were always yours.
:::

**GST and TDS are different things.** GST sits on a sale and is added on top. TDS sits on somebody's income and is taken out of the payment.

## Does Asha have to do this?
For the payments in this chapter, companies and firms must deduct. An individual like Asha must do it only if the business sold for more than **1 crore** rupees in the year before, or a profession earned more than **50 lakh**. Asha's shop is far below, so she doesn't.

That's why this chapter borrows another business: **Malwa Prints Pvt. Ltd.**, a made-up printing company with twenty-five workers.

## The common rates
Since **1 April 2026** the new Income-tax Act, 2025 applies. All these payments now stand in one section, **393**. Older books and people still say 194C or 194J, so learn both names.

| Payment | Old name | Rate | Only if it is more than |
|---|---|---|---|
| Contractor who is an individual or HUF | 194C | 1% | 30,000 at once, or 1,00,000 in the year |
| Any other contractor | 194C | 2% | the same |
| Professional fees, such as a lawyer or a CA | 194J | 10% | 50,000 in the year |
| Technical services | 194J | 2% | 50,000 in the year |
| Rent for land or a building | 194-I | 10% | 50,000 in a month |
| Rent for machines | 194-I | 2% | 50,000 in a month |
| Commission or brokerage | 194H | 2% | 20,000 in the year |

*For payments to people living in India. Checked on 23 December 2026 on incometaxindia.gov.in. If the person gives no PAN, the rate is much higher, usually 20%. Look again before you use a rate in real life.*

Salary has its own rule, section 392. There the rate depends on the whole income of the person.

If the bill shows GST separately, TDS is normally counted on the amount *without* GST. That rule comes from a circular under the old Act, so ask your accountant whether it still stands.

## The three steps in the books
Ramesh, a painter, sends a bill of 50,000 for painting the hall. He is an individual, so 1%.

**1. The bill comes.** TDS is cut now, on the day of the bill or of the payment, whichever is *first*.

@art entry
{"kind":"Journal: the bill of the painter","day":"10 December 2026","rows":[["Repairs",50000,0],["Ramesh",0,49500],["TDS on contractors",0,500]]}
The cost is the full 50,000. Ramesh gets a little less, the government gets the rest.
@end

**2. Ramesh is paid.** Debit Ramesh 49,500, credit Bank 49,500.

**3. The government is paid.** Debit TDS on contractors 500, credit Bank 500. The last day is the **7th of the next month**, here 7 January. Only for March there's more time, until 30 April.

@art taccounts
{"items":[{"name":"TDS on contractors","left":[["Bank, 7 January",500]],"right":[["Ramesh's bill",500]]},{"name":"Ramesh","left":[["Bank",49500]],"right":[["Repairs",49500]]}]}
At the end both pages are empty. Nobody is waiting for anything.
@end

::: mistake
Booking only 49,500 as the cost, because that's what left the bank. The hall cost 50,000. If you book less, your expenses are too small, and the 500 for the government appear nowhere.
:::

## In TallyPrime
1. **F11:** set **Enable Tax Deducted at Source (TDS)** to Yes, and fill in the **TAN**. That's the tax number of a business that deducts, like a PAN for TDS.
2. **Alt G > Create Master > TDS Nature of Payments**. **Alt H** shows the ready list. Choose, for example, payment to contractors. Section and payment code fill in by themselves.
3. Create a ledger **TDS on contractors** under **Duties & Taxes**. Type of duty: TDS. Choose the nature of payment.
4. In the expense ledger, Repairs, say that TDS is applicable.
5. In the party's ledger, Ramesh, say that TDS is deductible, choose the **deductee type**, Individual/HUF, and enter the PAN.

Now a voucher with Repairs and Ramesh works out the TDS alone, and it also remembers the limits of the whole year. The open amounts are in **Alt G > TDS Reports > TDS Outstandings**.

For this year you need **TallyPrime 7.1 or newer**. It's the release that brought the forms of the new Act.

## The papers after that
| What | New form | Old form | When |
|---|---|---|---|
| Report for salaries | 138 | 24Q | Every three months |
| Report for other payments | 140 | 26Q | Every three months |
| Certificate for an employee | 130 | 16 | By 15 June |
| Certificate for others, like Ramesh | 131 | 16A | Within 15 days after the report was due |

The reports are due on 31 July, 31 October, 31 January and 31 May. Being late costs money: interest for each month the tax wasn't paid, and a fee for each day the report is missing.

### A "stupid" question: why cut tax from somebody else's money?
So that the government hears about it early and doesn't have to wait for the end of the year. For the one who's paid, it isn't lost: it's already paid tax, and is taken into account in their return.

## Check yourself
::: ask Malwa Prints pays a CA 60,000 in the year. How much TDS?
10% of 60,000 is 6,000. The CA gets 54,000 and a certificate for 6,000.
:::
::: ask Its office rent is 45,000 a month. Is there TDS?
No. The limit is 50,000 in a month, and 45,000 is below.
:::
::: ask A contractor, a company, sends a bill of 20,000, the first of the year. TDS?
Not yet. It isn't above 30,000, and the year isn't above 1,00,000. If more bills come and the year passes 1,00,000, TDS starts.
:::
::: ask Interview: When is TDS deducted, on the bill or on the payment?
On whichever comes first: the day the amount is credited to the party in the books, or the day it's paid.
:::

## Practice
::: try Malwa Prints pays 60,000 rent for its building in December. Write the entry for the bill, and say by when the tax must be sent.
Rent debit 60,000. Landlord credit 54,000. TDS on rent credit 6,000. The 6,000 must reach the government by 7 January.
:::

::: remember
The cost stays the full bill. A small part goes to the government in the other person's name, by the 7th.
:::
